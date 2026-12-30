// Always package a fresh build. The extracted game itself only needs Node.
import './build.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmod, copyFile, cp, readFile, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { stageDirectory } from './stage.mjs';

const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const name = 'Miwl-Standalone-' + version;
await stageDirectory('release', async (output) => {
  const root = join(output, name);
  await cp('site-build', join(root, 'dist'), { recursive: true });
  for (const file of ['serve.mjs', 'GAMEPLAY.md', 'ASSETS.md', 'START-HERE.txt']) {
    await copyFile(file, join(root, file));
  }

  // Stable ordering, timestamps and modes keep rebuilds comparable. Normalize
  // only the scratch copy, leaving working files and preview timestamps alone.
  const entries = [];
  const timestamp = new Date('2000-01-01T00:00:00Z');
  for (const item of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (item.isDirectory()) continue;
    const path = join(item.parentPath, item.name);
    if (!item.isFile() || /[\r\n]/.test(path)) throw Error('Unsupported archive entry: ' + path);
    await chmod(path, 0o644);
    await utimes(path, timestamp, timestamp);
    entries.push(relative(output, path));
  }
  const archive = name + '.zip';
  const path = resolve(output, archive);
  execFileSync('zip', ['-q', '-X', path, '-@'], {
    cwd: output,
    input: entries.sort().join('\n') + '\n',
    env: { ...process.env, TZ: 'UTC', ZIPOPT: '', COPYFILE_DISABLE: '1' },
  });
  await rm(root, { recursive: true });
  const digest = createHash('sha256')
    .update(await readFile(path))
    .digest('hex');
  await writeFile(join(output, 'SHA256SUMS'), digest + '  ' + archive + '\n');
  console.log('Packed', entries.length, 'files into', archive);
});
