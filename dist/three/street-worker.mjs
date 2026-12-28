import { paintSurface, paintShade } from './street-paint.mjs';

const makeCanvas = (w, h) => new OffscreenCanvas(w, h);
let district, shade;
self.onmessage = ({ data }) => {
  if (data.type === 'init') {
    district = data.district;
    shade = makeCanvas(data.width, data.height);
    const tiles = [data.size, 512].map((size, i) => {
      const canvas = makeCanvas(size, size);
      paintSurface(canvas, makeCanvas, i === 1);
      return canvas.transferToImageBitmap();
    });
    self.postMessage({ tiles }, tiles);
  } else {
    paintShade(shade, district, data.direction, data.depth);
    const mask = shade.transferToImageBitmap();
    self.postMessage({ mask }, [mask]);
  }
};
