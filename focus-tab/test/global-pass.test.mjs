import test from 'node:test';
import assert from 'node:assert/strict';
import { FocusEngine } from '../src/engine.mjs';
import { chromeMock, fixture } from './chrome-mock.mjs';

const feed = 'https://tophub.today/';
const sender = (id = 1) => ({
  tab: { id },
  url: 'chrome-extension://focus-test/blocked.html',
});
const grant = (f, id = 1, url = feed) => f.engine.dispatch(
  { type: 'focus:pass', payload: { url } }, sender(id)
);
const addTab = (f, id, url, windowId = 1, active = false) =>
  f.state.tabs.set(id, { id, windowId, active, url, title: '测试页面' });
const unrelated = { label: 'unrelated', confidence: 0.99, reason: '娱乐内容', source: 'ai' };

test('a fifteen-minute grant covers every site, path, query, fragment and new tab until its original deadline', async () => {
  const f = await fixture();
  f.engine.config.allowMinutes = 15;
  const pass = await grant(f);
  assert.equal(pass.until, f.now() + 15 * 60000);
  const targets = [
    'https://tophub.today/?source=other#section',
    'https://www.ablesci.com/tophot/story/123?next=a%26b#part',
    'https://www.bilibili.com/',
    'https://www.youtube.com/shorts/other',
    'https://www.zhihu.com/hot',
    'https://x.com/home',
    'http://different.example:8080/anything?x=1#anchor',
  ];
  for (let i = 0; i < targets.length; i++) {
    const id = i + 2;
    addTab(f, id, targets[i], i + 1);
    assert.equal(await f.engine.currentPass(id, targets[i]), true);
  }
  const [native] = f.state.sessionRules;
  assert.equal(native.action.type, 'allow');
  assert.equal(native.condition.tabIds, undefined, 'native allow cannot be tied to one tab');
  assert.deepEqual(native.condition.resourceTypes, ['main_frame']);
  const regex = new RegExp(native.condition.regexFilter, 'i');
  for (const url of targets) assert.ok(regex.test(url), url);
  assert.ok(!regex.test('chrome://settings/'));
  assert.ok(!regex.test('file:///C:/example.html'));
  assert.ok(f.state.dynamic.every((rule) => rule.priority < native.priority));
  assert.equal(f.api.storage.session.data.focusPasses.length, 1);
  assert.equal(f.api.storage.session.data.focusPasses[0].scope, 'global');
  f.advance(14 * 60000 + 59999);
  assert.equal(await f.engine.currentPass(999, targets[0]), true);
  f.advance(1);
  assert.equal(await f.engine.currentPass(999, targets[0]), false);
});

test('changing rules or research task and closing the initiating tab never ends an active global grant', async () => {
  const f = await fixture();
  await f.start();
  const pass = await grant(f);
  await f.engine.dispatch({ type: 'focus:config', payload: { blockFeeds: false } }, {});
  await f.start('另一个研究任务');
  addTab(f, 2, 'https://www.ablesci.com/tophot', 2);
  f.state.tabs.delete(1);
  await f.engine.tabRemoved(1);
  assert.equal(await f.engine.currentPass(2, 'https://www.ablesci.com/tophot'), true);
  assert.equal(f.api.storage.session.data.focusPasses[0].until, pass.until);
  assert.equal(f.state.sessionRules.length, 1);
  assert.equal(f.api.storage.local.data.focusPassBudget.usedMinutes, 10);
});

test('starting or reusing a global pass restores other blocked pages while unrelated extension pages stay open', async () => {
  const f = await fixture();
  await f.start();
  const encoded = 'https://www.ablesci.com/tophot/story?next=a%26b#part%2F1';
  const raw = 'https://www.zhihu.com/hot?next=a%26b#part%2F2';
  const aiURL = 'https://www.bilibili.com/video/BVentertainment?source=old';
  addTab(f, 2, 'chrome-extension://focus-test/blocked.html#url=' + encodeURIComponent(encoded), 2);
  addTab(f, 3, 'chrome-extension://focus-test/blocked.html#raw=' + raw, 3);
  addTab(f, 4, 'chrome-extension://focus-test/blocked.html#ai', 4);
  addTab(f, 5, 'chrome-extension://focus-test/index.html#settings', 5);
  addTab(f, 6, 'chrome-extension://another-extension/blocked.html#url=' + encodeURIComponent(feed), 6);
  addTab(f, 7, 'chrome-extension://focus-test/blocked.html#ai', 7);
  await f.api.storage.session.set({
    'aiBlock:4': { url: aiURL, sessionId: f.engine.session.id, reason: '娱乐' },
    'aiBlock:7': { url: aiURL, sessionId: 'expired-task', reason: '旧任务' },
  });
  const first = await grant(f);
  assert.equal(f.state.tabs.get(2).url, encoded);
  assert.equal(f.state.tabs.get(3).url, raw);
  assert.equal(f.state.tabs.get(4).url, aiURL);
  assert.equal(f.state.tabs.get(5).url, 'chrome-extension://focus-test/index.html#settings');
  assert.ok(f.state.tabs.get(6).url.startsWith('chrome-extension://another-extension/'));
  assert.equal(f.state.tabs.get(7).url, aiURL, 'old-task AI pages also reopen during global release');
  addTab(f, 8, 'chrome-extension://focus-test/blocked.html#raw=' + raw, 8);
  const reused = await grant(f);
  assert.equal(reused.reused, true);
  assert.equal(reused.until, first.until);
  assert.equal(f.state.tabs.get(8).url, raw);
});

test('closing the initiating tab during grant still restores other blocked pages', async () => {
  const f = await fixture();
  addTab(f, 2, 'chrome-extension://focus-test/blocked.html#url=' + encodeURIComponent(feed), 2);
  const set = f.api.storage.session.set;
  f.api.storage.session.set = async (patch) => {
    await set(patch);
    if (patch.focusPasses?.some((p) => p.until > f.now())) f.state.tabs.delete(1);
  };
  const result = await grant(f);
  assert.equal(result.ok, true);
  assert.equal(f.state.tabs.get(2).url, feed);
  assert.equal(await f.engine.currentPass(2, feed), true);
  assert.equal(f.api.storage.local.data.focusPassBudget.usedMinutes, 10);
});

test('worker restart repairs a missing native global allow without extending or charging the lease', async () => {
  const f = await fixture();
  const pass = await grant(f);
  f.advance(60000);
  f.state.sessionRules = [];
  const next = new FocusEngine(f.api, f.enqueue, f.now);
  await next.init();
  assert.equal(f.state.sessionRules.length, 1);
  assert.equal(f.state.sessionRules[0].condition.tabIds, undefined);
  assert.equal(await next.currentPass(40, 'https://new.example/path'), true);
  assert.equal(f.api.storage.session.data.focusPasses[0].until, pass.until);
  assert.equal(f.api.storage.local.data.focusPassBudget.usedMinutes, 10);
});

test('a live legacy exact-page lease upgrades to global scope with the same deadline even after its tab closed', async () => {
  const now = 10_000_000;
  const until = now + 15 * 60000;
  const { api, state } = chromeMock({
    local: { focusConfig: { aiEnabled: false } },
    session: {
      focusPasses: [{ tabId: 7, ruleId: 100007, url: feed, until }],
    },
  });
  state.sessionRules.push({
    id: 100007,
    priority: 10,
    action: { type: 'allow' },
    condition: { tabIds: [7], regexFilter: '^https://tophub\\.today/$', resourceTypes: ['main_frame'] },
  });
  const engine = new FocusEngine(api, (work) => work(), () => now);
  await engine.init();
  assert.equal(await engine.currentPass(1, 'https://www.zhihu.com/hot'), true);
  assert.equal(state.sessionRules.length, 1);
  assert.equal(state.sessionRules[0].condition.tabIds, undefined);
  assert.equal(api.storage.session.data.focusPasses[0].until, until);
  assert.equal(api.storage.session.data.focusPasses[0].scope, 'global');
  assert.equal(api.storage.local.data.focusPassBudget, undefined, 'migration must not charge quota again');
});

test('global expiry reblocks matching pages in every window, including stored AI blocks, while browser is unfocused', async () => {
  const f = await fixture();
  await f.start();
  f.engine.config.aiEnabled = true;
  f.engine.config.aiAction = 'block';
  f.engine.config.allowMinutes = 1;
  const aiURL = 'https://www.bilibili.com/video/BVentertainment';
  await f.api.storage.session.set({
    'aiBlock:4': {
      url: aiURL,
      sessionId: f.engine.session.id,
      reason: '与研究无关',
      confidence: 0.99,
      source: 'ai',
      created: f.now(),
    },
  });
  await grant(f);
  addTab(f, 2, 'https://www.ablesci.com/tophot/other?source=2', 2);
  addTab(f, 3, 'https://www.zhihu.com/hot', 3);
  addTab(f, 4, aiURL, 4);
  addTab(f, 5, 'https://pubmed.ncbi.nlm.nih.gov/123/', 5);
  addTab(f, 6, 'chrome://settings/', 6);
  f.state.window.focused = false;
  f.advance(60000);
  await f.engine.reconcile();
  assert.equal(f.state.sessionRules.length, 0);
  for (const id of [1, 2, 3]) assert.match(f.state.tabs.get(id).url, /blocked\.html#url=/);
  assert.match(f.state.tabs.get(4).url, /blocked\.html#ai$/);
  assert.equal(f.state.tabs.get(5).url, 'https://pubmed.ncbi.nlm.nih.gov/123/');
  assert.equal(f.state.tabs.get(6).url, 'chrome://settings/');
  assert.deepEqual(f.api.storage.session.data.focusPasses, []);
});

test('an expired old lease cannot reblock pages while a newer global lease is still active', async () => {
  const f = await fixture();
  await grant(f);
  const leases = f.api.storage.session.data.focusPasses;
  await f.api.storage.session.set({
    focusPasses: [...leases, { tabId: 2, ruleId: 100002, url: feed, until: f.now() - 1 }],
  });
  addTab(f, 2, feed, 2);
  f.state.window.focused = false;
  await f.engine.reconcile();
  assert.equal(f.state.tabs.get(2).url, feed);
  assert.equal(await f.engine.currentPass(2, feed), true);
});

test('grant cancels an in-flight AI outcome and suspends automatic and manual analysis throughout the global window', async () => {
  let finish;
  const outcome = new Promise((resolve) => { finish = resolve; });
  let calls = 0;
  const f = await fixture({ ai: async () => { calls++; return outcome; } });
  await f.start();
  f.engine.config.aiEnabled = true;
  f.engine.config.aiAction = 'block';
  f.advance(21000);
  await f.engine.reconcile();
  await f.flush();
  assert.equal(calls, 1);
  assert.ok(f.engine.pending);
  await grant(f);
  const updates = f.state.updates.length;
  finish(unrelated);
  await f.flush();
  assert.equal(f.engine.pending, null);
  assert.equal(f.state.notices.length, 0);
  assert.equal(f.state.updates.length, updates);
  f.state.tabs.get(1).url = 'https://www.bilibili.com/video/another';
  f.advance(100000);
  await f.engine.reconcile();
  await f.engine.dispatch({ type: 'focus:check' }, {});
  await f.flush();
  assert.equal(calls, 1);
  assert.equal(f.engine.analysisPlan(), null);
  assert.equal(f.state.tabs.get(1).url, 'https://www.bilibili.com/video/another');
});

test('queued judgments and a human unrelated correction cannot redirect during global release', async () => {
  const f = await fixture();
  await f.start();
  f.engine.config.aiEnabled = true;
  f.engine.config.aiAction = 'block';
  const active = structuredClone(f.engine.runtime.active);
  const context = f.engine.effectiveContext();
  await grant(f);
  f.state.tabs.get(1).url = active.url;
  await f.engine.reconcile({ analyze: false });
  const updates = f.state.updates.length;
  await f.engine.applyJudgment(unrelated, active, context, 'queued-result');
  assert.equal(f.state.updates.length, updates);
  assert.equal(f.state.notices.length, 0);
  await f.engine.dispatch({
    type: 'focus:feedback',
    payload: { label: 'unrelated', remember: false },
  }, {});
  assert.equal(f.state.tabs.get(1).url, active.url);
  assert.equal(f.state.updates.length, updates);
});

test('global expiry never overwrites a tab that navigated after the all-window snapshot', async () => {
  for (const pending of [false, true]) {
    const f = await fixture();
    f.engine.config.allowMinutes = 1;
    await grant(f);
    addTab(f, 2, 'https://www.zhihu.com/hot', 2);
    const query = f.api.tabs.query;
    const paper = 'https://pubmed.ncbi.nlm.nih.gov/123/';
    f.api.tabs.query = async (filter) => {
      const snapshot = await query(filter);
      if (!Object.keys(filter).length)
        Object.assign(f.state.tabs.get(2), pending ? { pendingUrl: paper } : { url: paper });
      return snapshot;
    };
    f.state.window.focused = false;
    f.advance(60001);
    await f.engine.reconcile();
    assert.equal(f.state.tabs.get(2).url, pending ? 'https://www.zhihu.com/hot' : paper);
    assert.ok(!f.state.updates.some((update) => update.id === 2));
  }
});

test('grant restoration never overwrites new navigation away from a blocked page', async () => {
  const f = await fixture();
  addTab(f, 2, 'chrome-extension://focus-test/blocked.html#url=' + encodeURIComponent(feed), 2);
  const query = f.api.tabs.query;
  const paper = 'https://pubmed.ncbi.nlm.nih.gov/123/';
  f.api.tabs.query = async (filter) => {
    const snapshot = await query(filter);
    if (!Object.keys(filter).length) f.state.tabs.get(2).url = paper;
    return snapshot;
  };
  await grant(f);
  assert.equal(f.state.tabs.get(2).url, paper);
  assert.ok(!f.state.updates.some((update) => update.id === 2));
});

test('a background redirect failure at global expiry retains a retry until that page is blocked', async () => {
  const f = await fixture();
  f.engine.config.allowMinutes = 1;
  await grant(f);
  addTab(f, 2, 'https://www.ablesci.com/tophot', 2);
  const update = f.api.tabs.update;
  let broken = true;
  f.api.tabs.update = async (id, patch) => {
    if (id === 2 && broken) throw new Error('navigation temporarily failed');
    return update(id, patch);
  };
  f.state.window.focused = false;
  f.advance(60001);
  await assert.rejects(f.engine.reconcile(), /navigation temporarily failed/);
  assert.equal(f.state.sessionRules.length, 0, 'an expired native allow must already be removed');
  assert.ok(f.api.storage.session.data.focusPasses.length > 0);
  broken = false;
  await f.engine.reconcile();
  assert.match(f.state.tabs.get(2).url, /blocked\.html#url=/);
  assert.deepEqual(f.api.storage.session.data.focusPasses, []);
});
