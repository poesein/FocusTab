import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.mjs';
import { FocusEngine } from '../src/engine.mjs';
import { chromeMock } from './chrome-mock.mjs';

test('fresh store profiles keep AI off while explicit saved choices survive upgrades', () => {
  assert.equal(loadConfig().aiEnabled, false);
  assert.equal(loadConfig({ aiEnabled: true }).aiEnabled, true);
  assert.equal(loadConfig({ aiEnabled: false }).aiEnabled, false);
  assert.equal(loadConfig({ aiEnabled: 'invalid' }).aiEnabled, false);
  assert.equal(loadConfig().blockFeeds, true);
});

test('a new install sends no page data before opt-in and still enforces configured feed rules', async () => {
  const { api, state } = chromeMock();
  let instant = 10_000_000, calls = 0, captures = 0, queue = Promise.resolve();
  const enqueue = fn => { const next = queue.then(fn); queue = next.catch(() => {}); return next; };
  api.scripting.executeScript = async () => { captures++; return []; };
  const engine = new FocusEngine(api, enqueue, () => instant, async () => { calls++; throw Error('unexpected AI'); });
  await engine.init();
  instant += 120_000;
  await engine.reconcile();
  for(let i=0;i<5;i++){ await new Promise(resolve=>setImmediate(resolve)); await queue; }
  assert.equal(engine.config.aiEnabled, false);
  assert.equal(captures, 0);
  assert.equal(calls, 0);
  assert.ok(state.dynamic.length > 0);
  state.tabs.get(1).url = 'https://tophub.today/';
  await engine.reconcile();
  assert.match(state.tabs.get(1).url, /blocked\.html/);
  assert.equal(calls, 0);
});
