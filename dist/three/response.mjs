import { T, glow, shadow, clamp } from './mesh.mjs';
import { parkedVehicle } from './traffic.mjs';

// Use the street patrol's chassis. Small emissive lenses and additive
// pools on the asphalt avoid adding lights to every city material.
function lightBar(car, side) {
  const white = new T.Color(0xffffff);
  const color = side < 0 ? 0xff1b35 : 0x1175ff;
  const lens = new T.MeshBasicMaterial({ color });
  const roof = new T.Mesh(new T.BoxGeometry(0.515, 0.145, 0.26), lens);
  roof.position.set(side * 0.32, 1.593, 0.28);
  const grille = new T.Mesh(new T.BoxGeometry(0.23, 0.082, 0.046), lens);
  grille.position.set(side * 0.207, 0.69, -2.17);
  car.add(roof, grille);
  const flare = glow(car, side * 0.36, 1.625, 0.117, color, 2.48);
  const nose = glow(car, side * 0.21, 0.69, -2.24, color, 1.29);
  const back = glow(car, side * 0.36, 1.625, 0.448, color, 1.95);
  glow(car, side * 0.62, 0.824, -2.232, 0xfff5cf, 0.7, 0.62);
  const wash = shadow(car, 4.3, 5.6);
  wash.position.set(side * 0.87, 0.05, -1.6);
  wash.material.color.setHex(color);
  wash.material.blending = T.AdditiveBlending;
  return (phase) => {
    const power = 0.5 + side * phase * 0.5;
    lens.color.setHex(color).lerp(white, 0.48 * power);
    flare.scale.setScalar(0.46 + 2.38 * power);
    nose.scale.setScalar(0.29 + 1.22 * power);
    back.scale.setScalar(0.4 + 2 * power);
    wash.material.opacity = 0.08 + 0.43 * power;
  };
}

export function response(scene) {
  const car = parkedVehicle('patrol');
  const lights = [lightBar(car, -1), lightBar(car, 1)];
  scene.add(car);
  car.visible = false;
  const camera = new T.PerspectiveCamera(18, 4, 2.35, 118);
  const mirror = document.getElementById('rearMirror');
  return {
    update(city) {
      const c = city.patrol.chase;
      car.visible = !!c;
      if (!c) return;
      const u = c.unit;
      car.position.set(u.x, 0, -u.z);
      car.rotation.y = -u.yaw;
      const phase = city.settings.reduced ? 0 : Math.tanh(Math.sin(city.time * 10.5) * 2.2);
      for (const light of lights) light(phase);
    },
    // Render a cropped live view from Miwl's vehicle. Track the cruiser
    // through turns, but allow real vehicles and buildings to obscure it.
    drawMirror(city, renderer, canvas) {
      const c = city.patrol.chase;
      if (!c || !mirror) return;
      const box = mirror.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const bounds = canvas.getBoundingClientRect();
      const sx = canvas.width / bounds.width,
        sy = canvas.height / bounds.height;
      const x = Math.floor((box.left - bounds.left) * sx),
        y = Math.floor((bounds.bottom - box.bottom) * sy);
      const w = Math.ceil(box.width * sx) + 1,
        h = Math.ceil(box.height * sy) + 1;
      camera.aspect = w / h;
      camera.fov = clamp((2 * Math.atan(1.63 / Math.max(1, c.gap - 2)) * 180) / Math.PI, 6.2, 58);
      camera.position.set(city.p.x, 1.75, -city.p.z);
      camera.lookAt(c.unit.x, 0.94, -c.unit.z);
      camera.updateProjectionMatrix();
      const shadows = renderer.shadowMap.autoUpdate;
      const matrices = scene.matrixWorldAutoUpdate;
      try {
        renderer.shadowMap.autoUpdate = false;
        scene.matrixWorldAutoUpdate = false;
        renderer.setViewport(x, y, w, h);
        renderer.setScissor(x, y, w, h);
        renderer.setScissorTest(true);
        renderer.render(scene, camera);
      } finally {
        scene.matrixWorldAutoUpdate = matrices;
        renderer.shadowMap.autoUpdate = shadows;
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, canvas.width, canvas.height);
      }
    },
  };
}
