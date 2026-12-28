// Pure Canvas 2D painters, shared by the worker and the compatibility path.
const pi = Math.PI;
const sides = [-1, 1];
const rng = (seed) => () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;

// Paint in the texture's native orientation. WebGL ignores UNPACK_FLIP_Y
// for ImageBitmap uploads. Use the same coordinates for a plain canvas.
export function paintSurface(canvas, makeCanvas, water) {
  const { width: w, height: h } = canvas;
  const c = canvas.getContext('2d', { alpha: false });
  // Plane UVs increase north from Quay Road. Paint in map coordinates.
  if (water) {
    const random = rng(571);
    c.fillStyle = '#2d6286';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5500; i++) {
      c.fillStyle = random() > 0.24 ? '#8bbad235' : random() > 0.76 ? '#ffca946a' : '#263c6345';
      c.fillRect(random() * 512, random() * 512, random() * 29 + 0.5, random() * 2 + 0.5);
    }

    return;
  }
  const random = rng(183);
  c.save();
  c.scale(w / 66, h / 78);
  const rect = (colour, ...args) => {
    c.fillStyle = colour;
    c.fillRect(...args);
  };
  rect('#333d53', 0, 0, 66, 78);
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(66, 78);
      c.rotate(pi);
    }
    for (const vertical of [false, true]) {
      c.save();
      if (vertical) c.transform(0, 1, 1, 0, 0, 0);
      const end = vertical ? 78 : 66;
      for (const y of [1.93, 3.46, 5.37, 6.71]) rect('#26304966', 8, y, end - 16, 0.45);
      rect('#f8b158', 11, 0.12, end - 22, 0.095);
      rect('#e8ece4', 8, 7.28, end - 16, 0.106);
      for (let x = 13; x < end - 12; x += 5.3) rect('#d3dadc', x, 4.31, 2.4, 0.101);
      for (let j = 0; j < 7; j++) {
        rect('#e3ded2', 8.43, 0.36 + j * 1.028, 2.22, 0.49);
        rect('#e3ded2', end - 10.65, 0.36 + j * 1.028, 2.22, 0.49);
      }
      rect('#e3ded2', 11.29, 0.18, 0.19, 7.08);
      c.restore();
    }
    c.restore();
  }
  roadWear(c, rect);
  // Recessed drains and raised lane reflectors are paint in the same
  // tile, so they never shimmer above the tarmac during a fast turn.
  for (const flip of [false, true]) {
    c.save();
    if (flip) c.transform(0, 1, 1, 0, 0, 0);
    const end = flip ? 78 : 66,
      across = flip ? 66 : 78;
    for (const side of [0, 1]) {
      const edge = side ? across - 7.58 : 7.58;
      for (const x of [14, end - 15]) {
        rect('#1c2334', x, edge - 0.205, 1.14, 0.41);
        for (let i = 0; i < 8; i++) rect('#646a77', x + 0.04 + 0.14 * i, edge - 0.18, 0.042, 0.36);
      }
      for (let i = 0; i < 9; i++) {
        const x = 11 + ((end - 22) * i) / 8,
          z = side ? across - 0.16 : 0.16;
        rect('#392c2a', x - 0.09, z - 0.11, 0.22, 0.22);
        rect('#ffe592', x - 0.09, z - 0.09, 0.17, 0.145);
      }
      const curb = c.createLinearGradient(0, edge, 0, edge + (side ? 1 : -1) * 1.36);
      curb.addColorStop(0, '#0b182ecc');
      curb.addColorStop(1, '#0b182e00');
      rect(curb, 7.58, edge, end - 15.16, side ? 1.36 : -1.36);
    }
    c.restore();
  }
  rect('#384253', 7.58, 7.58, 50.84, 62.84);
  rect('#b4bcc2', 7.75, 7.75, 50.5, 62.5);
  rect('#525d71', 8, 8, 50, 62);
  for (let j = 0; j < 31; j++)
    for (let i = 0; i < 25; i++) {
      const col = random() > 0.5 ? '#8891a1' : '#818d9f';
      rect(col, 8.013 + i * 2, 8.013 + j * 2, 1.974, 1.974);
    }
  footpaths(c, rect);
  rect('#50596a', 22.47, 14.43, 21.06, 43.85);
  for (const s of sides) {
    rect('#49536b', 33 + s * 2.42, 8, 0.235, 7.25);
    rect('#eec790', 33 + s * 2.42 + 0.07, 8, 0.09, 7.25);
    rect('#596177', 33 + s * 18.55 - 3.55, 17.22, 7.1, 39.46);
    for (const z of [25, 49]) {
      const x = 33 + s * 18.55;
      c.save();
      c.translate(x - 1, z - 1);
      c.scale(0.72, 1);
      const shade = c.createRadialGradient(0, 0, 1, 0, 0, 10);
      shade.addColorStop(0, '#16223bbc');
      shade.addColorStop(1, '#14203e00');
      rect(shade, -10, -10, 20, 20);
      c.restore();
    }
  }
  const grad = c.createLinearGradient(0, 9, 0, 16);
  grad.addColorStop(0, '#25315000');
  grad.addColorStop(1, '#19263cbc');
  rect(grad, 22, 9, 22, 7);
  c.restore();
  // Tile the grain without reading four million pixels back from the GPU.
  const grain = makeCanvas(128, 128);
  const noise = grain.getContext('2d');
  const pixels = noise.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = random() * 22;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value > 11 ? 255 : 0;
    pixels.data[i + 3] = Math.abs(value - 11) * (value > 11 ? 1.4 : 3);
  }
  noise.putImageData(pixels, 0, 0);
  rect(c.createPattern(grain, 'repeat'), 0, 0, w, h);
}

// Keep the chipped edges, patches and contact shadows in the same mip
// chain as the road markings. No overlapping decals or physics bumps.
function roadWear(c, rect) {
  const rnd = rng(19224);
  function pothole(x, y, width, height) {
    c.save();
    c.translate(x, y);
    c.rotate((rnd() - 0.5) * 0.9);
    c.scale(width, height);
    const edge = Array.from({ length: 32 }, (_, j) => {
      const k = (j * pi) / 16,
        r = 0.76 + rnd() * 0.31 + 0.11 * Math.sin(3 * k);
      return [Math.cos(k) * r, Math.sin(k) * r];
    });
    for (const [scale, offset, fill] of [
      [1.16, 0, '#1d233777'],
      [1.04, 0.05, '#7f8181'],
      [1, 0, '#171e30'],
      [0.83, 0.09, '#373b46'],
      [0.71, 0.1, '#252a37'],
    ]) {
      c.beginPath();
      for (const [u, v] of edge) c.lineTo(u * scale, v * scale + offset);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    for (let j = 0; j < 45; j++) {
      const [u, v] = edge[Math.floor(rnd() * 32)],
        k = 0.91 + rnd() * 0.54;
      rect(rnd() > 0.49 ? '#252b37' : '#898780', u * k, v * k, rnd() * 0.095 + 0.027, rnd() * 0.12 + 0.035);
    }
    c.restore();
    for (let j = 0; j < 3; j++) {
      const angle = j * 2.09 + rnd();
      let a = x,
        b = y;
      c.beginPath();
      for (let k = 0; k < 9; k++) {
        a += Math.cos(angle) * 0.23 + (rnd() - 0.5) * 0.26;
        b += Math.sin(angle) * 0.13 + (rnd() - 0.5) * 0.2;
        if (k >= 3) c.lineTo(a, b);
      }
      c.strokeStyle = '#121a29b5';
      c.lineWidth = 0.049;
      c.stroke();
    }
  }
  function cover(x, y) {
    c.save();
    c.translate(x, y);
    c.rotate(0.51);
    for (const [r, col] of [
      [0.61, '#242c39'],
      [0.54, '#88919a'],
      [0.49, '#222c37'],
      [0.44, '#414b56'],
    ]) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * pi);
      c.fillStyle = col;
      c.fill();
    }
    for (let i = -2; i <= 2; i++) {
      const dx = Math.sqrt(0.136 - i * i * 0.017);
      rect('#162633', -dx, i * 0.13 - 0.03, 2 * dx, 0.067);
      rect('#74828c', -dx, i * 0.13 + 0.032, 2 * dx, 0.032);
    }
    c.restore();
  }
  for (const vertical of [false, true]) {
    c.save();
    if (vertical) c.transform(0, 1, 1, 0, 0, 0);
    const across = vertical ? 66 : 78;
    // Run the repair seam over the worn tyre tracks, inside the lane.
    const x = vertical ? 36 : 22;
    rect('#20283f', x, 1.1, 3.95, 2.31);
    rect('#2e3647', x + 0.07, 1.17, 3.81, 2.18);
    for (let i = 0; i < 48; i++)
      rect('#151d3080', x + rnd() * 4, 1.1 + 2.27 * (i % 2), 0.03 + rnd() * 0.16, 0.052);
    pothole(vertical ? 24 : 39, 2.71, 0.92, 0.54);
    pothole(vertical ? 55 : 18, across - 5.7, 0.67, 0.42);
    pothole(vertical ? 53 : 49, 5.6, 0.43, 0.33);
    cover(vertical ? 48 : 29, across - 2.21);
    cover(15.3, 5.48);
    // Worn paint along both crosswalks and the dashed lane markings.
    for (let k = 0; k < 580; k++) {
      const offset = k % 2 === 0 ? 0 : across - 7.28;
      rect(
        '#39405177',
        8.47 + rnd() * 2.14,
        offset + rnd() * 7.28,
        0.05 + rnd() * 0.12,
        0.043 + rnd() * 0.073,
      );
    }
    c.restore();
  }
}

function footpaths(c, rect) {
  const rnd = rng(846);
  // Slab bevels, streaks of rain and expansion strips.
  for (let j = 0; j < 31; j++)
    for (let i = 0; i < 25; i++) {
      const x = 8 + i * 2,
        y = 8 + j * 2;
      rect('#ecf1ec69', x + 0.04, y + 0.03, 1.92, 0.047);
      rect('#26334f55', x + 0.04, y + 1.918, 1.92, 0.067);
      if (rnd() > 0.83) rect('#6a605426', x + 0.04, y + 0.04, 1.88, 1.86);
    }
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(66, 78);
      c.rotate(pi);
    }
    for (const vertical of [false, true]) {
      c.save();
      if (vertical) c.transform(0, 1, 1, 0, 0, 0);
      const end = vertical ? 78 : 66;
      for (let i = 8; i < end - 8; i += 1.25) rect('#474f60', i, 7.73, 0.047, 0.31);
      rect('#36384766', 8, 8.04, end - 16, 0.15);
      for (const x of [8.43, end - 10.65]) {
        // Raised tactile paving at each zebra crossing.
        rect('#54505a', x - 0.07, 7.99, 2.34, 1.04);
        rect('#cb8d43', x, 8.03, 2.21, 0.928);
        for (let i = 0; i < 11; i++)
          for (let j = 0; j < 4; j++) {
            rect('#8e5d3b', x + 0.06 + i * 0.2, 8.07 + j * 0.226, 0.109, 0.126);
            rect('#ffcf70', x + 0.05 + i * 0.2, 8.12 + j * 0.226, 0.096, 0.088);
          }
      }
      c.restore();
    }
    c.restore();
  }
  for (let i = 0; i < 8; i++) rect(i % 2 ? '#bac0bb' : '#a9b2b5', 30.83, 8.03 + i * 0.793, 4.48, 0.754);
  for (const x of [30.46, 35.39]) {
    rect('#3b4350', x, 8, 0.184, 6);
    for (let j = 0; j < 55; j++) rect('#969699', x, 8 + j * 0.108, 0.184, 0.055);
  }
}

export function paintShade(canvas, { coast, volumes, lots }, direction, depth) {
  const c = canvas.getContext('2d', { alpha: false });
  const sx = canvas.width / (coast.right - coast.left),
    sz = canvas.height / (coast.top - coast.bottom);
  c.setTransform(sx, 0, 0, sz, -coast.left * sx, -coast.bottom * sz);
  c.fillStyle = 'black';
  c.fillRect(coast.left, coast.bottom, coast.right - coast.left, coast.top - coast.bottom);
  c.beginPath();
  for (const b of volumes) {
    const x = b.x,
      z = b.z,
      w = b.w / 2,
      d = (Math.sign(depth) * b.d) / 2;
    const tx = -direction * b.h,
      tz = depth * b.h;
    const s = tx < 0 ? -1 : 1;
    c.moveTo(x - s * w, z - d);
    c.lineTo(x + s * w, z - d);
    c.lineTo(x + tx + s * w, z + tz - d);
    c.lineTo(x + tx + s * w, z + tz + d);
    c.lineTo(x + tx - s * w, z + tz + d);
    c.lineTo(x - s * w, z + d);
    c.closePath();
  }
  c.shadowColor = 'white';
  c.shadowBlur = 4;
  c.fillStyle = 'white';
  c.fill();
  c.shadowBlur = 0;
  c.fillStyle = '#767676';
  c.beginPath();
  for (const b of lots)
    if (b.tree) {
      c.moveTo(b.x - direction * 4 + 3.4, b.z + depth * 4);
      c.ellipse(b.x - direction * 4, b.z + depth * 4, 3.4, 6.8, 0, 0, pi * 2);
    }
  c.fill();
}
