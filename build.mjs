import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, lstat, readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { stageDirectory } from './stage.mjs';

// Keep the source server, classic game and shared links working.
// Only the deployed index uses the packed scripts and styles.
await stageDirectory('site-build', async (outdir) => {
  await cp('dist', outdir, {
    recursive: true,
    filter: async (file) => {
      if (basename(file).startsWith('.')) return false;
      if ((await lstat(file)).isSymbolicLink()) throw Error('Unexpected link in game assets: ' + file);
      return true;
    },
  });
  const read = (file) => readFile('dist/' + file, 'utf8');
  let html = await read('index.html');
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)];
  if (!links.length) throw Error('Missing game styles');
  const source = (await Promise.all(links.map(([, file]) => read(file)))).join('\n');
  const { code } = await transform(source, { loader: 'css', minify: true, target: 'safari15' });
  const style = 'city-' + createHash('sha256').update(code).digest('hex').slice(0, 12) + '.css';
  await writeFile(outdir + '/' + style, code);
  for (const [link] of links)
    html = html.replace(link, link === links[0][0] ? '<link rel="stylesheet" href="' + style + '">' : '');

  // Place chunks beside index.html. Report art uses import.meta.url.
  const entryPoints = ['dist/game.mjs', 'dist/three/world.mjs', 'dist/three/roam-view.mjs'];
  // Build the module worker independently so its imports cannot pull in the 3D runtime.
  const worker = await build({
    entryPoints: ['dist/three/street-worker.mjs'],
    bundle: true,
    format: 'esm',
    target: 'es2022',
    outdir,
    minify: true,
    metafile: true,
    entryNames: '[name]-[hash]',
  });
  const workerFile = Object.keys(worker.metafile.outputs)[0].slice(outdir.length + 1);
  const { metafile } = await build({
    define: { STREET_WORKER_URL: JSON.stringify('./' + workerFile) },
    entryPoints,
    bundle: true,
    format: 'esm',
    splitting: true,
    target: 'es2022',
    outdir,
    minify: true,
    keepNames: true,
    metafile: true,
    entryNames: '[name]-[hash]',
    chunkNames: 'part-[hash]',
  });
  const files = Object.entries(metafile.outputs);
  const scripts = new Set();
  function preload(path) {
    if (scripts.has(path)) return;
    scripts.add(path);
    for (const dep of metafile.outputs[path].imports) if (dep.kind === 'import-statement') preload(dep.path);
  }
  for (const [path, item] of files) {
    if (!entryPoints.includes(item.entryPoint)) continue;
    preload(path);
    if (item.entryPoint === 'dist/game.mjs')
      html = html.replace("import('./game.mjs')", "import('./" + path.slice(outdir.length + 1) + "')");
  }
  if (!html.includes("import('./game-") || !scripts.size) throw Error('Missing game entry');
  html = html.replace(
    /(?:<link rel="modulepreload" [^>]+>\s*)+/,
    [...scripts]
      .map((path) => '<link rel="modulepreload" href="' + path.slice(outdir.length + 1) + '">')
      .join('\n') + '\n',
  );
  await writeFile(outdir + '/index.html', html);
  console.log(
    'Packed',
    links.length,
    'stylesheets and',
    Object.keys(metafile.inputs).length,
    'modules into one stylesheet and',
    scripts.size,
    'initial scripts.',
  );
});
