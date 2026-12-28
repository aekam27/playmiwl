// Both ground-floor homes use the same room coordinates. The rental faces
// north across Quay Road and the owned house faces south on Harbour Walk.
export const home = {
  id: 12,
  x: 13,
  z: 244.5,
  direction: 1,
  building: 'Harbour House',
  meeting: 'Walk through the front doors',
};
export const flat = {
  id: 19,
  x: 65,
  z: -10.6,
  direction: -1,
  building: 'Quay Flats',
  meeting: 'Miwl’s rented flat on Quay Road',
};
export const residences = [home, flat];
export const local = (p, door) => ({
  x: (p.x - door.x) * door.direction,
  z: (p.z - door.z) * door.direction,
});
export const world = (door, x, z) => ({ x: door.x + x * door.direction, z: door.z + z * door.direction });
export const facing = (door) => (door === flat ? Math.PI : 0);
export const buildings = residences.map((door) => ({ ...world(door, 0, 4.2), w: 13, d: 8.4, h: 5.24, door }));
export const [house, rental] = buildings;
export const bays = [
  { x: 22.4, z: 248, yaw: Math.PI },
  { x: 26.5, z: 248, yaw: Math.PI },
];
export const parking = (door) =>
  door === home
    ? bays
    : [
        { ...world(flat, 13.5, 3.5), yaw: Math.atan2(-51.5, 7.39) },
        // Stagger the bike behind the car so both can pull straight out
        // toward the marked bay across from North Gate.
        { ...world(flat, 9.4, 6.16), yaw: Math.atan2(-55.6, 10.04) },
      ];

// Dimensions are also used to build the three-dimensional furnishings.
export const bed = { x: -3.94, z: 5.92, w: 2.85, d: 3.92 };
export const vanity = { x: 0.24, z: 7.5, w: 2.48, d: 1.23 };
export const wardrobe = { x: 3.73, z: 7.47, w: 3.02, d: 1.32 };
export const counter = { x: 4.93, z: 3.1, w: 1.96, d: 1.23 };
export const furnishings = [
  bed,
  vanity,
  wardrobe,
  counter,
  { x: -1.94, z: 7.27, w: 0.84, d: 0.94 },
  { x: -5.57, z: 1.89, w: 1.21, d: 2.56 },
  { x: 5.72, z: 1.19, w: 0.79, d: 0.8 },
];
export function homeCollision(p, r, door = home) {
  const { x, z } = local(p, door);
  if (z < 0.18 + r && Math.abs(x) > 1.35 - r) return true;
  if (Math.abs(x) > 6.31 - r || z > 8.22 - r) return true;
  return furnishings.some((o) => Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.d / 2 + r);
}
