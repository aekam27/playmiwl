import { T, pi, lean, software, meshCopies } from './mesh.mjs';
import { texture } from './surface.mjs';
import { reflectCity } from './reflections.mjs';
import { coast } from '../roam.mjs';

// The moving shadow camera covers about 20 metres. Project the distant
// skyline onto the road separately, using one small map for the island.
// There is no second city render and nothing gets added to the collision map.
export function roadLight(material, atlas) {
  const { mask } = atlas;
  const sky = new T.Color(),
    light = new T.Color(),
    sun = new T.Vector3();
  const night = { value: 0 };
  material.onBeforeCompile = (shader) => {
    reflectCity(shader, lean);
    Object.assign(shader.uniforms, {
      cityShade: { value: mask },
      roadSky: { value: sky },
      roadSun: { value: sun },
      sunTint: { value: light },
      night,
    });
    const vertex = 'varying vec2 islandUV; varying vec3 eye;\n';
    shader.vertexShader =
      vertex +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      islandUV=uv;
      eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    `,
      );
    shader.fragmentShader =
      vertex +
      `
      uniform sampler2D cityShade;
      uniform vec3 roadSky,roadSun,sunTint;
      uniform float night;
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        software
          ? `
      float shade=texture2D(cityShade,islandUV).r;
      outgoingLight*=mix(vec3(1.),vec3(.48,.61,.78),shade*(1.-night*.7));
      #include <opaque_fragment>
        `
          : `
      float shade=texture2D(cityShade,islandUV).r;
      vec3 v=normalize(eye);
      float facing=clamp(v.y,0.,1.);
      float edge=1.-facing;
      vec3 reflection=vec3(-v.x,v.y,-v.z);
      float spec=pow(max(0.,dot(roadSun,reflection)),26.);
      // Preserve the paint and the tile joints. Let the worn bitumen catch
      // the sky at low viewing angles and turn cool in the shade.
      float tar=1.-smoothstep(.076,.21,diffuseColor.g);
      float sheen=tar*(.63+min(.85,diffuseColor.b*6.));
      outgoingLight *= mix(vec3(1.03,1.02,1.),vec3(.46,.58,.76),shade*(1.-night*.8));
      // The rough road scatters the reflected window bands. Grain in the
      // asphalt breaks up long highlights and leaves painted lines clean.
      vec3 surface=cameraPosition-eye;
      vec3 reflected=districtLight(surface,reflection,3.08);
      float wear=smoothstep(.022,.089,diffuseColor.g);
      float fresnel=edge*edge*edge;
      vec2 lane=abs(mod(surface.xz+vec2(.0,.5*cityGrid.w),cityGrid.zw)-.5*cityGrid.zw);
      float road=1.-smoothstep(7.18,7.92,min(lane.x,lane.y));
      float polish=mix(.029,.147,wear)*(.25+fresnel)*(.72+.62*night)*tar*mix(.09,1.,road);
      outgoingLight+=reflected*sheen*polish*(1.-.68*shade*(1.-night));
      outgoingLight+=sheen*(roadSky*.019*fresnel + sunTint*spec*.26*(1.-shade))*(1.-.7*night);
      #include <opaque_fragment>
    `,
      );
  };
  return (solar) => {
    const { dx, dy, dz, moon, colors } = solar;
    light.copy(colors[4]);
    sky.copy(colors[1]);
    night.value = moon;
    sun.copy(solar.orb);
    atlas.shade(dx / dy, dz / dy);
  };
}

// One feathered projection per floor. The glazed wall casts bands of light
// across the carpet that change sides with the sun.
let panes;
export function windowLight(g, min, max) {
  panes ??= texture(256, 128, (ctx, w, h) => {
    const falloff = ctx.createLinearGradient(0, 0, w, 0);
    falloff.addColorStop(0, '#ffffff00');
    falloff.addColorStop(0.09, '#ffffffdf');
    falloff.addColorStop(0.65, '#ffffff82');
    falloff.addColorStop(0.84, '#ffffff59');
    falloff.addColorStop(1, '#ffffff00');
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-in';
    const grid = ctx.createLinearGradient(0, 0, 0, h);
    for (const [y, color] of [
      [0, '#ffffff00'],
      [0.04, '#ffffff12'],
      [0.078, '#ffffffee'],
      [0.91, '#ffffffdf'],
      [0.96, '#ffffff20'],
      [1, '#ffffff00'],
    ])
      grid.addColorStop(y, color);
    ctx.fillStyle = grid;
    ctx.fillRect(0, 0, w, h);
  });
  panes.wrapT = T.RepeatWrapping;
  const mat = new T.MeshBasicMaterial({
    map: panes,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const length = max - min;
  const geo = new T.PlaneGeometry(1, length);
  const uv = geo.attributes.uv;
  const spacing = length / Math.round(length / 2.32);
  let projected = -1;
  const beam = new T.Mesh(geo, mat);
  beam.rotation.x = -pi / 2;
  beam.position.set(0, 0.016, -(min + max) * 0.5);
  g.add(beam);
  return (solar) => {
    const { dx, dy, moon } = solar;
    const w = Math.min(19.7, 3 + Math.abs(dx / dy) * 10.5);
    beam.scale.x = dx < 0 ? w : -w;
    beam.position.x = (dx < 0 ? -1 : 1) * (9.96 - w / 2);
    const skew = (-solar.dz * w) / (spacing * Math.max(2, Math.abs(dx)));
    if (Math.abs(projected - skew) > 0.002) {
      projected = skew;
      for (let i = 0; i < uv.count; i++) {
        const z = geo.attributes.position.getY(i) + length / 2;
        uv.setY(i, z / spacing + skew * uv.getX(i));
      }
      uv.needsUpdate = true;
    }
    mat.color.copy(solar.colors[4]);
    mat.opacity =
      (1 - moon) * Math.min(1, Math.abs(dx) / 2) * (0.14 + 0.13 * Math.min(1.7, Math.abs(dx / dy)));
    beam.visible = mat.opacity > 0.004;
  };
}

// Project pairs of soft headlamps onto the street. All the cars, buses
// and the bike use one instanced draw, including their brake-light spill.
export function runningLights(g, city) {
  const projection = texture(192, 384, (c, w, h) => {
    for (const s of [-1, 1]) {
      c.save();
      c.translate(w * 0.5 + s * 19, h * 0.65);
      c.rotate(s * 0.088);
      c.scale(1, 2.28);
      const beam = c.createRadialGradient(0, -18, 1, 0, -18, 84);
      beam.addColorStop(0, '#fff4ca97');
      beam.addColorStop(0.45, '#d6eaff44');
      beam.addColorStop(1, '#99c9ff00');
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(-6, 2);
      c.lineTo(6, 2);
      c.lineTo(89, -112);
      c.lineTo(-89, -112);
      c.fill();
      c.restore();
    }
    c.globalCompositeOperation = 'destination-in';
    const gradient = c.createLinearGradient(0, 0, w, 0);
    gradient.addColorStop(0, '#ffffff00');
    gradient.addColorStop(0.33, 'white');
    gradient.addColorStop(0.67, 'white');
    gradient.addColorStop(1, '#ffffff00');
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    for (const s of [-1, 1]) {
      c.save();
      c.translate(w * 0.5 + s * 18, h * 0.955);
      c.scale(1, 0.58);
      const tail = c.createRadialGradient(0, 0, 0, 0, 0, 32);
      tail.addColorStop(0, '#ff301cc0');
      tail.addColorStop(1, '#ff260000');
      c.fillStyle = tail;
      c.fillRect(-32, -32, 64, 64);
      c.restore();
    }
  });
  projection.userData.shared = false;
  const mat = new T.MeshBasicMaterial({
    map: projection,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const geometry = new T.PlaneGeometry(6, 1).rotateX(-pi / 2);
  const planes = software ? new T.Group() : new T.InstancedMesh(geometry, mat, city.traffic.length + 2);
  const beams = software && meshCopies(planes, geometry, mat);
  const dim = software && mat.clone();
  if (beams) dim.color.setScalar(0.53);
  else {
    planes.frustumCulled = false;
    planes.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // Keep the same colour attribute when driving from daylight into dusk.
    planes.setColorAt(0, new T.Color(1, 1, 1));
  }
  const matrix = new T.Matrix4(),
    size = new T.Vector3(),
    color = new T.Color();
  g.add(planes);
  function place(v, player = false) {
    const length = (v.d + 1.04) / 0.305,
      offset = v.d / 2 + 0.14 + 0.15 * length;
    const x = v.x + Math.sin(v.yaw) * offset,
      z = v.z + Math.cos(v.yaw) * offset;
    if (x < coast.left + 2 || x > coast.right - 2 || z < coast.bottom + 2 || z > coast.top - 2) return;
    const width = v.type === 'bike' ? 0.61 : 1;
    matrix.makeRotationY(-v.yaw).scale(size.set(width, 1, length));
    matrix.setPosition(x, 0.012, -z);
    if (beams) {
      beams.add(matrix).material = player ? mat : dim;
      return;
    }
    planes.setMatrixAt(planes.count, matrix);
    color.setScalar(player ? 1 : 0.53);
    planes.setColorAt(planes.count++, color);
  }
  return (dark, pressure = 0) => {
    planes.count = 0;
    planes.visible = dark > 0.01 && !city.office && !city.atHome && city.p.y < 52;
    if (!planes.visible) return;
    mat.opacity = dark * 0.68;
    if (beams) dim.opacity = mat.opacity;
    if (city.ride) place(city.ride, true);
    if (city.patrol.chase) place(city.patrol.chase.unit);
    const radius = 62 - 8 * pressure;
    for (const v of city.traffic) {
      const x = v.x - city.p.x,
        z = v.z - city.p.z;
      if (x * x + z * z < radius * radius) place(v);
    }
    if (beams) return beams.flush();
    planes.instanceMatrix.needsUpdate = true;
    if (planes.instanceColor) planes.instanceColor.needsUpdate = true;
  };
}
