import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { withPreview } from './test-preview.mjs';

const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const name = 'Miwl-Standalone-' + version;
const archive = 'release/' + name + '.zip';
const digest = createHash('sha256')
  .update(await readFile(archive))
  .digest('hex');
assert.equal(await readFile('release/SHA256SUMS', 'utf8'), digest + '  ' + name + '.zip\n');
const temp = await mkdtemp(join(tmpdir(), 'standalone game '));
try {
  execFileSync('unzip', ['-q', archive, '-d', temp]);
  const root = join(temp, name);
  assert.deepEqual(await readdir(temp), [name]);
  assert.deepEqual((await readdir(root)).sort(), [
    'ASSETS.md',
    'GAMEPLAY.md',
    'START-HERE.txt',
    'dist',
    'serve.mjs',
  ]);
  const game = join(root, 'dist');
  const files = async (dir) => (await readdir(dir, { recursive: true })).sort();
  assert.deepEqual(await files(game), await files('site-build'));
  for (const entry of await readdir(game, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    assert.ok(entry.isFile());
    const path = join(entry.parentPath, entry.name);
    assert.deepEqual(await readFile(path), await readFile(join('site-build', relative(game, path))), path);
  }

  // Point the existing route suite at the extracted server, then check the
  // packed entry, imports, stylesheet and worker that the source server lacks.
  execFileSync(process.execPath, ['migration-tests.mjs', root], { stdio: 'inherit' });
  await withPreview(root, async (base) => {
    const page = await fetch(base);
    assert.equal(page.status, 200);
    const html = await page.text();
    const app = html.match(/import\('\.\/(game-[A-Z0-9]+\.js)'\)/)?.[1];
    const css = html.match(/href="(city-[a-f0-9]+\.css)"/)?.[1];
    const links = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]);
    assert.ok(app && css && links.includes(app));
    const workers = (await readdir(game)).filter((f) => /^street-worker-.*\.js$/.test(f));
    assert.equal(workers.length, 1);
    for (const path of [css, ...links, ...workers]) {
      const response = await fetch(base + '/' + path);
      assert.equal(response.status, 200, path);
      assert.ok(
        response.headers.get('content-type').startsWith(path === css ? 'text/css' : 'text/javascript'),
      );
      assert.ok((await response.arrayBuffer()).byteLength > 0);
    }
    assert.equal((await fetch(base + '/serve.mjs')).status, 404);
  });
  console.log('ZIP checksum, extracted game bytes, bundled routes and standalone launch passed.');
} finally {
  await rm(temp, { recursive: true, force: true });
}
