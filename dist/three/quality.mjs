const softwarePixels = 158000;

// Pick a starting budget before allocating the first drawing buffer.
// Browsers that hide the adapter still have the frame-time feedback below.
export function deviceBudget(gl, device) {
  const details = gl.getExtension('WEBGL_debug_renderer_info');
  const adapter = details ? gl.getParameter(details.UNMASKED_RENDERER_WEBGL) : '';
  const software = /SwiftShader|llvmpipe|softpipe|software rasterizer|basic render driver/i.test(adapter);
  // A low-power integrated GPU is often paired with eight logical CPU cores.
  const integrated =
    /Intel(?:\(R\))?.*\b(?:UHD|HD) Graphics|Radeon(?:\(TM\))? (?:Vega [2368]|R[345]) Graphics/i.test(adapter);
  const touch = device.maxTouchPoints > 0;
  const lean = software || integrated || device.deviceMemory <= 4 || device.hardwareConcurrency <= 4;
  const compact = lean || touch || device.hardwareConcurrency <= 6;
  return {
    software,
    lean,
    compact,
    // On a small CPU, starting one step lower avoids resizing the backing
    // buffer in the first turn. Stable frame times still restore full detail.
    initialLevel: software ? (device.hardwareConcurrency <= 4 ? 3 : 2) : 0,
    pixels: software ? softwarePixels : lean ? 425000 : compact ? 635000 : 1580000,
    shadow: lean || (compact && !touch) ? 0 : compact ? 512 : 1024,
  };
}

// Ask for costly multisampling only if the browser can provide it without
// a major performance caveat. A software-only browser can still run WebGL2.
export function gameContext(canvas, antialias) {
  const options = { alpha: false, powerPreference: 'high-performance' };
  if (antialias) {
    const gl = canvas.getContext('webgl2', {
      ...options,
      antialias: true,
      failIfMajorPerformanceCaveat: true,
    });
    if (gl) return gl;
  }
  return canvas.getContext('webgl2', { ...options, antialias: false });
}

// The first steps reduce distant detail and the drawing buffer together.
// If an adapter was hidden or misidentified, allow it to reach the same
// pixel budget as software WebGL. Never scale the HUD or input coordinates.
const scales = [1, 0.89, 0.78, 0.68];
export class RenderScale {
  constructor(budget = {}) {
    this.level = budget.initialLevel ?? (budget.software ? 2 : 0);
    this.maxLevel = 3;
    for (let pixels = budget.pixels; pixels > softwarePixels; pixels /= 2) this.maxLevel++;
    this.reset();
  }
  get pressure() {
    return Math.min(3, this.level);
  }
  get value() {
    return scales[this.pressure];
  }
  // Apply emergency caps to the pixel count, so a small viewport never
  // shrinks below the normal minimum on a machine reporting a strong GPU.
  fit(pixels) {
    if (this.level <= 3) return pixels;
    return Math.max(softwarePixels, pixels / 2 ** (this.level - 3));
  }
  reset() {
    this.recovery = 0;
    this.cooldown = 0.6;
    this.slow = 0;
    this.clearWindow();
  }
  clearWindow() {
    this.frames = this.late = this.missed = this.duration = this.worst = 0;
  }
  lower(steps) {
    this.level = Math.min(this.maxLevel, this.level + steps);
    this.reset();
  }
  update(dt) {
    if (!(dt > 0)) {
      this.reset();
      return this.value;
    }
    // A long interruption counts at most once. Repeated very long frames
    // must still trigger relief on a severely overloaded software driver.
    dt = Math.min(dt, 0.125);
    // Ignore a single shader compile or resize. A truly overloaded machine
    // should shed work within a few frames, even below 15 FPS.
    this.slow = dt > 0.043 ? this.slow + 1 : 0;
    if (this.slow >= 7 && this.level < this.maxLevel) {
      this.lower(2);
      return this.value;
    }
    if (this.cooldown > 0) {
      this.cooldown -= dt;
      return this.value;
    }
    this.frames++;
    this.duration += dt;
    this.worst = Math.max(this.worst, dt);
    if (dt > 0.026) this.late++;
    if (dt > 0.038) this.missed++;
    if (this.duration < 0.75 || this.frames < 6) return this.value;
    // Count uneven delivery as well as average FPS. Drop the longest
    // interval in each window so one unrelated event cannot force a resize.
    const mean = (this.duration - this.worst) / (this.frames - 1);
    const uneven = this.late - 1 > this.frames * 0.15;
    // Stable 30 Hz displays should never run through the emergency caps.
    const overloaded =
      this.level < 3 ? mean > 0.022 || uneven : mean > 0.035 || this.missed - 1 > this.frames * 0.1;
    const healthy = mean < 0.018 && this.late <= 1;
    this.recovery = healthy ? this.recovery + this.duration : 0;
    if (overloaded && this.level < this.maxLevel) {
      this.lower(mean > 0.038 ? 2 : 1);
    } else if (this.recovery >= 8 && this.level > 0) {
      this.level--;
      this.reset();
      this.cooldown = 2;
    }
    this.clearWindow();
    return this.value;
  }
}
