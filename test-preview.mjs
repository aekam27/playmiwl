import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

// Let the OS pick a loopback port. Source, release and archive previews can coexist.
export async function withPreview(directory, check, args = []) {
  const child = spawn(process.execPath, [join(directory, 'serve.mjs'), ...args], {
    env: { ...process.env, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const stopped = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', resolve);
  });
  const lines = createInterface({ input: child.stdout });
  try {
    const { value } = await lines[Symbol.asyncIterator]().next();
    const match = /^Local preview: (http:\/\/127\.0\.0\.1:\d+)\/$/.exec(value);
    if (!match) throw Error('Preview did not start');
    await check(match[1]);
  } finally {
    lines.close();
    child.kill();
    await stopped;
  }
}
