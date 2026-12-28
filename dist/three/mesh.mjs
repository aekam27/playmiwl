import * as T from '../vendor/three.module.min.js';
import { reflectCity } from './reflections.mjs';
export { T };
export const tau = 2 * Math.PI,
  pi = Math.PI,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (x, target, rate, dt) => target + (x - target) * Math.exp(-rate * dt);
export const angleTo = (x, y) => Math.atan2(Math.sin(y - x), Math.cos(y - x));
export const rng = (seed) => () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
// The renderer visits descendants of hidden groups during its matrix pass.
// Skip sleeping rigs, but refresh the whole branch on its first visible frame.
class SceneGroup extends T.Group {
  updateMatrixWorld(force) {
    if (!this.visible) {
      this.matrixWorldNeedsUpdate = true;
      return;
    }
    super.updateMatrixWorld(force);
  }
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new SceneGroup();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}

// On CPU WebGL, switching between instanced and regular vertex layouts
// can trigger driver compilation as batches enter/leave the frame. Reuse
// ordinary meshes there. Only transforms change after the pool fills.
export function meshCopies(parent, geometry, material, setup) {
  const pool = [];
  let count = 0;
  return {
    add(matrix) {
      let mesh = pool[count++];
      if (!mesh) {
        mesh = new T.Mesh(geometry, material);
        mesh.matrixAutoUpdate = false;
        setup?.(mesh);
        parent.add(mesh);
        pool.push(mesh);
      }
      mesh.visible = true;
      mesh.matrix.copy(matrix);
      mesh.matrixWorldNeedsUpdate = true;
      return mesh;
    },
    flush() {
      for (let i = count; i < pool.length; i++) pool[i].visible = false;
      count = 0;
    },
  };
}
// Seeded, mipmapped colour grain projected in local space. It stays fixed
// to moving ledges and limbs, and needs no external texture requests.
const grainBytes = new Uint8Array(128 * 128),
  sample = rng(2013);
for (let i = 0; i < grainBytes.length; i++) grainBytes[i] = sample() * 255;
const grain = new T.DataTexture(grainBytes, 128, 128, T.RedFormat);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.generateMipmaps = true;
grain.minFilter = T.LinearMipmapLinearFilter;
grain.magFilter = T.LinearFilter;
grain.needsUpdate = true;
export function grained(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain };
    const coords = 'varying vec2 surfaceUV;\n';
    shader.vertexShader =
      coords +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsurfaceUV = position.xz + position.y * vec2(0.61,0.93);',
      );
    shader.fragmentShader =
      coords +
      'uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' +
          'float fleck = texture2D(grain, surfaceUV*.37).r;' +
          'float mottle = texture2D(grain, surfaceUV*.016).r;' +
          'diffuseColor.rgb *= .74 + fleck*.22 + mottle*.23;',
      );
  };
  return material;
}
const base = grained(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));
const glass = finish(0.29, 0.32, false, true);
const lamp = new T.MeshBasicMaterial({ vertexColors: true });
// Sample in world space so highlights travel over panels through a turn.
// The country courses keep their own sky and treeline.
function finish(roughness, metalness, glazing, metal = false) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness });
  material.customProgramCacheKey = () => (glazing ? 'tinted-window' : metal ? 'alloy' : 'painted-steel');
  material.onBeforeCompile = (shader) => {
    const surface = glazing ? '0.18' : metal ? '0.28' : '0.047';
    reflectCity(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 eyeRay=normalize(vViewPosition);
      vec3 refl=inverseTransformDirection(reflect(-eyeRay,normal),viewMatrix);
      float f=${surface}+(1.0-${surface})*pow(1.0-clamp(dot(normal,eyeRay),0.0,1.0),3.4);
      if(cityNight>=0.){
        vec3 world=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 bounce=districtLight(world,refl,${glazing ? '0.24' : metal ? '1.36' : '0.65'});
        vec3 coat=bounce*${metal ? 'sqrt(diffuseColor.rgb)' : 'vec3(1.)'};
        // Preserve the base colour under the clear coat, including at night.
        outgoingLight=outgoingLight*(1.-.43*f)+coat*(.038+.83*f);
      }else{
      float h=refl.x*4.0+refl.z*1.2;
      float forest=0.10+0.08*sin(h*3.7)+.05*sin(refl.z*36.0)+.012*sin(h*21.1);
      vec3 skyTone=mix(vec3(.9,1.29,1.64),vec3(.12,.33,.67),smoothstep(.12,.83,refl.y));
      float cloud=sin(h*2.9+refl.y*22.0)*sin(2.7*refl.z+refl.y*12.0);
      skyTone+=max(cloud*.21,0.0);
      vec3 surfaceLight=mix(vec3(.036,.028,.039),skyTone,smoothstep(forest-.105,forest+.075,refl.y));
      surfaceLight+=vec3(1.,.8,.52)*pow(max(0.,dot(refl,normalize(vec3(-.62,.55,.57)))),55.)*3.0;
      surfaceLight+=vec3(1.04,1.18,1.37)*exp(-abs(refl.y-.25-.13*refl.x)*29.);
      outgoingLight=mix(outgoingLight,surfaceLight${metal ? '*sqrt(diffuseColor.rgb)' : ''},f*${glazing ? '0.53' : '0.77'});
      }
      #include <opaque_fragment>`,
    );
  };
  return material;
}
// The baked surfaces use local metres, including the moving cupboard doors.
// The same mip chain filters the wood pores, leaves and carpet weave.
function surfaceFinish(kind, roughness, pattern, lighting = '') {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness });
  mat.customProgramCacheKey = () => kind;
  mat.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: grain };
    const io = 'varying vec3 panelPoint; varying float topFace;\n';
    s.vertexShader =
      io +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      panelPoint=position;
      topFace=abs(normal.y);`,
      );
    s.fragmentShader =
      io +
      'uniform sampler2D grain;\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + pattern)
        .replace('#include <opaque_fragment>', lighting + '\n#include <opaque_fragment>');
  };
  return mat;
}
const materials = {
  wood: base,
  foliage: surfaceFinish(
    'foliage',
    0.89,
    `
    vec2 leafUV=panelPoint.xz+panelPoint.y*vec2(.81,-.62);
    float canopy=texture2D(grain,leafUV*.042).r;
    float leaves=texture2D(grain,leafUV*vec2(.143,.225)).r;
    float flecks=smoothstep(.44,.79,.44*canopy+.56*leaves);
    diffuseColor.rgb*=mix(vec3(.48,.56,.63),vec3(1.7,1.43,1.05),flecks);
    diffuseColor.rgb+=vec3(.064,.061,.011)*smoothstep(.71,.97,leaves)*canopy;`,
  ),
  walnut: surfaceFinish(
    'walnut',
    0.49,
    `
    vec2 grainUV=topFace>.72 ? panelPoint.zx : vec2(panelPoint.x+panelPoint.z,panelPoint.y);
    float bend=texture2D(grain,grainUV*vec2(.031,.009)).r;
    grainUV.x+=.023*bend+.012*sin(6.*grainUV.y+3.3*bend);
    float rings=texture2D(grain,grainUV*vec2(.234,.006)).r;
    float fibre=texture2D(grain,grainUV*vec2(1.23,.045)).r;
    diffuseColor.rgb*=.64+.39*rings+.26*fibre+.12*bend;
    diffuseColor.gb*=.95+.1*rings;`,
  ),
  carpet: surfaceFinish(
    'carpet',
    0.94,
    `
    vec2 p=panelPoint.xz;
    vec2 tile=floor((p+vec2(.913,0.))/vec2(1.826,1.7));
    vec2 weave=mod(tile.x+tile.y,2.)<1.?p:p.yx;
    float thread=texture2D(grain,weave*vec2(.53,.044)).r;
    float wool=texture2D(grain,p*.85).r;
    float strip=1.-smoothstep(1.77,1.83,abs(p.x));
    diffuseColor.rgb*=.64+.39*thread+.31*wool;
    diffuseColor.rgb*=mix(vec3(.84,.88,.94),vec3(1.19,1.11,1.09),strip);`,
  ),
  stone: surfaceFinish(
    'stone',
    0.34,
    `
    vec2 p=panelPoint.xz;
    float cloud=texture2D(grain,p*.017).r;
    float chip=texture2D(grain,p*.46).r;
    diffuseColor.rgb*=.81+.21*cloud+.14*chip+.28*smoothstep(.8,1.,chip);`,
    `
    // Mirror the strip lights on the lobby ceiling into the polished tiles.
    vec3 ray=-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec2 ceiling=panelPoint.xz+ray.xz*(6.7/max(.01,-ray.y));
    float row=abs(mod(-ceiling.y+.32,2.64)-1.32);
    float bar=1.-smoothstep(3.15,3.75,abs(abs(ceiling.x)-5.4));
    float span=1.-smoothstep(5.15,5.86,abs(ceiling.y+5.6));
    float bulb=.063*(1.-smoothstep(.03,.59,row))+.12*(1.-smoothstep(.0,.22,row));
    outgoingLight+=vec3(1.,.84,.63)*bulb*span*bar;`,
  ),
  metal: glass,
  light: lamp,
  paint: finish(0.26, 0.22, false),
  window: finish(0.16, 0.52, true),
};
// Decide this once, before any actor is built. Keeping all opaque finishes
// on one lighting program also lets bake merge them into one draw per joint.
export let compact = false,
  lean = false,
  software = false;
export function configureMeshes(budget) {
  compact = budget.compact;
  lean = budget.lean;
  software = !!budget.software;
  if (!lean) return;
  const matte = new T.MeshLambertMaterial({ vertexColors: true });
  for (const key of Object.keys(materials)) {
    if (key !== 'light') materials[key] = matte;
  }
}
// Builders yield between batches of geometry. If an object is already in
// view, as on a restored save, finish it before showing the next frame.
export function buildStep(task, urgent) {
  do {
    const next = task.next();
    if (next.done) return next.value;
  } while (urgent);
}
export function skin(g, geo, color, finish = 'wood') {
  return piece(g, geo, color, 0, 0, 0, 1, 1, 1, finish);
}
const sphere = new T.SphereGeometry(1, 16, 12),
  bead = new T.SphereGeometry(1, 10, 7),
  smallBead = new T.SphereGeometry(1, 8, 6),
  canopy = new T.SphereGeometry(1, 6, 4),
  pebble = new T.DodecahedronGeometry(1),
  box = new T.BoxGeometry(),
  gem = new T.OctahedronGeometry(1);
const prim = new Map();
function cached(key, create) {
  if (!prim.has(key)) prim.set(key, create());
  return prim.get(key);
}
const v = new T.Vector3();
function piece(parent, geo, color, x, y, z, sx, sy, sz, finish = 'wood') {
  const m = new T.Mesh(geo, materials[finish]);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.userData.tint = color;
  parent.add(m);
  return m;
}
export function ball(g, c, x, y, z, w, h = w, d = w, f) {
  const radius = Math.max(w, h, d);
  const geometry = software
    ? canopy
    : lean
      ? radius < 0.12
        ? canopy
        : smallBead
      : compact
        ? radius < 0.058
          ? canopy
          : radius < 0.18
            ? smallBead
            : bead
        : radius < 0.058
          ? smallBead
          : sphere;
  return piece(g, geometry, c, x, y, z, w, h, d, f);
}
export function rock(g, c, x, y, z, w, h = w, d = w, f) {
  return piece(g, f === 'foliage' ? canopy : pebble, c, x, y, z, w, h, d, f);
}
export function jewel(g, c, x, y, z, w, h = w, d = w, f) {
  return piece(g, gem, c, x, y, z, w, h, d, f);
}
export function block(g, c, x, y, z, w, h, d, f) {
  return piece(g, box, c, x, y, z, w, h, d, f);
}
export function rounded(g, c, x, y, z, w, h, d, r = 0.08, f) {
  if (software && Math.min(w, h, d) < 0.085) return block(g, c, x, y, z, w, h, d, f);
  const steps = compact ? 3 : 5;
  const geo = cached([w, h, d, r, steps].join('r'), () => {
    const a = new T.BoxGeometry(w, h, d, steps, steps, steps),
      p = a.attributes.position,
      n = a.attributes.normal;
    const lim = new T.Vector3(w / 2, h / 2, d / 2),
      radius = Math.min(r, w / 2, h / 2, d / 2) * 0.995;
    const q = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      q.copy(v);
      for (const j of ['x', 'y', 'z']) {
        v[j] =
          Math.sign(q[j]) *
          (lim[j] - radius + (radius * (Math.abs(v[j]) / lim[j] - 1 / steps) * steps) / (steps - 1));
        q[j] = clamp(v[j], -lim[j] + radius, lim[j] - radius);
      }
      v.sub(q).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      v.multiplyScalar(radius).add(q);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return a;
  });
  return piece(g, geo, c, x, y, z, 1, 1, 1, f);
}
export function post(g, c, x, y, z, base, top, h, sides = 10, f) {
  if (software && sides > 5) sides = Math.max(5, Math.ceil(sides * 0.34));
  else if (lean && sides > 6) sides = Math.max(6, Math.round(sides * 0.52));
  else if (compact && sides > 8) sides = Math.max(8, Math.round(sides * 0.64));
  const ratio = top / base;
  const geo = cached('c' + ratio + '/' + sides, () => new T.CylinderGeometry(ratio, 1, 1, sides));
  return piece(g, geo, c, x, y, z, base, h, base, f);
}
const vertical = new T.Vector3(0, 1, 0);
export function bar(g, c, a, b, r, tip = r, f, sides = 9) {
  const [x, y, z] = a,
    [X, Y, Z] = b;
  const diff = new T.Vector3(X - x, Y - y, Z - z);
  const m = post(g, c, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, r, tip, diff.length(), sides, f);
  m.quaternion.setFromUnitVectors(vertical, diff.normalize());
  return m;
}
export function ring(g, c, x, y, z, r, t, f, segments = 28) {
  const sides = lean ? 4 : compact ? 5 : 7;
  if (compact) segments = Math.max(10, Math.round(segments * (lean ? 0.54 : 0.65)));
  const geo = cached(
    't' + t / r + '/' + segments + '/' + sides,
    () => new T.TorusGeometry(1, t / r, sides, segments),
  );
  return piece(g, geo, c, x, y, z, r, r, r, f);
}

// Flatten rigid parts together once. Joints stay separate, so, for example,
// ten painted toes can move with a foot in a single draw call.
const tint = new T.Color(),
  normal = new T.Matrix3(),
  axis = new T.Vector3();
export function bake(g, shadows = true, receive = true) {
  const parts = g.children.filter((m) => m.userData.tint !== undefined);
  for (const mat of new Set(Object.values(materials))) {
    const pack = parts.filter((m) => m.material === mat);
    if (!pack.length) continue;
    let vertices = 0,
      indices = 0;
    for (const m of pack) {
      const geo = m.geometry;
      vertices += geo.attributes.position.count;
      indices += geo.index?.count ?? geo.attributes.position.count;
    }
    const positions = new Float32Array(vertices * 3),
      normals = new Float32Array(vertices * 3),
      colors = new Float32Array(vertices * 3);
    const elements = vertices > 65534 ? new Uint32Array(indices) : new Uint16Array(indices);
    let off = 0,
      k = 0;
    for (const m of pack) {
      m.updateMatrix();
      normal.getNormalMatrix(m.matrix);
      tint.set(m.userData.tint);
      const geo = m.geometry,
        p = geo.attributes.position,
        n = geo.attributes.normal,
        idx = geo.index;
      for (let i = 0; i < p.count; i++) {
        const j = (off + i) * 3;
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrix).toArray(positions, j);
        axis.fromBufferAttribute(n, i).applyNormalMatrix(normal).toArray(normals, j);
        tint.toArray(colors, j);
      }
      for (let i = 0; i < (idx?.count ?? p.count); i++) elements[k++] = off + (idx ? idx.getX(i) : i);
      off += p.count;
      m.parent = null;
    }
    const geo = new T.BufferGeometry();
    for (const [name, attr] of [
      ['position', positions],
      ['normal', normals],
      ['color', colors],
    ])
      geo.setAttribute(name, new T.BufferAttribute(attr, 3));
    geo.setIndex(new T.BufferAttribute(elements, 1));
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = shadows && mat !== lamp;
    mesh.receiveShadow = receive && mat !== lamp;
    g.add(mesh);
  }
  // Drop all source primitives in one pass instead of repeatedly splicing the array.
  g.children = g.children.filter((child) => child.parent === g);
  return g;
}
export function gradient(stops) {
  const a = document.createElement('canvas');
  a.width = a.height = 128;
  const ctx = a.getContext('2d'),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const s of stops) grad.addColorStop(...s);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(a);
}
let haloMap, shadeMap;
const halos = new Map();
export function glow(g, x, y, z, c, r, opacity = 0.65) {
  haloMap ??= gradient([
    [0, '#fff'],
    [0.16, '#ffffffaa'],
    [0.4, '#ffffff3f'],
    [1, '#ffffff00'],
  ]);
  const key = c + '/' + opacity;
  if (!halos.has(key))
    halos.set(
      key,
      new T.SpriteMaterial({
        map: haloMap,
        color: c,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
  const s = new T.Sprite(halos.get(key));
  s.scale.set(r, r, 1);
  s.position.set(x, y, z);
  g.add(s);
  return s;
}
export function shadow(g, w, d, contact = false) {
  shadeMap ??= gradient([
    [0, '#fff'],
    [0.45, '#ffffffba'],
    [0.78, '#ffffff40'],
    [1, '#ffffff00'],
  ]);
  const s = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: contact ? underbody() : shadeMap,
      color: 0x0d1024,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  s.rotation.x = -pi / 2;
  g.add(s);
  return s;
}
let tyreMap;
function underbody() {
  if (tyreMap) return tyreMap;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 20; i++) {
    ctx.globalAlpha = 0.103;
    ctx.beginPath();
    ctx.roundRect(12 + i * 0.81, 7 + i * 0.71, 104 - 1.62 * i, 114 - 1.42 * i, 22 - i * 0.6);
    ctx.fill();
  }
  tyreMap = new T.CanvasTexture(c);
  tyreMap.userData.shared = true;
  return tyreMap;
}
export function dispose(root) {
  const geo = new Set(),
    mats = new Set();
  root.traverse((obj) => {
    if (obj.isMesh || obj.isPoints || obj.isLine) {
      if (obj.isInstancedMesh) obj.dispose();
      geo.add(obj.geometry);
      if (!Object.values(materials).includes(obj.material)) mats.add(obj.material);
    }
  });
  for (const g of geo) g.dispose();
  for (const m of mats) {
    if (m.map && m.map !== shadeMap && !m.map.userData.shared) m.map.dispose();
    m.dispose();
  }
  root.clear();
}
