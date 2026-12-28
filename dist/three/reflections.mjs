import { Color, Vector3, Vector4 } from '../vendor/three.module.min.js';

// Shared by the road, glass, water and the vehicle finishes. The other
// worlds use some of the same materials, so scope the lighting to this scene.
const uniforms = {
  cityNight: { value: -1 },
  cityLow: { value: new Color() },
  cityMid: { value: new Color() },
  cityHigh: { value: new Color() },
  citySun: { value: new Vector3() },
  cityKey: { value: new Color() },
  cityAtlas: { value: null },
  cityRoofs: { value: new Float32Array(12) },
  cityGrid: { value: new Vector4() },
  cityHalf: { value: new Vector3() },
};

export function reflections(scene, volumes, atlas) {
  const roofs = new Float32Array(12);
  const at = (x, y) => volumes.find((b) => b.site.col === x && b.site.row === y);
  const start = at(0, 0);
  const grid = new Vector4(start.x, start.z, at(1, 0).x - start.x, at(0, 1).z - start.z);
  for (const b of volumes) roofs[b.site.row * 4 + b.site.col] = b.h;
  let solar;
  scene.onBeforeRender = () => {
    if (!solar) return;
    uniforms.cityNight.value = solar.moon;
    uniforms.cityKey.value.copy(solar.colors[4]);
    uniforms.citySun.value.copy(solar.orb);
    uniforms.cityHigh.value.copy(solar.colors[0]);
    uniforms.cityMid.value.copy(solar.colors[1]);
    uniforms.cityLow.value.copy(solar.colors[2]);
    uniforms.cityAtlas.value = atlas;
    uniforms.cityGrid.value = grid;
    uniforms.cityRoofs.value = roofs;
    uniforms.cityHalf.value.set(start.w / 2, start.d / 2, start.h - start.site.level);
  };
  scene.onAfterRender = () => {
    uniforms.cityNight.value = -1;
    uniforms.cityAtlas.value = null;
  };
  return (cycle) => {
    solar = cycle;
  };
}

export function reflectCity(shader, simple = false) {
  Object.assign(shader.uniforms, uniforms);
  shader.fragmentShader = (simple ? horizon : environment) + shader.fragmentShader;
}

// Software and older integrated adapters use a sky gradient instead
// of tracing the twelve office facades at every reflective pixel.
const horizon = `
  uniform float cityNight;
  uniform vec3 cityLow,cityMid,cityHigh,citySun,cityKey;
  uniform vec4 cityGrid;
  vec3 districtLight(vec3 world, vec3 ray, float blur) {
    vec3 sky=mix(cityLow,cityMid,smoothstep(.02,.48,ray.y));
    return mix(cityMid*.19,sky,smoothstep(-.11,.21,ray.y));
  }
`;

// Intersect the next facade along each axis in the office grid. The work
// stays constant as the camera moves. Use the actual tower heights and
// sample a softened mip of the same window sheet as the visible offices.
const environment = `
  uniform float cityNight;
  uniform vec3 cityLow,cityMid,cityHigh,citySun,cityKey,cityHalf;
  uniform vec4 cityGrid,cityRoofs[3];
  uniform sampler2D cityAtlas;
  vec3 districtLight(vec3 world, vec3 ray, float blur) {
    vec3 sky=mix(cityLow,cityMid,smoothstep(.01,.33,ray.y));
    sky=mix(sky,cityHigh,smoothstep(.29,.85,ray.y));
    float halo=max(0.,dot(ray,citySun));
    sky+=cityKey*(.86*pow(halo,16.)+3.8*pow(halo,200.))*(1.-.8*cityNight);
    vec3 ground=mix(vec3(.046,.052,.071),vec3(.009,.016,.034),cityNight);
    vec3 light=mix(ground,sky,smoothstep(-.12,.12,ray.y));

    vec2 p=vec2(world.x,-world.z)-cityGrid.xy;
    vec2 r=vec2(ray.x,-ray.z);
    vec2 dir=mix(vec2(-1.),vec2(1.),step(vec2(0.),r));
    vec2 size=cityGrid.zw;
    vec2 gap=mod(-dir*p-cityHalf.xy-.38,size)+.38;
    vec2 t=gap/max(abs(r),vec2(.0001));
    vec2 across=p.yx+t*r.yx;
    vec2 inset=abs(mod(across+.5*size.yx,size.yx)-.5*size.yx);
    vec2 hit=mix(t,vec2(200.),step(cityHalf.yx,inset));
    float d=min(hit.x,hit.y);
    vec2 point=p+r*d;
    vec2 cell=floor(point/size+.5);
    if(d<125. && all(greaterThanEqual(cell,vec2(0.))) && all(lessThan(cell,vec2(4.,3.)))) {
      vec2 local=point-cell*size;
      float y=world.y+d*ray.y;
      float roof=cityRoofs[int(cell.y)][int(cell.x)]-cityHalf.z*step(-6.,local.y);
      float softness=.17+blur*.009*d;
      float wall=smoothstep(-softness,softness,min(roof-y,y))*(1.-smoothstep(72.,125.,d));
      float u=hit.x<hit.y ? local.y : local.x;
      vec2 uv=vec2(u/47.04,y/56.16)+cell*vec2(.34,.29);
      vec3 panes=textureLod(cityAtlas,uv,clamp(blur+log2(1.+d*.042),1.,6.)).rgb;
      vec3 tower=mix(vec3(.045,.108,.169),vec3(.004,.012,.037),cityNight);
      tower+=panes*mix(vec3(.48,.72,.84),vec3(1.56,1.08,.86),cityNight);
      tower+=cityLow*.12*smoothstep(.0,.85,y/roof);
      light=mix(light,tower,wall);
    }
    return light;
  }
`;
