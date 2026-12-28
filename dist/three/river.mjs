import { T, group, bake, rock, jewel, bar, post, block, glow, rng, pi, clamp } from './mesh.mjs';
import { artMap, surface, drawMesh } from './surface.mjs';
import { pine, needles, finishTrees } from './environment.mjs';
import { stream } from './flight.mjs';

// The sky and reflected sky use the same exposure through the two transitions.
const skyVertex = `
varying vec2 coords;
void main(){coords=uv;gl_Position=vec4(position.xy,1.,1.);}
`;
const skyFragment = `
varying vec2 coords;
uniform sampler2D night, cavern, dawn;
uniform vec2 shift, scale;
uniform float roll, reflection, zone;
void main(){
 vec2 q=mix(coords,1.-coords,reflection)-.5;
 vec2 uv=vec2(q.x+q.y*roll,q.y-q.x*roll)*scale+shift;
 vec3 c=mix(texture2D(night,uv).rgb,texture2D(cavern,uv).rgb,clamp(zone,0.,1.));
 gl_FragColor=vec4(mix(c,texture2D(dawn,uv).rgb,max(zone-1.,0.)),1.);
 #include <colorspace_fragment>
}`;
const waterVertex = `
uniform mat4 mirrorMatrix;
varying vec4 projected;
varying vec3 world;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 projected=mirrorMatrix*vec4(world,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const waterFragment = `
uniform sampler2D mirror, ripples;
uniform vec3 tint, owl;
uniform float time;
varying vec4 projected;
varying vec3 world;
void main(){
 vec2 uv=projected.xy/projected.w*.5+.5;
 vec2 p=world.xz*vec2(.103,.32);
 vec2 d=texture2D(ripples,p-vec2(.07,.15)*time).rg-.5;
 d+=.47*(texture2D(ripples,p.yx*1.85+vec2(.22,-.03)*time).gr-.5);
 vec3 view=normalize(cameraPosition-world);
 vec2 v=world.xz-owl.xz;
 float wake=(1.-smoothstep(1.2,3.,owl.y))*smoothstep(0.,.45,v.y)*(1.-smoothstep(.6,6.,v.y));
 wake*=1.-smoothstep(.05,.58,abs(abs(v.x)-.49*v.y-.34));
 d*=.68+wake*1.8;
 vec3 n=normalize(vec3(d.x*.28,1.,d.y*.41));
 float fresnel=pow(1.-clamp(dot(n,view),0.,1.),3.);
 vec3 reflected=texture2D(mirror,clamp(uv+d*vec2(.038,.081),.002,.998)).rgb;
 vec3 c=mix(tint*(.72+d.y*.77),reflected,.37+.52*fresnel);
 vec3 h=normalize(normalize(vec3(.26,.25,-1.))+view);
 float glitter=pow(max(0.,dot(n,h)),190.);
 c+=vec3(.9,.81,.55)*glitter+vec3(.56,.89,1.)*wake*(.51+d.x*.56);
 gl_FragColor=vec4(c,1.-smoothstep(59.,113.,length(cameraPosition-world)));
 #include <colorspace_fragment>
}`;
// Two filtered height derivatives form a small seamless normal map.
function rippleMap() {
  const n = 128,
    data = new Uint8Array(n * n * 4),
    r = rng(455);
  const sample = Float32Array.from({ length: n * n }, () => r());
  const at = (x, y) => sample[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      data[i] = 128 + 116 * (at(x - 1, y) - at(x + 1, y));
      data[i + 1] = 128 + 116 * (at(x, y - 1) - at(x, y + 1));
      data[i + 3] = 255;
    }
  const m = new T.DataTexture(data, n, n);
  m.generateMipmaps = true;
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.magFilter = T.LinearFilter;
  m.minFilter = T.LinearMipmapLinearFilter;
  m.needsUpdate = true;
  return m;
}

function water(g) {
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: true });
  const mirror = new T.PerspectiveCamera(),
    matrix = new T.Matrix4(),
    direction = new T.Vector3();
  const ripples = rippleMap();
  const uniforms = {
    mirror: { value: target.texture },
    mirrorMatrix: { value: matrix },
    time: { value: 0 },
    ripples: { value: ripples },
    tint: { value: new T.Color() },
    owl: { value: new T.Vector3() },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
    transparent: true,
  });
  const pool = drawMesh(g, new T.PlaneGeometry(94, 216), mat, false, false);
  pool.rotation.x = -pi / 2;
  pool.renderOrder = -1;
  return {
    draw(renderer, scene, lens, sky, point, t, zone) {
      const w = Math.min(renderer.domElement.width, 1040);
      target.setSize(Math.round(w * 0.47), Math.round((w * 0.47) / lens.aspect));
      pool.position.z = point.z - 81;
      uniforms.time.value = t;
      uniforms.owl.value.copy(point);
      uniforms.tint.value
        .set(0x096477)
        .lerp(teal, Math.min(1, zone))
        .lerp(rose, Math.max(0, zone - 1));
      // Reflect both the forward and the up vector about the river. Project
      // this view back onto the water, then perturb by the ripple normals.
      mirror.position.copy(lens.position);
      mirror.position.y *= -1;
      lens.getWorldDirection(direction);
      direction.y *= -1;
      mirror.up.set(0, 1, 0).applyQuaternion(lens.quaternion);
      mirror.up.y *= -1;
      mirror.lookAt(direction.add(mirror.position));
      mirror.projectionMatrix.copy(lens.projectionMatrix);
      mirror.projectionMatrixInverse.copy(lens.projectionMatrixInverse);
      mirror.updateMatrixWorld();
      matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      const shadows = renderer.shadowMap.autoUpdate;
      const old = renderer.getRenderTarget();
      pool.visible = false;
      sky.reflection.value = 1;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, mirror);
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate = shadows;
      pool.visible = true;
      sky.reflection.value = 0;
    },
    dispose() {
      target.dispose();
      ripples.dispose();
    },
  };
}
const teal = new T.Color(0x18416f),
  rose = new T.Color(0x8b4654);
const palette = [0x254972, 0x493f89, 0xbe6875].map((c) => new T.Color(c));
// Blend scenery over several seconds instead of swapping maps in one frame.
const fade = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
const daylight = (x) => fade((x - 249) / 96) + fade((x - 565) / 104);

// A bridge leaves the full lane open below its keystone, including at maximum lift.
function bridge(g, d, zone) {
  const x = stream(d),
    z = -d,
    stone = zone === 1 ? 0x6555a6 : 0x685450;
  const curve = (a) => [x + 12.9 * Math.sin(a), 10.7 + 6.7 * Math.cos(a), z];
  for (let j = -16; j < 16; j++) {
    const a = ((j + 0.5) * pi) / 32;
    const [X, Y] = curve(a);
    const m = block(g, j % 2 ? stone : 0x867178, X, Y, z, 1.37, 1.18, 3.4);
    m.rotation.z = -Math.atan2(6.7 * Math.sin(a), 12.9 * Math.cos(a));
    bar(g, 0xefd296, curve(a - pi / 64), curve(a + pi / 64), 0.098, 0.098, 'light', 7);
    const h = 19 - Y;
    block(g, stone, X, Y + h * 0.5, z, 1.43, h, 2.85);
  }
  for (const s of [-1, 1]) {
    const b = x + s * 12.76;
    post(g, stone, b, 5, z, 1.89, 1.33, 12, 8);
    for (const h of [1, 9.4, 10.5]) post(g, 0xb98859, b, h, z, 1.8, 1.85, 0.32, 8, 'metal');
    for (const h of [4, 9, 14]) {
      const col = zone === 1 ? 0x86faff : 0xffc85b;
      post(g, 0xb97a35, b, h - 0.53, z + 2, 0.58, 0.61, 0.23, 8);
      post(g, col, b, h, z + 2, 0.33, 0.31, 0.94, 9, 'light');
      post(g, stone, b, h + 0.71, z + 2, 0.72, 0.04, 0.51, 8);
      glow(g, b, h, z + 2.21, col, 4.45, 0.92);
    }
  }
  // A sagging chain of individual hanging lights spans the arch.
  const knot = (i) => [x + 1.3 * i, 15.31 + 0.018 * i * i, z + 1.9];
  for (let i = -10; i <= 10; i++) {
    const a = knot(i);
    if (i < 10) bar(g, 0x633b12, a, knot(i + 1), 0.047, 0.047, 'metal', 6);
    if (i % 2) continue;
    const [X, Y, Z] = a;
    const col = zone === 1 ? 0x82e6ff : 0xffc45a;
    post(g, 0x633012, X, Y - 0.21, Z, 0.039, 0.039, 0.42, 6);
    jewel(g, col, X, Y - 0.53, Z, 0.16, 0.31, 0.16, 'light');
    glow(g, X, Y - 0.53, Z + 0.07, col, 1.62, 0.91);
  }
  block(g, stone, x, 19, z, 41, 1.2, 4.1);
  for (let i = -14; i <= 14; i++) block(g, stone, x + i * 1.6, 20.1, z, 0.88, 1.18, 4);
}
const fallMat = () =>
  new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 tc;uniform float time;
 void main(){
  float x=tc.x*92.+.74*sin(tc.y*8.+time+tc.x*17.);
  float y=tc.y*7.+time*6.;
  float foam=.53+.15*sin(2.*x+y)+.18*sin(3.49*x-y)+.09*cos(x*.43+y);
  float edge=smoothstep(0.,.19,min(tc.x,1.-tc.x));
  float a=foam*edge*(1.-smoothstep(.73,1.,tc.y))*(.7+.28*cos(tc.y*4.));
  gl_FragColor=vec4(.3,.91,1.,a);
  #include <colorspace_fragment>
 }`,
  });
function falls(g, d, s, material) {
  const x = stream(d),
    height = 13 + 6 * Math.cos(d);
  const curtain = surface(14, 12, (u, v) => {
    const w = 2 * u - 1;
    const z = 3.25 * w * (1 + 0.21 * (1 - v));
    return [x + s * (10.63 + 4.19 * v * v + 0.22 * Math.sin(u * 21) + 0.48 * w * w), v * height, z - d];
  });
  drawMesh(g, curtain, material, false, false);
  for (let j = -2; j <= 2; j++) glow(g, x + s * 10.5, 0.46, j * 1.24 - d, 0x78dfff, 3.8, 0.43);
}
const ridge = (s, x) =>
  (6.9 + 2.6 * Math.sin(0.145 * x + s * 4) + 2.1 * Math.sin(x * 0.069)) *
  (1 + 0.66 * Math.sin(pi * daylight(x) * 0.5));
function shore(g, start, s, rand, trees, material, fall) {
  const zone = Math.min(2, Math.max(0, Math.floor((start + 32) / 320)));
  const bank = surface(48, 14, (u, v) => {
    const x = start + 64 * u;
    const lvl = ridge(s, x);
    const ledge = Math.sin(x * 2.63 + v * 2) + Math.cos(x * 0.71 + v * 9);
    const y = -1.32 + v * (lvl + 2.6) + 0.34 * Math.sin(x * 0.8 + v * 19) * v;
    const out = 11.44 + Math.sin(0.137 * x) + 2.6 * v + 0.39 * ledge + v * v * 3;
    return [stream(x) + s * out, y, -x];
  });
  const uv = bank.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    uv.setXY(i, 0.049 + 0.898 * (1 - Math.abs(((u * 4) % 2) - 1)), 0.149 + v * 0.535);
  }
  drawMesh(g, bank, material, false, true);
  for (let j = 0; j < 46; j++) {
    const x = start + ((j + rand()) * 64) / 46,
      z = -x;
    const b = stream(x) + s * (12.3 + rand() * 2);
    const h = ridge(s, x);
    const c = [0x203447, 0x384265, 0x324251, 0x413852][j % 4];
    const height = 0.42 + rand() ** 2 * (h * 0.78);
    rock(g, c, b, height * 0.18, z, 1.48 + rand() * 0.93, height, 1 + rand() * 2).rotation.z =
      s * rand() * 0.2;
    if (j % 2 === 0) rock(g, 0x192638, b - s * 1.31, 0.04, z + 1, 1.47, 0.35 * rand() + 0.33, 1.07);
    const topX = b + s * (3 + rand() * 3);
    rock(g, c, topX, 0.61 * h, z, 2.23, h * 0.64, 2.89);
    if (zone === 1 && rand() < 0.74) {
      for (let k = 0; k < 3; k++) {
        const gem = jewel(
          g,
          k === 1 ? 0x44c5ef : 0x8e6fe5,
          b,
          1 + rand() * 1.5,
          z + rand() * 2,
          0.47,
          1.9 + rand() * 3,
          0.61,
          k === 1 ? 'light' : 'metal',
        );
        gem.rotation.z = s * (0.12 + rand() * 0.46);
      }
      if (j % 6 === 0) glow(g, b - s, 3, z, 0x389cff, 7, 0.7);
    } else {
      pine(g, topX, h - 0.3, z, 3 + rand() * 8, zone);
      if (j % 2 === 0) pine(g, b, height * 0.93, z, 2.7 + rand() * 5, zone);
      pine(g, topX + 6 * s, h - 2, z, 5 + rand() * 12, zone);
    }
  }
  if ((start / 64) % 2 === s || zone === 1) falls(g, start + (s < 0 ? 18 : 46), s, fall);
  finishTrees(g, trees);
}
// Project stone grain along the cliffs in world space so adjacent pieces
// read as one weathered surface. The tidal band stays dark at the waterline.
function stonework() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.gravel = { value: artMap('road') };
    shader.uniforms.basalt = { value: artMap('ledge') };
    shader.vertexShader =
      'varying vec3 wallPos;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwallPos=position;');
    shader.fragmentShader =
      'varying vec3 wallPos;uniform sampler2D gravel,basalt;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 v=vec2(wallPos.x+.69*wallPos.z,wallPos.y-.29*wallPos.z+.14*wallPos.x);
     float fleck=texture2D(gravel,.187*v).r;
     vec2 rockUV=.5+.5*sin(v*.44);
     vec3 rock=texture2D(basalt,rockUV*vec2(.87,.409)+vec2(.066,.179)).rgb;
     float wet=smoothstep(.07,1.49,wallPos.y+.23*sin(4.8*wallPos.x));
     diffuseColor.rgb*=vec3(.43+wet*.59)*clamp(.37+fleck*10.2,.39,2.);
     diffuseColor.rgb*=.55+clamp(rock*10.,0.,1.21);
   `,
      );
  };
  return mat;
}
export function valley(g) {
  const sky = {
    night: { value: artMap('valley') },
    dawn: { value: artMap('summit') },
    cavern: { value: artMap('grotto') },
    roll: { value: 0 },
    reflection: { value: 0 },
    zone: { value: 0 },
    shift: { value: new T.Vector2() },
    scale: { value: new T.Vector2() },
  };
  const skyPanel = drawMesh(
    g,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      uniforms: sky,
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    }),
    false,
    false,
  );
  skyPanel.frustumCulled = false;
  skyPanel.renderOrder = -5;
  const pool = water(g),
    chunks = new Map();
  const trees = needles(),
    fall = fallMat(),
    stone = stonework();
  const ledge = artMap('ledge');
  const material = new T.MeshStandardMaterial({
    map: ledge,
    bumpMap: ledge,
    bumpScale: 0.087,
    side: T.DoubleSide,
    roughness: 1,
    color: 0xc3cce2,
  });
  function chunk(index) {
    const start = 64 * index;
    const part = group(g);
    const rand = rng(421 + 512 * index);
    for (const s of [-1, 1]) shore(part, start, s, rand, trees, material, fall);
    if ([2, 4, 6, 8, 10, 13, 15].includes(index)) bridge(part, start + 12, Math.floor(index / 5));
    bake(part, false, true);
    for (const obj of part.children)
      if (obj.geometry?.attributes.color && obj.material.isMeshStandardMaterial && !obj.material.metalness)
        obj.material = stone;
    chunks.set(index, part);
  }
  return {
    update(renderer, scene, camera, pos, t, roll) {
      const d = -pos.z,
        z = daylight(d);
      for (let k = Math.floor((d - 20) / 64); k <= Math.floor((d + 150) / 64); k++)
        if (!chunks.has(k)) chunk(k);
      for (const [index, part] of chunks) part.visible = index * 64 + 64 > d - 16 && index * 64 < d + 118;
      const h = Math.min(0.78, 1.96 / camera.aspect);
      const w = Math.min(0.88, 0.374 * camera.aspect);
      sky.shift.value.set(0.5 + (0.5 - w * 0.5) * 0.56 + Math.cos(d / 42) * 0.023, 1 - h * 0.5 - 0.041);
      sky.scale.value.set(w, h);
      sky.roll.value = roll;
      sky.zone.value = z;
      fall.uniforms.time.value = t;
      scene.fog.color
        .copy(palette[0])
        .lerp(palette[1], Math.min(1, z))
        .lerp(palette[2], Math.max(0, z - 1));
      pool.draw(renderer, scene, camera, sky, pos, t, z);
    },
    dispose() {
      pool.dispose();
    },
  };
}
