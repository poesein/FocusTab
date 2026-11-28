import { normalizePassBudget } from './pass-budget.mjs';
import { NewsArticles, articleAddress } from './news-articles.mjs';
import { classify } from './ai.mjs';
import { nextMidnight, strictRules, strictSite, STRICT_RULE_BASE } from './strict-sites.mjs';

const minute = 60000;
const proofLifetime = 5 * minute;

// Only a successfully verified model and a charged global pass can jointly
// authorize one of the mandatory sites. Local redirects work with no network.
export class StrictAccess {
  constructor(engine, verify = classify) {
    this.engine = engine;
    this.api = engine.api;
    this.verify = verify;
    this.articles = new NewsArticles(this.api, engine.now);
    this.proof = null;
    this.nativeVerified = null;
    this.reason = '';
  }
  async init() {
    await this.articles.init();
    const saved = await this.api.storage.session.get('focusStrictProof');
    this.proof = saved.focusStrictProof || null;
    await this.sync();
    await this.sweep();
  }
  covers(url) { return strictSite(url) || this.articles.covers(url); }
  deadline() {
    const { config, passBudgetRecord, globalPassUntil } = this.engine;
    const now = this.engine.now(), p = this.proof;
    if (!config.aiEnabled || !config.temporaryPassEnabled || !p ||
        p.host !== config.aiHost || p.model !== config.aiModel ||
        !Number.isFinite(p.checked) || p.checked > now ||
        !Number.isFinite(p.until) || p.until !== globalPassUntil ||
        passBudgetRecord.lastPassEnds !== p.until || normalizePassBudget(passBudgetRecord, now).usedMinutes < 1 ||
        (this.engine.runtime.modelFailedAt || 0) > p.checked) return 0;
    const end = Math.min(p.until, p.checked + proofLifetime, nextMidnight(p.checked));
    return end > now ? end : 0;
  }
  async sync() {
    const verified = this.deadline() > 0;
    if (this.nativeVerified === verified) return;
    const previous = await this.api.declarativeNetRequest.getDynamicRules();
    const own = previous.filter((r) => r.id >= STRICT_RULE_BASE);
    const origin = this.api.runtime.getURL('');
    const rules = [...strictRules(origin, verified), ...this.articles.rules(origin, verified)];
    await this.api.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: own.map((r) => r.id), addRules: rules,
    });
    this.nativeVerified = verified;
  }
  async enforce(tab) {
    if (!tab || !Number.isInteger(tab.id) || !this.covers(tab.url)) return;
    if (this.deadline() && !tab.incognito) {
      if (!strictSite(tab.url) && this.articles.covers(tab.url)) {
        const target = {tabId: tab.id};
        await this.api.scripting.executeScript({ target, injectImmediately: true,
          func: (expected) => {
            if (location.origin + location.pathname.replace(/\/$/, '') !== expected) return;
            globalThis.__focusTabBudgetArticle = expected;
            globalThis.__focusTabCheckDeadline?.();
          }, args: [articleAddress(tab.url)] });
        await this.api.scripting.executeScript({ target, injectImmediately: true, files: ['strict-guard.js'] });
      }
      return;
    }
    if (!(await this.engine.tabStillAt(tab))) return;
    await this.api.tabs.update(tab.id, {
      url: this.api.runtime.getURL('blocked.html') + '#url=' + encodeURIComponent(tab.url),
    });
  }
  async sweep() {
    const tabs = await this.api.tabs.query({});
    await Promise.all(tabs.filter((tab) => this.covers(tab.url)).map(async (tab) => {
      try { await this.enforce(tab); } catch {
        // A disappearing tab is normal. The alarm retries any surviving tab.
      }
    }));
  }
  async navigation(e, opened = false) {
    let added;
    try {
      added = opened ? await this.articles.opened(e) : await this.articles.committed(e);
    } catch (error) {
      // If an inherited article cannot be recorded, do not expose its document.
      const tab = await this.api.tabs.get(e.tabId).catch(() => null);
      if (tab && !tab.incognito && tab.url === e.url && await this.engine.tabStillAt(tab))
        await this.api.tabs.update(tab.id, { url: this.api.runtime.getURL('blocked.html') + '#article-limit' });
      throw error;
    }
    if (added) this.nativeVerified = null;
    await this.sync();
    const tab = await this.api.tabs.get(e.tabId).catch(() => null);
    await this.enforce(tab);
  }
  async heartbeat() {
    if (await this.articles.newDay()) this.nativeVerified = null;
    await this.sync();
    if (!this.deadline()) await this.sweep();
    const p = this.proof, now = this.engine.now();
    // Renew only an already-paid, still valid pass, near the end of its health
    // proof. A service failure closes the pages until a later explicit retry.
    if (p && this.deadline() && p.until > p.checked + proofLifetime &&
        now >= p.checked + proofLifetime - 45000) {
      try { await this.accept(await this.check(true), p.until); }
      catch { if (!this.deadline()) await this.sweep(); }
    }
  }
  async check(renew = false) {
    const { config, runtime } = this.engine;
    const now = this.engine.now();
    if (!config.aiEnabled) throw new Error('内容判断已关闭，受限网站保持拦截。');
    if (!renew && this.deadline()) return this.proof;
    runtime.calls = runtime.calls.filter((at) => now - at < 60 * minute);
    if (runtime.calls.length >= config.requestsPerHour ||
        (runtime.lastAI && now - runtime.lastAI < config.intervalSeconds * 1000))
      throw new Error('尚未到模型核验时间，受限网站保持拦截。');
    runtime.lastAI = now;
    runtime.calls.push(now);
    await this.engine.saveRuntime();
    try {
      // A tags listing does not prove generation works. Send no browsing data.
      const result = await this.verify(config, { mode: 'auto', goal: '' },
        { url: '', title: '显微镜数据分析教程', excerpt: '' }, AbortSignal.timeout(12000));
      if (!['related','unrelated','uncertain'].includes(result?.label))
        throw new Error('模型返回格式无效');
      this.reason = '';
      return { checked: this.engine.now(), host: config.aiHost, model: config.aiModel };
    } catch {
      this.proof = null;
      this.reason = '模型核验失败，受限网站已封锁。';
      await this.api.storage.session.remove('focusStrictProof');
      await this.sync();
      await this.sweep();
      throw new Error(this.reason);
    }
  }
  async accept(proof, until) {
    if (!proof) return;
    this.proof = { ...proof, until };
    await this.api.storage.session.set({ focusStrictProof: this.proof });
    await this.sync();
  }
  async target(payload, sender) {
    if (!payload?.ai) return payload?.url;
    const key = 'aiBlock:' + sender.tab?.id;
    return (await this.api.storage.session.get(key))[key]?.url;
  }
  async blockInfo(payload, sender) {
    const url = await this.target(payload, sender);
    if (!this.covers(url)) return null;
    const budget = this.engine.passBudget();
    const paid = budget.usedMinutes > 0 && this.engine.globalPassUntil > this.engine.now() &&
      this.engine.passBudgetRecord.lastPassEnds === this.engine.globalPassUntil;
    const reason = !this.engine.config.aiEnabled ? '内容判断已关闭，受限网站保持拦截。' :
      this.reason || '此站计入每日共享上限。学习判断或手动纠错均不能免计时。';
    return { strict: true, url: url.split(/[?#]/)[0], reason, ai: false, passBudget: budget,
      canPass: this.engine.config.aiEnabled && budget.enabled && (paid || budget.canGrant),
      minutes: paid ? 0 : budget.grantMinutes, until: paid ? this.engine.globalPassUntil : null };
  }
}
