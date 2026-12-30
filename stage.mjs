import { lstat, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';

// Build next to the destination so all renames stay on the same filesystem.
// Only this invocation's staging directory and the replaced output are disposable.
export async function stageDirectory(destination, write) {
  const work = await mkdtemp(destination + '.stage-');
  const next = join(work, 'next');
  const previous = join(work, 'previous');
  let keepBackup = false;
  try {
    await mkdir(next);
    await write(next);
    const existing = await lstat(destination).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (existing) {
      if (!existing.isDirectory()) throw Error('Expected a directory at ' + destination);
      await rename(destination, previous);
    }
    try {
      await rename(next, destination);
    } catch (error) {
      if (existing) {
        try {
          await rename(previous, destination);
        } catch (restoreError) {
          keepBackup = true;
          throw new AggregateError([error, restoreError], 'Recover the previous build from ' + previous);
        }
      }
      throw error;
    }
  } finally {
    if (!keepBackup) await rm(work, { recursive: true, force: true });
  }
}
