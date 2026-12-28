import { T } from './mesh.mjs';

export function wingGrip() {
  const grip = new T.Vector3(),
    reach = new T.Vector3(),
    turn = new T.Quaternion();
  const fold = new T.Quaternion();
  // Solve the reach in the mirrored shoulder socket. The normal wing pose
  // is rebuilt on every frame, so releasing the handle blends back to rest.
  return function hold({ shoulder, hand, wrist, tip }, prop, x, y, strength, z = 0) {
    if (!strength) return;
    prop.localToWorld(grip.set(x, y, z));
    shoulder.parent.worldToLocal(grip);
    hand.rotation.y *= 1 - strength;
    wrist.rotation.y *= 1 - strength;
    const stretch = T.MathUtils.clamp((grip.length() - 0.145) / 0.85, 0.46, 1.15);
    hand.scale.x += (stretch - hand.scale.x) * strength;
    shoulder.worldToLocal(tip.getWorldPosition(reach));
    turn.setFromUnitVectors(reach.normalize(), grip.normalize());
    // Fold the trailing feathers below the handle, clear of his glasses.
    turn.multiply(fold.setFromAxisAngle(reach, -1.32));
    shoulder.quaternion.slerp(turn, strength);
  };
}
