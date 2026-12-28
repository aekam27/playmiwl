import { T, rng, compact, lean, software } from './mesh.mjs';
import { texture } from './surface.mjs';
import { reflectCity } from './reflections.mjs';

// One sheet of office interiors shared by the entire district. Window
// frames, partitions, desks and blinds stay legible on the close fly-bys.
let sheet;
export function interiors() {
  if (sheet) return sheet;
  const rand = rng(34271);
  const size = compact ? 768 : 1536;
  sheet = texture(size, size, (c) => {
    c.scale(size / 1536, size / 1536);
    for (let j = 0; j < 16; j++) {
      let left = 0,
        bright,
        hue,
        shade;
      for (let i = 0; i < 24; i++) {
        if (left-- <= 0) {
          left = 1 + Math.floor(4 * rand());
          bright = rand() < 0.49;
          hue = rand();
          shade = rand();
        }
        c.save();
        c.translate(i * 64, j * 96);
        const warm = hue < 0.55;
        const lit = bright && rand() > 0.13;
        const tone = lit ? (warm ? '#ffda98' : '#a8e7ff') : '#47628b';
        c.fillStyle = '#101831';
        c.fillRect(0, 0, 64, 96);
        const tint = c.createLinearGradient(0, 6, 0, 85);
        tint.addColorStop(0, lit ? (warm ? '#ffe3b5' : '#d8faff') : '#46638a');
        tint.addColorStop(0.3, lit ? (warm ? '#d78b56' : '#579eb9') : '#1c3559');
        tint.addColorStop(0.93, lit ? (warm ? '#62403f' : '#224673') : '#152440');
        c.fillStyle = tint;
        c.fillRect(0, 5, 64, 74);
        c.fillStyle = 'rgba(11,22,49,' + (lit ? 0.03 + rand() * 0.22 : 0.35 + rand() * 0.49) + ')';
        c.fillRect(0, 0, 64, 80);
        if (lit) {
          c.fillStyle = warm ? '#fffae4' : '#e2ffff';
          c.fillRect(5 + rand() * 7, 9 + rand() * 4, 31 + rand() * 16, 2.4);
          c.globalAlpha = 0.68;
          c.fillRect(12, 18, 28, 1.3);
          c.globalAlpha = 1;
        }
        c.fillStyle = '#131d32a6';
        if (rand() < 0.65) c.fillRect(9 + rand() * 42, 16, rand() * 7 + 1, 61);
        if (rand() < 0.73) {
          const x = rand() * 27;
          c.fillRect(x, 59, 42, 18);
          c.fillRect(x + 14, 43, 17, 11);
          c.fillRect(x + 21, 53, 2, 6);
          c.fillStyle = '#0a142994';
          c.fillRect(x - 2, 49, 12, 24);
          if (lit && rand() < 0.28) {
            c.fillStyle = '#bfeaff';
            c.fillRect(x + 14, 43, 16, 8);
          }
        }
        if ((i * 13 + j * 3) % 7 === 0) {
          // A few tall plants break up the rows of identical monitors.
          c.save();
          c.translate((i + j) % 2 ? 14 : 50, 61);
          c.fillStyle = '#0b2531c9';
          c.fillRect(-6, 0, 12, 15);
          c.fillRect(-1, -19, 2, 21);
          for (let leaf = -2; leaf <= 2; leaf++) {
            c.beginPath();
            c.ellipse(leaf * 4.4, -20 + Math.abs(leaf) * 5, 3.1, 11, leaf * 0.54, 0, Math.PI * 2);
            c.fill();
          }
          c.restore();
        }
        if (rand() < 0.38) {
          const h = rand() * 68;
          c.fillStyle = lit ? '#e4c59983' : '#101d3599';
          c.fillRect(0, 5, 64, h);
          c.fillStyle = '#10192b57';
          for (let n = 5; n < 5 + h; n += 3) c.fillRect(0, n, 64, 1);
        }
        c.fillStyle = tone;
        c.globalAlpha = shade * 0.21;
        c.fillRect(0, 2, 64, 75);
        c.globalAlpha = 1;
        c.fillStyle = '#070e1d';
        c.fillRect(0, 0, 2.8, 96);
        c.fillRect(0, 77, 64, 3);
        c.fillRect(0, 91, 64, 5);
        c.fillStyle = '#8bb4d183';
        c.fillRect(3, 5, 0.9, 73);
        c.fillRect(0, 80, 64, 1.35);
        c.fillStyle = '#040c18b8';
        c.fillRect(31, 5, 1.3, 72);
        c.restore();
      }
    }
  });
  sheet.wrapS = sheet.wrapT = T.RepeatWrapping;
  return sheet;
}

export const skies = [
  [0x162249, 0x89597e, 0xffb48a, 0x777a9e],
  [0x070e2f, 0x323f86, 0xd6779b, 0x3c5280],
  [0x285693, 0xff9063, 0xffe1a6, 0xb98786],
];
const tint = (hex) => new T.Color(hex);

export function citySky(g, scene, index, air) {
  const [top, mid, low, haze] = skies[index];
  scene.background = tint(haze);
  scene.fog = new T.FogExp2(haze, air ? 0.0083 : 0.0124);
  const uniforms = {
    haze: { value: tint(haze) },
    high: { value: tint(top) },
    middle: { value: tint(mid) },
    low: { value: tint(low) },
    moon: { value: index === 1 ? 1 : 0 },
    orb: { value: new T.Vector3(-0.055, index === 1 ? 0.26 : 0.16, -1).normalize() },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 viewDir;
      void main(){
        viewDir=position;
        vec4 pos=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=pos.xyww;
      }`,
    fragmentShader: `
      varying vec3 viewDir;
      uniform vec3 high,middle,low,haze,orb;
      uniform float moon;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
        a+=dot(a,a.yzx+19.19);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
          mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      void main(){
        vec3 ray=normalize(viewDir);
        float h=ray.y;
        vec2 uv=vec2(atan(ray.x,-ray.z),h);
        vec3 sky=mix(low,middle,smoothstep(-.065,.24,h));
        sky=mix(sky,high,smoothstep(.13,.62,h));
        float a=length(ray-orb);
        vec2 q=uv*vec2(4.,27.);
        float wisps=noise(q)*.56+noise(q*2.8)*.25+noise(q*6.5)*.13+noise(q*17.)*.06;
        sky=mix(sky,low,.29*smoothstep(.51,.77,wisps)*smoothstep(.0,.08,h));
        sky+=mix(vec3(1.,.37,.10),vec3(.26,.37,.65),moon)*exp(-a*7.)*.83;
        sky+=vec3(1.,.97,.78)*(1.-smoothstep(.039,.041,a));
        sky+=vec3(.91,.89,1.)*step(.998,hash(floor(uv*330.)))*moon*smoothstep(.21,.57,h);
        // Three city layers on the horizon continue past the far plane.
        // Angular coordinates keep the skyline fixed when the camera turns.
        for(int i=0;i<3;i++){
          float f=float(i);
          float u=uv.x*(64.-12.*f)+f*16.;
          float k=floor(u);
          float v=hash(vec2(k,7.+f));
          float edge=abs(fract(u)-.5);
          float cap=(.026+.084*v*v)*(1.-f*.26);
          cap+=.013*step(edge,.3)*step(.72,v)+.025*step(edge,.027)*step(.86,v);
          cap-=.04*step(.414,edge);
          float mask=1.-smoothstep(cap-.001,cap+.001,h);
          vec3 city=mix(haze,low,.43-.158*f);
          float lights=step(.82,hash(vec2(floor(u*7.),floor(h*538.))))*.13;
          city+=mix(low,vec3(.54,.29,.17),moon)*lights;
          city+=vec3(.36,.13,.04)*step(.85,v)*moon*(1.-smoothstep(.001,.003,abs(h-cap)+edge*.032));
          sky=mix(sky,city,mask);
        }
        sky=mix(haze,sky,smoothstep(-.027,.039,h));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  });
  if (software)
    mat.fragmentShader = `
    varying vec3 viewDir;
    uniform vec3 high,middle,low,haze,orb;
    void main(){
      vec3 dir=normalize(viewDir);
      vec3 sky=mix(low,middle,smoothstep(0.,.26,dir.y));
      sky=mix(sky,high,smoothstep(.16,.59,dir.y));
      sky+=vec3(.96,.9,.68)*smoothstep(.9989,.9993,dot(dir,orb));
      gl_FragColor=vec4(mix(haze,sky,smoothstep(-.03,.085,dir.y)),1.);
      #include <colorspace_fragment>
    }`;
  const dome = new T.Mesh(new T.SphereGeometry(1, 32, 15), mat);
  dome.frustumCulled = false;
  // The sky sits at the far plane. Let opaque buildings fill the depth buffer first.
  dome.renderOrder = 999;
  g.add(dome);
  // Sunrise warms the last leg of the flight as Miwl reaches the Exchange.
  const dawn = skies[2].map(tint),
    dusk = skies[index].map(tint);
  return (distance, cycle) => {
    if (cycle) {
      uniforms.high.value.copy(cycle.colors[0]);
      uniforms.middle.value.copy(cycle.colors[1]);
      uniforms.low.value.copy(cycle.colors[2]);
      uniforms.haze.value.copy(cycle.colors[3]);
      uniforms.moon.value = cycle.moon;
      uniforms.orb.value.copy(cycle.orb);
      return;
    }
    if (!air) return;
    const k = T.MathUtils.smoothstep(distance, 495, 796);
    uniforms.high.value.lerpColors(dusk[0], dawn[0], k);
    uniforms.middle.value.lerpColors(dusk[1], dawn[1], k);
    uniforms.low.value.lerpColors(dusk[2], dawn[2], k);
    uniforms.haze.value.lerpColors(dusk[3], dawn[3], k);
    scene.fog.color.copy(uniforms.haze.value);
  };
}

// Reflect a second facade and the sunset in the curtain wall. Doing it in
// the material keeps the city to one render, even on the phone.
export function wallMaterial(index) {
  const m = new T.MeshBasicMaterial({ map: interiors(), vertexColors: true, side: T.DoubleSide });
  const glow = tint(skies[index][2]);
  m.userData.horizon = glow;
  const sun = (m.userData.sun = new T.Vector3());
  const phase = (m.userData.phase = { value: -1 });
  m.onBeforeCompile = (s) => {
    if (software) {
      // Keep the emissive window sheet and the day/night tint.
      s.uniforms.nightShift = phase;
      s.fragmentShader =
        'uniform float nightShift;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb*=mix(1.14,.42+1.23*max(diffuseColor.r,diffuseColor.g),max(0.,nightShift));',
        );
      return;
    }
    reflectCity(s, lean);
    s.uniforms.sunset = { value: glow };
    s.uniforms.sunDirection = { value: sun };
    s.uniforms.nightShift = phase;
    const io = 'varying vec3 blockPos; varying vec3 panelNormal;\n';
    s.vertexShader =
      io +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      blockPos=position;
      panelNormal=normal;
    `,
      );
    s.fragmentShader =
      io +
      'uniform vec3 sunset, sunDirection; uniform float nightShift;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      // Keep the mullions still while the room behind the glass slides
      // in perspective. Reuse the existing lookup, fading to flat at distance.
      vec3 sight=blockPos-cameraPosition;
      vec3 incident=normalize(sight);
      vec2 uvGlass=vMapUv;
      if(nightShift>=0.){
        vec2 grid=vec2(24.,16.);
        vec2 pane=fract(uvGlass*grid);
        float side=min(min(pane.x-.06,.99-pane.x),abs(pane.x-.495)-.026);
        float inset=smoothstep(0.,.085,min(side,min(pane.y-.205,.94-pane.y)));
        vec2 shift=vec2(dot(incident,vec3(panelNormal.z,0.,-panelNormal.x)),incident.y);
        shift*=vec2(.12,.105)/max(.55,abs(dot(incident,panelNormal)));
        vec2 room=clamp(pane+shift,vec2(.07,.225),vec2(.983,.93));
        room.x=pane.x<.495?min(room.x,.474):max(room.x,.52);
        uvGlass+=(room-pane)*inset*(1.-smoothstep(20.,70.,length(sight)))/grid;
      }
      diffuseColor*=texture2D(map,uvGlass);
    `,
        )
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 mirror=reflect(incident,panelNormal);
      float grazing=1.-abs(dot(incident,panelNormal));
      if (nightShift>=0.) {
        // Recess the interior behind metal reveals. Keep the edge highlights
        // on the fixed pane grid, independent of the room's parallax.
        vec2 pane=fract(vMapUv*vec2(24.,16.));
        float side=min(min(pane.x-.046,.996-pane.x),abs(pane.x-.495)-.014);
        float reveal=min(side,min(pane.y-.192,.948-pane.y));
        float nearDetail=1.-smoothstep(32.,86.,length(sight));
        float glass=mix(.83,smoothstep(-.009,.012,reveal),nearDetail);
        float bevel=(1.-smoothstep(.0,.013,abs(reveal+.007)))*nearDetail;
        float shadow=1.-smoothstep(.0,.105,min(side,.948-pane.y));
        float height=smoothstep(0.,55.,blockPos.y);
        float lamp=smoothstep(.082,.38,max(diffuseColor.r,diffuseColor.g));
        vec3 inside=diffuseColor.rgb*mix(.80,1.09,height);
        inside*=mix(vec3(1.),vec3(.14,.26,.51),nightShift*(1.-lamp));
        inside+=mix(vec3(.07,.16,.27),vec3(.65,.275,.064),smoothstep(.38,1.,diffuseColor.r/(diffuseColor.g+.01)))
          *lamp*nightShift*glass;
        inside*=1.-.53*shadow*nearDetail;
        vec3 skyline=districtLight(blockPos,mirror,1.07);
        float fresnel=.27+.62*pow(grazing,3.);
        float reflectance=fresnel*(.12+.88*glass)*(1.-.76*nightShift*lamp);
        vec3 coating=mix(vec3(.61,.82,.92),vec3(.98,1.,1.),grazing);
        float sunSide=max(0.,dot(panelNormal,sunDirection));
        float band=smoothstep(.04,.80,sunSide)*glass*(1.-nightShift);
        vec3 rim=(.1+.46*sunSide)*sunset*bevel;
        diffuseColor.rgb=inside*(1.-.61*reflectance)+skyline*coating*reflectance+rim;
        diffuseColor.rgb+=sunset*band*(.014+.058*height);
      }else{
      vec2 opposite=vec2((mirror.x+mirror.z)*1.38+dot(blockPos.xz,vec2(.019,.024)),mirror.y*1.25+blockPos.y*.016);
      vec3 reflected=texture2D(map,opposite).rgb;
      float skyline=.15+.21*sin(floor(opposite.x*4.7)*8.17);
      float sky=smoothstep(skyline-.015,skyline+.015,mirror.y);
      vec3 horizon=mix(sunset,vec3(.064,.189,.422),smoothstep(.04,.54,mirror.y));
      vec3 sheen=mix(reflected*.56+vec3(.014,.027,.067),horizon*.53,sky);
      float frame=smoothstep(.006,.042,diffuseColor.b+diffuseColor.r);
      float lit=smoothstep(.15,.48,max(diffuseColor.r,diffuseColor.b));
      diffuseColor.rgb+=sheen*(.27+.63*grazing*grazing)*(.28+.72*frame)*(1.-.48*lit);
      diffuseColor.rgb+=vec3(.015,.022,.034)*grazing;
      }
    `,
        );
  };
  return m;
}
