// Exercise the real build twice in a disposable checkout and read the result over HTTP.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFile,
  copyFile,
  cp,
  mkdtemp,
  readFile,
  readdir,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stageDirectory } from './stage.mjs';
import { withPreview } from './test-preview.mjs';

const fixture = await mkdtemp(join(tmpdir(), 'miwl release '));
const src = join(fixture, 'dist');
const site = join(fixture, 'site-build');
const build = () =>
  execFileSync(process.execPath, [join(import.meta.dirname, 'build.mjs')], {
    cwd: fixture,
    stdio: 'pipe',
  });
async function snapshot() {
  const files = await readdir(site, { recursive: true, withFileTypes: true });
  const result = {};
  for (const file of files.filter((f) => f.isFile())) {
    const path = join(file.parentPath, file.name);
    result[path.slice(site.length + 1)] = createHash('sha256')
      .update(await readFile(path))
      .digest('hex');
  }
  return result;
}

try {
  await cp(join(import.meta.dirname, 'dist'), src, { recursive: true });
  await copyFile(join(import.meta.dirname, 'serve.mjs'), join(fixture, 'serve.mjs'));
  const marker = join(src, 'room-404.txt');
  await writeFile(marker, 'Room 404\n', { flag: 'wx' });
  await writeFile(join(src, '.hidden-fixture'), 'local only');
  build();
  await withPreview(
    fixture,
    async (base) => {
      const request = (path) => fetch(base + path, { cache: 'no-store' });
      const first = await request('/room-404.txt');
      assert.equal(first.status, 200);
      assert.equal(await first.text(), 'Room 404\n');
      assert.equal((await request('/.hidden-fixture')).status, 404);
      const old = (await readdir(site)).filter((f) => /^city-[a-f0-9]+\.css$/.test(f));
      assert.equal(old.length, 1);
      console.log('First build    /room-404.txt  200');

      await unlink(marker);
      await appendFile(join(src, 'style.css'), '\n.room-404{background:orange}\n');
      build();
      assert.equal((await request('/room-404.txt')).status, 404);
      assert.equal((await request('/' + old[0])).status, 404);
      const current = (await readdir(site)).filter((f) => /^city-[a-f0-9]+\.css$/.test(f));
      assert.equal(current.length, 1);
      assert.notEqual(current[0], old[0]);
      assert.equal((await request('/' + current[0])).status, 200);
      const html = await (await request('/')).text();
      assert.ok(html.includes(current[0]));
      console.log('Second build   /room-404.txt  404');

      const good = await snapshot();
      build();
      assert.deepEqual(await snapshot(), good);
      await writeFile(join(src, 'index.html'), '<title>Missing styles</title>');
      assert.throws(build, /Missing game styles/);
      assert.deepEqual(await snapshot(), good);
      const index = await request('/');
      assert.equal(index.status, 200);
      assert.equal(await index.text(), html);
      console.log('Failed build   /              200');
    },
    ['--release'],
  );

  // Induce a publish-time rename failure after the previous copy has moved.
  const good = await snapshot();
  await assert.rejects(
    stageDirectory(site, (next) => rm(next, { recursive: true })),
    { code: 'ENOENT' },
  );
  assert.deepEqual(await snapshot(), good);
  assert.ok(!(await readdir(fixture)).some((name) => name.includes('.stage-')));
  console.log('Clean rebuild, stable bytes, failed build and restore checks passed.');
} finally {
  await rm(fixture, { recursive: true, force: true });
}
