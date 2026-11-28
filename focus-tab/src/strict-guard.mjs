import { newsEntry } from './news-articles.mjs';
import { strictSite } from './strict-sites.mjs';

// This runs only in the top frame on protected hosts. The worker separately
// redirects open tabs and installs native navigation rules.
if (!globalThis.__focusTabDeadlineGuard && window === top) {
  globalThis.__focusTabDeadlineGuard = true;
  const inScope = () => strictSite(location.href) || globalThis.__focusTabBudgetArticle === location.origin + location.pathname.replace(/\/$/, '');
  let until = 0, timer, sequence = 0, covered = false;
  const style = document.createElement('style');
  style.textContent = 'html{visibility:hidden!important}';
  function cover() {
    covered = true;
    if (!style.isConnected && document.documentElement) document.documentElement.append(style);
    for (const media of document.querySelectorAll('audio,video')) media.pause();
  }
  function uncover() { covered = false; style.remove(); }
  function stopMedia(event) { if (covered && event.target instanceof HTMLMediaElement) event.target.pause(); }
  function block() {
    if (!inScope()) { uncover(); return; }
    cover();
    location.replace(chrome.runtime.getURL('blocked.html') + '#url=' + encodeURIComponent(location.href));
  }
  async function check() {
    const request = ++sequence;
    clearTimeout(timer);
    if (!inScope()) { until = 0; uncover(); return; }
    if (Date.now() >= until) cover();
    // No message response must never leave a document silently visible.
    timer = setTimeout(block, Math.max(1, until > Date.now() ? until - Date.now() : 3500));
    let response;
    try { response = await chrome.runtime.sendMessage({ type: 'focus:site-lease' }); } catch {}
    if (request !== sequence) return;
    clearTimeout(timer);
    until = Number.isFinite(response?.until) ? response.until : 0;
    if (until <= Date.now()) { block(); return; }
    uncover();
    timer = setTimeout(check, Math.max(1, until - Date.now()));
  }
  const noteLink = (event) => {
    if (!event.isTrusted || event.button > 1 || !newsEntry(location.href)) return;
    const link = event.composedPath().find(node => node instanceof HTMLAnchorElement);
    if (!link || !/^https?:/.test(link.href)) return;
    chrome.runtime.sendMessage({ type: 'focus:news-link', url: link.href }).catch(() => {});
  };
  document.addEventListener('click', noteLink, true);
  document.addEventListener('auxclick', noteLink, true);
  document.addEventListener('play', stopMedia, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  window.addEventListener('pageshow', check);
  window.addEventListener('popstate', check);
  window.addEventListener('hashchange', check);
  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'focus:refresh-site-lease') check();
  });
  globalThis.__focusTabCheckDeadline = check;
  check();
}
