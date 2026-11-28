import { newsEntry } from './news-articles.mjs';
import { StrictAccess } from './strict-access.mjs';
import { FocusEngine } from './engine.mjs';
let queue = Promise.resolve();
function enqueue(work) {
  const task = queue.then(work);
  queue = task.catch((error) => console.error('[FocusTab]', error.message));
  return task;
}
const engine = new FocusEngine(chrome, enqueue);
const protection = new StrictAccess(engine);
engine.siteProtection = protection;
let initialized = false;
async function ensureInitialized() {
  if (!initialized) {
    await engine.init();
    await protection.init();
    initialized = true;
  }
}
// A transient startup/API error must not permanently poison every later event.
enqueue(ensureInitialized).catch(() => {});
function reconcile(tabId, heartbeat = false) {
  return enqueue(async () => {
    await ensureInitialized();
    if (Number.isInteger(tabId) && tabId >= 0) {
      let tab;
      try { tab = await chrome.tabs.get(tabId); } catch { /* Closed tab. */ }
      await protection.enforce(tab);
    }
    if (heartbeat) await protection.heartbeat();
    await engine.reconcile();
  }).catch(() => {});
}
chrome.tabs.onActivated.addListener(({ tabId }) => reconcile(tabId));
chrome.tabs.onUpdated.addListener((_id, change) => {
  if (change.url || change.title || change.status === 'loading' || change.status === 'complete') reconcile(_id);
});
chrome.tabs.onRemoved.addListener((tabId) => {
  enqueue(async () => {
    await ensureInitialized();
    await protection.articles.forget(tabId);
    await engine.tabRemoved(tabId);
  }).catch(() => {});
});
chrome.windows.onFocusChanged.addListener(() => reconcile());
chrome.idle.onStateChanged.addListener(() => reconcile());
function newsNavigation(info, opened = false) {
  if (!opened && info.frameId !== 0) return;
  enqueue(async () => {
    await ensureInitialized();
    await protection.navigation(info, opened);
    await engine.reconcile();
  }).catch(() => {});
}
chrome.tabs.onCreated?.addListener(tab => {
  if (!tab.incognito && Number.isInteger(tab.openerTabId))
    newsNavigation({sourceTabId: tab.openerTabId, tabId: tab.id, url: tab.pendingUrl || tab.url}, true);
});
chrome.webNavigation.onCreatedNavigationTarget?.addListener(info => newsNavigation(info, true));
chrome.webNavigation.onCommitted?.addListener(info => newsNavigation(info));
chrome.webNavigation.onHistoryStateUpdated.addListener(info => newsNavigation(info));
chrome.webNavigation.onReferenceFragmentUpdated.addListener((info) => {
  if (info.frameId === 0) reconcile(info.tabId);
});
chrome.alarms.onAlarm.addListener((info) => {
  if (['focus-check', 'focus-expiry', 'focus-ai-deadline'].includes(info.name)) reconcile(undefined, true);
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type === 'focus:news-link') {
    if (sender.id !== chrome.runtime.id || sender.frameId !== 0 || sender.tab?.incognito ||
        !Number.isInteger(sender.tab?.id) || typeof message.url !== 'string' || message.url.length > 8192) return false;
    enqueue(async () => {
      await ensureInitialized();
      if (!newsEntry(sender.url)) return;
      if (await protection.articles.remember(message.url)) {
        protection.nativeVerified = null;
        await protection.sync();
        await protection.sweep();
      }
    }).then(() => reply({ ok: true }), () => reply({ ok: false }));
    return true;
  }
  if (message?.type === 'focus:site-lease') {
    if (sender.id !== chrome.runtime.id || sender.frameId !== 0 || sender.tab?.incognito ||
        !Number.isInteger(sender.tab?.id)) return false;
    enqueue(async () => { await ensureInitialized(); return protection.covers(sender.url) ? protection.deadline() : 0; })
      .then(until => reply({ until }), () => reply({ until: 0 }));
    return true;
  }
  if (
    typeof message?.type !== 'string' ||
    !message.type.startsWith('focus:') ||
    sender.id !== chrome.runtime.id || (Number.isInteger(sender.frameId) && sender.frameId !== 0) ||
    !sender.url?.startsWith(chrome.runtime.getURL(''))
  )
    return false;
  enqueue(async () => {
    await ensureInitialized();
    if (message.type === 'focus:blocked' && Number.isInteger(sender.tab?.id)) {
      const info = await protection.blockInfo(message.payload, sender);
      if (info) return info;
    }
    const data = await engine.dispatch(message, sender);
    if (message.type === 'focus:config' || message.type === 'focus:pass') {
      await protection.sync();
      if (!protection.deadline()) await protection.sweep();
    }
    return data;
  }).then(
    (data) => reply({ ok: true, data }),
    (error) => reply({ ok: false, error: error.message })
  );
  return true;
});
