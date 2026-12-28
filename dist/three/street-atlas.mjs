import { T, compact, lean, software } from './mesh.mjs';
import { coast, volumes, lots } from '../roam.mjs';
import { paintShade, paintSurface } from './street-paint.mjs';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Begin during character setup. Only the currently requested sun position
// can be in flight. A late worker never delays input or queues stale frames.
export function streetAtlas() {
  const size = compact ? 1024 : 2048;
  const width = lean ? 438 : 876,
    height = lean ? 276 : 552;
  const district = {
    coast,
    volumes: volumes.map(({ x, z, w, d, h }) => ({ x, z, w, d, h })),
    lots: lots.filter((b) => b.tree),
  };
  let worker,
    busy = false,
    finished = false,
    previous,
    timer,
    onReady;
  const ready = new Promise((resolve) => {
    onReady = resolve;
  });
  const tiles = [size, 512].map(() => {
    const map = new T.CanvasTexture(null);
    map.flipY = false;
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = software ? 1 : lean ? 2 : 4;
    map.addEventListener('dispose', () => map.image?.close?.());
    return map;
  });
  function install(images) {
    if (finished) {
      images.forEach((image) => image.close?.());
      return;
    }
    for (let i = 0; i < tiles.length; i++) {
      tiles[i].image = images[i];
      tiles[i].needsUpdate = true;
    }
    finished = true;
    onReady();
  }
  function ensure() {
    if (finished) return;
    install(
      [size, 512].map((n, i) => {
        const surface = makeCanvas(n, n);
        paintSurface(surface, makeCanvas, i === 1);
        return surface;
      }),
    );
  }
  const canvas = makeCanvas(width, height);
  const mask = new T.CanvasTexture(canvas);
  mask.generateMipmaps = mask.flipY = false;
  mask.minFilter = T.LinearFilter;
  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    busy = false;
    onReady();
  }
  function setMask(source) {
    mask.image.close?.();
    mask.image = source;
    mask.needsUpdate = true;
  }
  if (
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    OffscreenCanvas.prototype.transferToImageBitmap
  ) {
    try {
      const path = typeof STREET_WORKER_URL === 'string' ? STREET_WORKER_URL : './street-worker.mjs';
      worker = new Worker(new URL(path, import.meta.url), { type: 'module', name: 'Harbour lighting' });
      worker.onerror = (event) => {
        event.preventDefault();
        stop();
      };
      worker.onmessageerror = stop;
      worker.onmessage = ({ data }) => {
        if (data.tiles) {
          install(data.tiles);
        } else {
          clearTimeout(timer);
          busy = false;
          if (worker) setMask(data.mask);
          else data.mask.close();
        }
      };
      worker.postMessage({ type: 'init', district, width, height, size });
    } catch {
      stop();
    }
  }
  return {
    mask,
    tiles,
    async prepare() {
      // Geometry building may finish before the browser dispatches the
      // worker's message. Wait only behind the loading screen on street saves.
      if (!finished && worker) {
        let timeout;
        await Promise.race([
          ready,
          new Promise((resolve) => {
            timeout = setTimeout(resolve, 240);
          }),
        ]);
        clearTimeout(timeout);
      }
      ensure();
    },
    ensure,
    shade(direction, depth) {
      if (busy) return;
      const step = software ? 0.04 : lean ? 0.009 : 0.0035;
      if (
        previous &&
        Math.abs(previous.direction - direction) < step &&
        Math.abs(previous.depth - depth) < step
      )
        return;
      const initial = !previous;
      previous = { direction, depth };
      if (worker && !initial) {
        busy = true;
        worker.postMessage(previous);
        timer = setTimeout(() => {
          stop();
          previous = null;
        }, 2500);
      } else {
        // The initial shade must be ready for the first visible frame.
        paintShade(canvas, district, direction, depth);
        setMask(canvas);
      }
    },
    dispose() {
      stop();
      finished = true;
      for (const map of tiles) {
        map.image?.close?.();
        map.image = null;
      }
      mask.image.close?.();
      mask.dispose();
    },
  };
}
