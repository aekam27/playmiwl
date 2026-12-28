import { T, software, pi, group, ring, bake } from './mesh.mjs';

// Keep the city and the mirror itself off this camera layer. Both homes
// share the same small buffer. Software WebGL primes it during startup.
export const dressingRoom = 1;
const radius = 0.714;
export function mirror(g, x, bronze) {
  const frame = group(g, x, 2.38, -7.669);
  frame.rotation.set(0.415, -0.225, 0, 'YXZ');
  ring(frame, bronze, 0, 0, 0, 0.777, 0.063, 'metal', 54);
  ring(frame, 0xffefc8, 0, 0, 0.012, radius, 0.016, 'light', 54);
  bake(frame, false);
  const geo = new T.CircleGeometry(radius + 0.004, 54);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const disk = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xcae8ed }));
  disk.userData.mirror = true;
  frame.add(disk);
  return disk;
}

export function vanityView(scene, rig) {
  const camera = new T.PerspectiveCamera(),
    eye = new T.Vector3(),
    flip = new T.Quaternion();
  const frustum = new T.Frustum(),
    clip = new T.Matrix4();
  const backing = new T.Color(0xb9c9bd);
  flip.setFromAxisAngle(new T.Vector3(0, 1, 0), pi);
  camera.layers.set(dressingRoom);
  rig.traverse((node) => node.layers.enable(dressingRoom));
  for (const node of scene.children) if (node.isLight) node.layers.enable(dressingRoom);
  const viewport = new T.Vector4();
  let target,
    copy,
    last = -1;
  function prepare(renderer, disk) {
    if (!disk) return;
    // A linear render target would require a second shader for each
    // reflected material on software WebGL. Take a copy of the opaque
    // RGB buffer instead, just before the main draw clears it.
    if (software) {
      const n = Math.min(192, renderer.domElement.width, renderer.domElement.height);
      if (!n) return;
      if (!copy || copy.image.width !== n) {
        copy?.dispose();
        copy = new T.FramebufferTexture(n, n);
        copy.format = T.RGBFormat;
        copy.internalFormat = 'RGB8';
        copy.minFilter = copy.magFilter = T.LinearFilter;
        copy.userData.shared = true;
      }
    } else if (!target) {
      target = new T.WebGLRenderTarget(192, 192);
      target.texture.userData.shared = true;
    }
    const map = copy ?? target.texture;
    if (disk.material.map !== map) {
      disk.material.map = map;
      // The framebuffer already contains sRGB. Use Three's sRGB
      // sampling conversion before applying the mirror's blue tint.
      if (copy) disk.material.defines = { DECODE_VIDEO_TEXTURE: 1 };
      disk.material.needsUpdate = true;
    }
    return map;
  }
  function draw(renderer, lens, disk, time, close) {
    if (!disk || (!close && time - last < 0.05 && disk.material.map)) return;
    lens.updateMatrixWorld();
    disk.updateWorldMatrix(true, false);
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse));
    if (!frustum.intersectsObject(disk)) return;
    disk.worldToLocal(eye.copy(lens.position));
    if (eye.z < 0.1) return;
    // Reflect the eye across the tilted plane and fit an asymmetric
    // frustum to its rim. The mirror, not the screen, sets the aspect.
    disk.localToWorld(camera.position.set(eye.x, eye.y, -eye.z));
    disk.getWorldQuaternion(camera.quaternion).multiply(flip);
    const r = radius + 0.004;
    camera.projectionMatrix.makePerspective(eye.x - r, eye.x + r, r - eye.y, -r - eye.y, eye.z, eye.z + 14);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    if (!prepare(renderer, disk)) return;
    if (copy) renderer.getViewport(viewport);
    const previous = renderer.getRenderTarget(),
      background = scene.background,
      shadows = renderer.shadowMap.autoUpdate;
    try {
      scene.background = backing;
      renderer.shadowMap.autoUpdate = false;
      if (copy) renderer.setViewport(0, 0, copy.image.width, copy.image.height);
      else renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      if (copy) renderer.copyFramebufferToTexture(copy);
      last = time;
    } finally {
      if (copy) renderer.setViewport(viewport);
      else renderer.setRenderTarget(previous);
      renderer.shadowMap.autoUpdate = shadows;
      scene.background = background;
    }
  }
  return {
    draw,
    prepare,
    prime(renderer) {
      if (copy) renderer.copyFramebufferToTexture(copy);
    },
    dispose: () => {
      copy?.dispose();
      target?.dispose();
    },
  };
}
