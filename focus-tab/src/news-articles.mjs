import { blockedPayload } from './blocked-location.mjs';
import { httpURL, isSearchResults, isPrivatePage, hostIs } from './rules.mjs';
import { strictSite, STRICT_RULE_BASE } from './strict-sites.mjs';

export function articleAddress(raw) {
  const u = httpURL(raw);
  if (!u || u.username || u.password || !u.hostname.includes('.') ||
      /^(?:\d+\.){3}\d+$/.test(u.hostname) || u.hostname.endsWith('.local') ||
      isPrivatePage(u) || isSearchResults(raw) || hostIs(u.hostname, 'ablesci.com') ||
      u.hostname === 'weread.qq.com') return '';
  return u.origin + u.pathname.replace(/\/$/, '');
}
export function newsEntry(raw) {
  if (!strictSite(raw)) return false;
  const u = new URL(raw);
  if (hostIs(u.hostname, 'bilibili.com')) return /^\/v\/popular(?:\/|$)/i.test(u.pathname);
  if (hostIs(u.hostname, 'zhihu.com')) return /^\/(?:hot|explore)(?:\/|$)/i.test(u.pathname);
  return !['b23.tv','bilibili.tv','bilivideo.com','bilivideo.cn'].some(h => hostIs(u.hostname,h));
}
const fromLink = (event) => ['link','form_submit','manual_subframe'].includes(event.transitionType) ||
  event.transitionQualifiers?.some(q => q === 'server_redirect' || q === 'client_redirect');
function dayKey(now) { return new Date(now).toLocaleDateString('sv-SE'); }
const escapePattern = (value) => value.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&');

export class NewsArticles {
  constructor(api, now) {
    this.api = api;
    this.now = now;
    this.addresses = new Set();
    this.sources = new Set();
    this.openers = new Set();
    this.articleTabs = new Set();
    this.day = '';
  }
  async init() {
    const [{ focusNewsArticles }, { focusNewsNavigation }] = await Promise.all([
      this.api.storage.local.get('focusNewsArticles'), this.api.storage.session.get('focusNewsNavigation'),
    ]);
    this.day = focusNewsArticles?.day || dayKey(this.now());
    if (Array.isArray(focusNewsArticles?.addresses))
      this.addresses = new Set(focusNewsArticles.addresses.filter(s => typeof s === 'string' && articleAddress(s) === s));
    this.sources = new Set(focusNewsNavigation?.sources);
    this.openers = new Set(focusNewsNavigation?.openers);
    this.articleTabs = new Set(focusNewsNavigation?.articleTabs);
    await this.newDay();
    const open = await this.api.tabs.query({});
    for (const tab of open) if (!tab.incognito && newsEntry(tab.url)) this.sources.add(tab.id);
  }
  covers(url) {
    return this.addresses.has(articleAddress(url));
  }
  async persistSources() {
    await this.api.storage.session.set({ focusNewsNavigation: {
      sources: [...this.sources], openers: [...this.openers], articleTabs: [...this.articleTabs],
    } });
  }
  async forget(id) {
    const source = this.sources.delete(id), opener = this.openers.delete(id);
    const article = this.articleTabs.delete(id);
    if (source || opener || article) await this.persistSources();
  }
  async remember(raw) {
    const address = articleAddress(raw);
    if (!address || strictSite(raw) || this.addresses.has(address)) return false;
    const next = new Set(this.addresses).add(address);
    await this.api.storage.local.set({ focusNewsArticles: { day: this.day, addresses: [...next] } });
    this.addresses = next;
    return true;
  }
  async newDay() {
    const today = dayKey(this.now());
    if (today === this.day) return false;
    const open = await this.api.tabs.query({});
    const blockedBase = this.api.runtime.getURL('blocked.html') + '#';
    const addresses = open.filter(t => !t.incognito).map(t => {
      const url = t.url?.startsWith(blockedBase) ? blockedPayload(new URL(t.url).hash).url : t.url;
      return articleAddress(url);
    });
    this.addresses = new Set(addresses.filter(address => this.addresses.has(address)));
    this.day = today;
    await this.api.storage.local.set({ focusNewsArticles: { day: today, addresses: [...this.addresses] } });
    return true;
  }
  async opened(e) {
    const source = await this.api.tabs.get(e.sourceTabId).catch(() => null);
    if (!source || source.incognito || !(newsEntry(source.url) || this.sources.has(source.id))) return false;
    this.openers.add(e.tabId);
    await this.persistSources();
    return this.remember(e.url);
  }
  async committed(e) {
    if (e.frameId !== 0) return false;
    const tab = await this.api.tabs.get(e.tabId).catch(() => null);
    if (!tab || tab.incognito) return false;
    if (!httpURL(e.url) && ['about:blank', 'about:srcdoc'].includes(e.url)) return false;
    const opener = this.openers.delete(e.tabId);
    const wasSource = this.sources.has(e.tabId);
    const addr = articleAddress(e.url);
    const redirect = e.transitionQualifiers?.some(q => q === 'server_redirect' || q === 'client_redirect');
    const wasArticle = this.articleTabs.has(e.tabId);
    const independent = ['typed', 'auto_bookmark', 'generated', 'keyword', 'keyword_generated'].includes(e.transitionType);
    const inherited = !independent && (opener || (wasSource && fromLink(e)) || (wasArticle && redirect));
    let added = false;
    if (inherited && addr) added = await this.remember(e.url);
    if (this.covers(e.url)) this.articleTabs.add(e.tabId);
    else this.articleTabs.delete(e.tabId);
    if (newsEntry(e.url)) this.sources.add(e.tabId);
    else this.sources.delete(e.tabId);
    if (opener || this.sources.has(e.tabId) !== wasSource || this.articleTabs.has(e.tabId) !== wasArticle) await this.persistSources();
    return added;
  }
  rules(origin, verified) {
    // Keep exceptionally long paths and excess entries enforced by committed navigation and the document guard.
    return [...this.addresses].filter(address => address.length <= 900).slice(0, 500).map((address, index) => {
      const regexFilter = '^' + escapePattern(address) + '/?(?:[?#].*|$)';
      return { id: STRICT_RULE_BASE + 100 + index, priority: verified ? 5 : 20,
        action: { type: 'redirect', redirect: { regexSubstitution: origin + 'blocked.html#raw=\\0' } },
        condition: { regexFilter, isUrlFilterCaseSensitive: true, resourceTypes: ['main_frame'] },
      };
    });
  }
}
