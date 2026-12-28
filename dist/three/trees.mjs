import { T, tau, rng, lean, software } from './mesh.mjs';

import { texture } from './surface.mjs';

// A single small mipmapped sheet gives the crowns clumps of individual
// leaves, without alpha sorting a separate quad for every leaf.
function leaves() {
  const rnd = rng(813);
  const map = texture(256, 256, (c) => {
    c.fillStyle = '#99afa5';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1150; i++) {
      const x = rnd() * 256,
        y = rnd() * 256,
        s = 2 + rnd() * 6;
      const a = rnd() * tau;
      c.fillStyle = ['#657f83', '#a7b4a7', '#f4edb6', '#d9e2c6', '#96b9a7', '#f9f7c7'][i % 6];
      c.beginPath();
      c.ellipse(x, y, s, s * 0.51, a, 0, tau);
      c.fill();
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 1;
  map.userData.shared = false;
  return map;
}

// Model one crown, shared by every avenue. The broad lobes catch the light
// under the canopy and the small sprays break up its silhouette at eye level.
function crown() {
  const rnd = rng(238);
  const bud = new T.IcosahedronGeometry(1, 0);
  const verts = [],
    shades = [],
    normals = [];
  const point = new T.Vector3();
  const emit = (x, y, z, nx, ny, nz, value) => {
    verts.push(x, y, z);
    normals.push(nx, ny, nz);
    const sun = Math.max(0, Math.min(1, (y + 2) / 4));
    shades.push(value * (0.46 + 0.66 * sun), value * (0.66 + 0.52 * sun), value * (0.82 - 0.23 * sun));
  };
  for (let j = 0; j < 15; j++) {
    const a = 2.4 * j,
      top = j / 14;
    const r = 1.48 * Math.sqrt(1 - top) * (0.84 + 0.2 * rnd());
    const x = r * Math.cos(a),
      y = top * 2.68 - 1.37,
      z = r * Math.sin(a);
    const size = 1.1 + 0.29 * rnd();
    const color = 0.72 + top * 0.35 + rnd() * 0.14;
    const p = bud.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = point.fromBufferAttribute(p, i);
      const light = color * (0.84 + 0.23 * rnd() + 0.15 * v.y);
      emit(x + v.x * size, y + v.y * size * 0.91, z + v.z * size, v.x, v.y, v.z, light);
    }
    // Two folded leaves per spray. All vertices stay in the shared buffer.
    for (let k = 0; k < (software ? 4 : lean ? 13 : 27); k++) {
      const a = rnd() * tau,
        h = rnd() * 1.82 - 0.82;
      const f = Math.sqrt(1 - h * h),
        nx = Math.cos(a) * f,
        nz = Math.sin(a) * f;
      const px = x + nx * size * 0.94,
        py = y + h * size * 0.89,
        pz = z + nz * size * 0.94;
      const scale = 0.12 + rnd() * 0.18,
        tone = color * (0.89 + rnd() * 1.26);
      const leaf = (s, t, light) =>
        emit(
          px + scale * (nx * t + s * nz),
          py + scale * (t * 0.7 + s * 0.34),
          pz + scale * (nz * t - s * nx),
          nx,
          h + 0.17,
          nz,
          light * tone,
        );
      leaf(0.74, 0, 0.74);
      leaf(-0.74, 0, 0.88);
      leaf(0.07, 1.42, 1.17);
    }
  }
  bud.dispose();
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  const uv = new Float32Array((verts.length * 2) / 3);
  for (let i = 0, j = 0; i < verts.length; i += 3) {
    uv[j++] = (verts[i] * 0.94 + verts[i + 2] * 0.61) * 0.32;
    uv[j++] = (verts[i + 1] * 1.07 - verts[i + 2] * 0.74) * 0.32;
  }
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  geo.boundingSphere.radius += 0.15;
  return geo;
}

export function boulevardTrees() {
  const geo = crown();
  const material = new T.MeshLambertMaterial({ vertexColors: true, map: leaves() });
  const wind = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = wind;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 foliage=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb *= vec3(.34,.38,.49)+foliage*1.45;
    `,
    );
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 center=instanceMatrix[3].xyz;
      #else
        vec3 center=modelMatrix[3].xyz;
      #endif
      float phase=center.x*.23+center.z*.31;
      float bend=smoothstep(-2.38,2.4,position.y);
      float breeze=sin(windTime*1.62+phase)+.36*sin(windTime*3.3+phase*.64+position.z);
      transformed.xz+=vec2(.087,.042)*bend*breeze;
      transformed.y+=.022*bend*sin(4.1*windTime+phase+position.x*2.47);
    `,
      );
  };
  const node = new T.Object3D(),
    tint = new T.Color();
  return {
    update(t, reduced) {
      wind.value = reduced ? 0 : t;
    },
    avenue(parent, id, trees) {
      const mesh = software ? null : new T.InstancedMesh(geo, material, trees.length);
      const rnd = rng(783 + id);
      trees.forEach(([x, z], i) => {
        const scale = 0.87 + 0.16 * rnd();
        node.position.set(x, 4.72 + 0.18 * rnd(), -z);
        node.rotation.y = rnd() * tau;
        node.scale.set(scale, 0.86 + 0.17 * rnd(), scale);
        node.updateMatrix();
        const autumn = (id + Math.floor(x)) % 3 === 0;
        tint.set(autumn ? 0xf79a3c : i % 2 ? 0x81b953 : 0x539b5a);
        tint.multiplyScalar(0.84 + rnd() * 0.26);
        if (mesh) {
          mesh.setMatrixAt(i, node.matrix);
          mesh.setColorAt(i, tint);
        } else {
          const crown = new T.Mesh(geo, material.clone());
          crown.name = 'Avenue canopy';
          crown.material.onBeforeCompile = material.onBeforeCompile;
          crown.material.color.copy(tint);
          crown.matrixAutoUpdate = false;
          crown.matrix.copy(node.matrix);
          parent.add(crown);
        }
      });
      if (!mesh) return;
      mesh.name = 'Avenue canopy';
      mesh.receiveShadow = !lean;
      parent.add(mesh);
    },
  };
}
