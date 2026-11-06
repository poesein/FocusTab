import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromeMock } from '../test/chrome-mock.mjs';

const manifest = JSON.parse(await readFile(new URL('../dist-store/manifest.json', import.meta.url), 'utf8'));
assert.equal(manifest.manifest_version, 3);
assert.equal(Object.hasOwn(manifest, 'key'), false);
assert.equal(Object.hasOwn(manifest, 'update_url'), false);
assert.equal(manifest.chrome_url_overrides.newtab, 'index.html');
for (const permission of ['history', 'cookies', 'debugger', 'management'])
  assert.equal(manifest.permissions.includes(permission), false);
const originalFetch = globalThis.fetch;
const originalChrome = globalThis.chrome;
let networkRequests = 0;
globalThis.fetch = async () => { networkRequests++; throw new Error('Unexpected network request'); };
try {
  for (const [name, saved, enabled] of [
    ['fresh', undefined, false],
    ['saved-on', { aiEnabled: true, aiAction: 'remind', title: 'Saved title' }, true],
    ['saved-off', { aiEnabled: false, title: 'Saved off' }, false],
  ]) {
    const { api, state } = chromeMock({ local: saved ? { focusConfig: saved } : {} });
    if (enabled) state.window.focused = false;
    api.runtime.getManifest = () => manifest;
    globalThis.chrome = api;
    await import(new URL('../dist-store/background.js?check=' + name, import.meta.url));
    const readState = () => new Promise((resolve, reject) => {
      api.runtime.onMessage.listeners[0](
        { type: 'focus:state' },
        { id: api.runtime.id, url: api.runtime.getURL('popup.html') },
        reply => reply.ok ? resolve(reply.data) : reject(new Error(reply.error))
      );
    });
    const data = await readState();
    assert.equal(data.config.aiEnabled, enabled, name);
    assert.equal(data.config.aiHost, 'http://127.0.0.1:11434');
    assert.equal(api.storage.local.data.focusInitialActionPreset, undefined);
    assert.equal(api.storage.local.data.focusConfigBeforeInitialAction, undefined);
    if (saved) {
      assert.equal(data.config.title, saved.title);
      if (saved.aiAction) assert.equal(data.config.aiAction, saved.aiAction);
    } else {
      api.tabs.onUpdated.fire(1, { status: 'complete' });
      api.alarms.onAlarm.fire({ name: 'focus-check' });
      const after = await readState();
      assert.equal(after.config.aiEnabled, false);
      assert.equal(after.calls, 0);
      assert.ok(state.dynamic.length > 0);
    }
  }
  assert.equal(networkRequests, 0);
  console.log(JSON.stringify({ version: manifest.version, profiles: 3, freshAIEnabled: false,
    savedChoicesPreserved: true, personalPresetAbsent: true, networkRequests,
    scope: 'Actual store background bundle with mocked Chrome APIs; not live Edge installation' }));
} finally {
  globalThis.fetch = originalFetch;
  globalThis.chrome = originalChrome;
}
