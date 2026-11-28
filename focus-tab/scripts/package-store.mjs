import { spawnSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const env = { ...process.env, FOCUSTAB_AI_HOST: 'http://127.0.0.1:11434' };
delete env.FOCUSTAB_INITIAL_AI_ACTION;
const build = spawnSync(process.execPath, [path.join(root, 'scripts/build.mjs')], {
  cwd: root, env, stdio: 'inherit', windowsHide: true,
});
if (build.status !== 0) process.exit(build.status ?? 1);
const out = path.resolve(root, 'dist-store');
if (path.dirname(out) !== path.resolve(root) || path.basename(out) !== 'dist-store')
  throw new Error('Unsafe store output');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const runtime = ['manifest.json', 'app.js', 'app.css', 'app.js.LEGAL.txt', 'background.js',
  'extractor.js', 'strict-guard.js', 'strict-rules.json', 'index.html', 'popup.html', 'blocked.html', 'icons', 'licenses',
  'LICENSE', 'THIRD_PARTY_NOTICES.md'];
for (const item of runtime) await cp(path.join(root, 'dist', item), path.join(out, item), { recursive: true });
const manifest = JSON.parse(await readFile(path.join(out, 'manifest.json'), 'utf8'));
// A first store publication receives its identity/signature from the store.
// Retain the development key in static/manifest.json; do not assume its ID is
// the eventual store ID used by administrator policy or Ollama origins.
delete manifest.key;
delete manifest.update_url;
await writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
async function inspect(dir) {
  for (const row of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, row.name);
    if (row.isDirectory()) { await inspect(file); continue; }
    if (!/\.(?:js|json|css|html|md|txt)$/.test(row.name)) continue;
    const content = await readFile(file, 'utf8');
    const privateEndpoint = /https?:\/\/(?:10\.(?:\d+\.){2}\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+)(?::\d+)?/;
    const localPath = /[A-Za-z]:\\(?:Users|Software|AIAgent)\\/;
    if (privateEndpoint.test(content) || localPath.test(content) || /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/.test(content))
      throw new Error('Personal deployment data in store package: ' + path.relative(out, file));
  }
}
await inspect(out);
console.log(`Store runtime ready: ${out}. No personal endpoint or initial-action override. Store ID awaits Partner Center.`);
