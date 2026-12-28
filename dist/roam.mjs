import { Patrol } from './patrol.mjs';
import { OutOfOffice } from './out-of-office.mjs';
import { transfer, sampleTransfer } from './boarding.mjs';
import { footprint, contact, slide, touches, trafficSize } from './road-contact.mjs';
import { EMPLOYMENT, Employment } from './employment.mjs';
import { FirstShift } from './first-shift.mjs';
import { OfficePlots } from './plots.mjs';
import { Workday } from './workday.mjs';
import { AfterHours, venues, eastEdge, districtWalls } from './after-hours.mjs';
import { home, flat, residences, buildings, homeCollision, facing } from './house.mjs';
import { RideTalk } from './ride-talk.mjs';
import { Carpool, homes } from './carpool.mjs';
import { Routine } from './routine.mjs';
import { workFurniture } from './office-routine.mjs';
import { cafeWalls, cafeFront, join, pickup } from './lunch.mjs';
import { Wallet, deliveryFee, money, tune } from './wallet.mjs';
import { TENURE, Tenure } from './tenure.mjs';
import { CAREER, Career } from './career.mjs';
import { APPRAISAL, Appraisal } from './appraisal.mjs';
import { Relationships } from './relationships.mjs';
import { CityLife } from './life.mjs';
import { TechStory } from './tech.mjs';
import { CityWeek } from './city-week.mjs';
import { visits, OfficeVisit, lobbyFurniture, entryLimit, cabinFront, cabinBack, seatAt } from './visit.mjs';

// Coordinates are in metres. The island, map and interior plans all use
// east and north as +x and +z. Only the renderer changes the sign of z.
export const CITY_SAVE = 'one-more-try.harbour.v1';
export const east = [-99, -33, 33, 99, 165, 231, 297],
  north = [0, 78, 156, 234];
export const coast = { left: -120, right: eastEdge, bottom: -21, top: 255 };
const names = [
  'North Gate',
  'Night Depot',
  'Backup Vault',
  'Meridian',
  'The Exchange',
  'Lantern House',
  'Aster Works',
  'The Ledger',
  'Signal Point',
  'Harbour Hall',
  'Southbank',
  'Civic Tower',
];
// Optional courier routes share the same offices as the week's meetings.
const stops = [
  [
    1,
    0,
    0,
    7,
    1,
    'Route review',
    'Bramble says the shuttle runs empty. Take Nia’s passenger count to Night Depot.',
  ],
  [
    2,
    0,
    1,
    11,
    2,
    'The missing log',
    'Byte deleted the timestamps. Carry Sam’s copy across town to the Backup Vault.',
  ],
  [
    2,
    1,
    2,
    16,
    3,
    'Shared credit',
    'Vesper has left Pip off the slides. Fly the signed original to Meridian.',
  ],
  [
    1,
    1,
    3,
    24,
    4,
    'A private word',
    'Pip found the shift roster. Bring it to the directors at The Exchange.',
  ],
  [
    1,
    2,
    4,
    32,
    9,
    'Call the vote',
    'Byte claims the riders never signed. Bring the petition to Harbour Hall.',
  ],
  [
    0,
    1,
    0,
    14,
    0,
    'Overtime',
    'Bramble cancelled the late run. Bring the drivers’ overtime agreement to North Gate.',
  ],
  [
    3,
    1,
    2,
    10,
    7,
    'Budget review',
    'Vesper cut the night shift’s budget. Get the real figures to The Ledger.',
  ],
  [
    3,
    2,
    3,
    22,
    8,
    'Second opinion',
    'Pip spotted a duplicate charge. Carry his revised estimate to Signal Point.',
  ],
  [
    2,
    2,
    1,
    18,
    11,
    'Quiet correction',
    'Byte blamed the driver in a team message. Get the real dispatch log to Civic Tower.',
  ],
  [
    0,
    2,
    4,
    5,
    5,
    'A fair hearing',
    'The board wants proof of waiting times. Deliver the signed minutes to Lantern House.',
  ],
  [0, 0, 3, 9, 6, 'Night crew', 'Pip has the mechanics’ new route. Take it across town to Aster Works.'],
  [3, 0, 0, 20, 10, 'Last call', 'Bramble wants to close the south stop. Bring the appeal to Southbank.'],
];
export const towers = stops.map(([col, row, day, floor, to, meeting, brief], id) => {
  const s = visits[day];
  return {
    ...s,
    id,
    col,
    row,
    day,
    floor,
    to,
    building: names[id],
    meeting,
    brief,
    x: east[col] + 33,
    z: north[row] + 15,
    level: floor * 3.51,
    roof: floor * 3.51 + 7.16,
    tip: [
      'The night shift kept its own records. I’ll sign the count.',
      'I saved a copy before the edits. You can quote me.',
      'Pip wrote the first draft. I’ll back him up.',
      'I still have the original rota. Use my name.',
      'The signatures are genuine. I checked each one.',
    ][day],
    perk: 'Witness secured · wider route markers',
    friend: ['Nia', 'Sam', 'Ari', 'Jo', 'Kai', 'Bea', 'Zoe', 'Lee', 'Dev', 'Al', 'Ada', 'Max'][id],
    suite:
      id < 5
        ? s.suite
        : ['Payroll', 'Planning', 'Finance', 'Support', 'Legal', 'Service', 'Dispatch'][id - 5],
    sky: id === 2 || id === 7 || id === 10,
  };
});
export const lots = towers.flatMap((b) =>
  [-1, 1].flatMap((s) => [
    { x: b.x + s * 18.55, z: b.z + 10, w: 5.6, d: 14, h: 6.97, tree: true },
    { x: b.x + s * 18.55, z: b.z + 34, w: 5.6, d: 14, h: 6.97, tree: true },
    { x: b.x + s * 7.53, z: b.z - 1.64, w: 4.28, d: 1.88, h: 1.26 },
    { x: b.x + s * 4.8, z: b.z - 2.1, w: 1.16, d: 1.16, h: 2.2 },
  ]),
);
export const volumes = towers.map((b) => ({ x: b.x, z: b.z + 21.5, w: 20.42, d: 43.13, h: b.roof, site: b }));
// Both sides of the lift are recessed between the lobby and the office
// wing. The continuous slab above them is only solid at roof height.
export const towerWalls = volumes.flatMap((o) => {
  const section = (from, to, w = o.w) => ({
    ...o,
    z: o.site.z + (from + to) / 2,
    d: to - from,
    w,
  });
  const trim = 0.2;
  return [
    section(-0.065, cabinFront + trim),
    section(cabinFront, cabinBack, 4.66),
    section(cabinBack - trim, 43.065),
  ];
});
export const clamp = (n, l, h) => Math.max(l, Math.min(h, n));
const mix = (a, b, t) => a + (b - a) * t;
const stepTo = (a, b, k) => a + clamp(b - a, -k, k);
const smooth = (n) => n * n * (3 - 2 * n);
export const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
export const contains = (o, p, rad = 0) =>
  Math.abs(p.x - o.x) < o.w * 0.5 + rad && Math.abs(p.z - o.z) < o.d * 0.5 + rad;
const within = (p, r) =>
  p.x >= coast.left + r && p.x <= coast.right - r && p.z >= coast.bottom + r && p.z <= coast.top - r;
const nearest = (a, x) => a.reduce((n, b) => Math.min(n, Math.abs(b - x)), 1e3);
export const street = (p) => Math.min(nearest(east, p.x), nearest(north, p.z)) < 8;
export const lampPosts = towers.flatMap((b) =>
  [-1, 1].flatMap((side) =>
    [0, 1].map((end) => ({
      site: b,
      x: b.x + side * 22.2,
      z: b.z + (end ? 52.25 : -4.12),
      h: 6.86,
      w: 0.36,
      d: 0.36,
      radius: 0.18,
      end,
    })),
  ),
);
const atEntrance = (p, b) => Math.abs(p.x - b.x) <= entryLimit + 1e-7;
const solid = [...towerWalls, ...lots, ...lampPosts, ...buildings, ...homes, ...districtWalls];
const directions = [1, -1];
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const normal = (a) => turn(0, a);
const scenery = solid.map((o) => footprint(o));
function roadEdge(a) {
  const left = coast.left + 0.12 + a.rx - a.x,
    right = a.x + a.rx + 0.12 - coast.right;
  const bottom = coast.bottom + 0.12 + a.rz - a.z,
    top = a.z + a.rz + 0.12 - coast.top;
  if (left > 0) return { x: 1, z: 0, depth: left };
  if (right > 0) return { x: -1, z: 0, depth: right };
  if (bottom > 0) return { x: 0, z: 1, depth: bottom };
  if (top > 0) return { x: 0, z: -1, depth: top };
  return null;
}
function sceneryContact(a) {
  const edge = roadEdge(a);
  if (edge) return edge;
  for (const b of scenery) {
    const hit = contact(a, b);
    if (hit) return hit;
  }
  return null;
}
const vehicleGap = (p, v) => {
  const dx = p.x - v.x,
    dz = p.z - v.z,
    s = Math.sin(v.yaw),
    c = Math.cos(v.yaw);
  const side = Math.abs(dx * c - dz * s) - v.w / 2,
    front = Math.abs(dx * s + dz * c) - v.d / 2;
  return side > 0 && front > 0 ? Math.hypot(side, front) : Math.max(side, front);
};
const closeToCar = (p, v, margin = 0) => vehicleGap(p, v) < margin;
const roofline = (v) => (v.kind === 'bus' ? 3.35 : v.kind === 'van' ? 2.6 : 1.67);
const modeName = { walk: 'On foot', air: 'Flight', car: 'Roadster', bike: 'Street bike' };
const vehicle = (type, x, z, yaw) => ({
  type,
  x,
  z,
  yaw,
  w: type === 'car' ? 1.92 : 1.02,
  d: type === 'car' ? 3.95 : 2.31,
  roll: 0,
});

export function routeFrom(b) {
  // Street markers line up with the curb lane outside each lobby.
  // Flight paths follow the centres of the avenues.
  const lane = b.sky ? 0 : 5.45;
  const target = towers[b.to],
    a = b.z - 15 + lane,
    c = target.z - 15 + lane;
  const route = [];
  // Travel along the grid, so even a street route across the district
  // can be completed on foot, in either vehicle, or in a mix of the two.
  const line = (x, z, u, v) => {
    const count = Math.ceil(Math.hypot(u - x, v - z) / 35);
    for (let i = 1; i <= count; i++) {
      const fraction = i / count;
      route.push({
        x: mix(x, u, fraction),
        z: mix(z, v, fraction),
        y: b.sky ? 10 + Math.sin(route.length * 1.7) * 4 : 1.65,
      });
    }
  };
  if (a === c) line(b.x, a, target.x, c);
  else {
    const junction = b.x + (target.x >= b.x ? 33 : -33);
    line(b.x, a, junction, a);
    line(junction, a, junction, c);
    line(junction, c, target.x, c);
  }
  return route;
}

function validSpot(pos, v) {
  return (
    pos &&
    Number.isFinite(pos.x) &&
    Number.isFinite(pos.z) &&
    Number.isFinite(pos.yaw) &&
    !sceneryContact(footprint(v, pos))
  );
}

// Rounded loops stay on their lanes through corners. No vehicles teleport
// across the waterfront. A yielding driver stops short of Miwl or parked cars.
// Hold cross traffic just outside Miwl's path while he is approaching
// a junction. Cars already crossing can finish their turn and get clear.
function crossingGap(v, path) {
  const dx = v.x - path.x,
    dz = v.z - path.z;
  const ahead = dx * path.s + dz * path.c;
  if (ahead < -5 || ahead > path.reach) return null;
  const gap = Math.abs(dx * path.c - dz * path.s) - path.width;
  if (gap > 5) return null;
  const s = Math.sin(v.yaw),
    c = Math.cos(v.yaw);
  return gap - 0.5 * (v.w * Math.abs(c * path.c + s * path.s) + v.d * Math.abs(s * path.c - c * path.s));
}

function circuit(left, right, bottom, top, reverse, seed) {
  const w = right - left,
    d = top - bottom,
    r = 6.5,
    arc = (r * Math.PI) / 2;
  const straight = [w - 2 * r, d - 2 * r, w - 2 * r, d - 2 * r],
    len = 2 * (w + d - 4 * r) + 4 * arc;
  const centers = [
    [right - r, bottom + r],
    [right - r, top - r],
    [left + r, top - r],
    [left + r, bottom + r],
  ];
  const lanes = reverse ? -1 : 1;
  const fleet = [];
  const count = Math.floor(len / 42);
  for (let i = 0; i < count; i++) {
    const kind = ['cab', 'taxi', 'sedan', 'van', 'bus', 'patrol', 'taxi'][(i + seed) % 7];
    const v = {
      u: (len * (i + 0.33)) / count,
      speed: 8,
      kind,
      ...trafficSize(kind),
      cruise: 7.9 + seed * 0.41,
    };
    fleet.push(v);
  }
  function place(v) {
    let u = v.u;
    for (let k = 0; k < 4; k++) {
      const [x, z] = centers[k];
      const a = Math.min(arc, Math.max(0, u - straight[k]));
      if (u < straight[k] + arc || k === 3) {
        const theta = ((k - 1) * Math.PI) / 2 + a / r;
        const offset = Math.min(0, u - straight[k]);
        v.x = x + r * Math.cos(theta) - offset * Math.sin(theta);
        v.z = z + r * Math.sin(theta) + offset * Math.cos(theta);
        v.yaw = -theta + (reverse ? Math.PI : 0);
        return;
      }
      u -= straight[k] + arc;
    }
  }
  fleet.forEach(place);
  return {
    fleet,
    restore(positions) {
      if (
        !Array.isArray(positions) ||
        positions.length !== count ||
        !positions.every((n) => Number.isFinite(n) && n >= 0 && n < len)
      )
        return;
      fleet.forEach((v, i) => {
        v.u = positions[i];
        place(v);
      });
    },
    step(dt, p, rides, path) {
      for (let i = 0; i < fleet.length; i++) {
        const v = fleet[i],
          s = Math.sin(v.yaw),
          c = Math.cos(v.yaw);
        const next = fleet[(i + lanes + count) % count];
        let clearance = ((len + (next.u - v.u) * lanes) % len) - (v.d + next.d) * 0.5;
        function yieldTo(o, half, width) {
          const dx = o.x - v.x,
            dz = o.z - v.z,
            front = dx * s + dz * c;
          // Once the bumper has passed a pedestrian, let the vehicle clear
          // the crossing. The swept footprint below still guards each step.
          if (front > v.d / 2 && Math.abs(dx * c - dz * s) < width + v.w / 2)
            clearance = Math.min(clearance, front - v.d / 2 - half);
        }
        if (p && p.y < roofline(v)) yieldTo(p, 0.7, 0.64);
        // Project each parked or driven body onto this lane's axes.
        for (const car of rides) {
          const along = Math.abs(car.c * c + car.s * s),
            across = Math.abs(car.s * c - car.c * s);
          yieldTo(car, car.d * along + car.w * across, car.w * along + car.d * across);
        }
        const target = clamp((clearance - 1.35) * 1.38, 0, v.cruise);
        v.speed = stepTo(v.speed, target, (target < v.speed ? 16 : 4) * dt);
        const previous = v.u;
        const gap = path && crossingGap(v, path);
        v.u = (len + v.u + lanes * Math.min(dt * v.speed, Math.max(0, clearance - 0.25))) % len;
        place(v);
        // A turning bus can sweep sideways even when the lane ahead is
        // clear. Check its new footprint before committing to the curve.
        if (
          (gap > 0 && crossingGap(v, path) < 0) ||
          (p &&
            Math.abs(v.x - p.x) < 8 &&
            Math.abs(v.z - p.z) < 8 &&
            p.y < roofline(v) &&
            closeToCar(p, v, 0.48)) ||
          rides.some(
            (car) => Math.abs(v.x - car.x) < 8 && Math.abs(v.z - car.z) < 8 && contact(car, footprint(v)),
          )
        ) {
          v.u = previous;
          v.speed = 0;
          place(v);
        }
      }
    },
  };
}
export function trafficLoops() {
  return [
    circuit(-101.7, 167.7, -2.7, 236.7, false, 1),
    circuit(-96.3, 162.3, 2.7, 231.3, true, 2),
    circuit(-35.7, 101.7, 75.3, 158.7, false, 3),
    circuit(-30.3, 96.3, 80.7, 153.3, true, 4),
    circuit(-92.9, -39.1, 6.1, 71.9, true, 5),
    circuit(105.1, 158.9, 162.1, 227.9, true, 6),
    circuit(170.9, 299.7, -2.7, 236.7, false, 7),
    circuit(233.7, 294.3, 80.7, 153.3, true, 8),
  ];
}
export class City {
  constructor(storage, settings = {}) {
    this.storage = storage;
    this.settings = settings;
    this.events = [];
    this.time = 0;
    this.dirty = false;
    this.p = { x: 0, z: 5.14, y: 0, vx: 0, vy: 0, vz: 0 };
    this.mode = 'walk';
    this.yaw = 0;
    this.look = 0;
    this.pitch = 0;
    this.steer = this.speed = this.bumpTimer = this.roof = 0;
    this.car = vehicle('car', -3.78, 7.81, -Math.PI / 2);
    this.bike = vehicle('bike', 3.35, 7.84, Math.PI / 2);
    this.vehicles = [this.car, this.bike];
    this.loops = trafficLoops();
    this.traffic = this.loops.flatMap((x) => x.fleet);
    this.entries = this.tips = this.completed = 0;
    this.passes = 0;
    this.best = Array(12).fill(null);
    this.pin = null;
    this.job = null;
    this.office = null;
    let saved;
    try {
      saved = JSON.parse(storage?.getItem(CITY_SAVE));
    } catch {}
    if (saved && typeof saved === 'object') {
      for (const k of ['entries', 'tips', 'completed', 'passes'])
        if (Number.isInteger(saved[k])) this[k] = saved[k] & 4095;
      if (Array.isArray(saved.best))
        this.best = this.best.map((_, i) =>
          Number.isFinite(saved.best[i]) && saved.best[i] > 0 ? saved.best[i] : null,
        );
      // Validate the pair together. Either vehicle can be parked in
      // the space the other one occupied on a previous drive.
      const spots = this.vehicles.map((v) => (validSpot(saved[v.type], v) ? saved[v.type] : v));
      if (!contact(footprint(this.car, spots[0]), footprint(this.bike, spots[1]))) {
        this.vehicles.forEach((v, i) => {
          const { x, z, yaw } = spots[i];
          Object.assign(v, { x, z, yaw: normal(yaw) });
        });
      }
      if (Number.isInteger(saved.pin))
        this.pin =
          saved.pin === home.id
            ? home
            : saved.pin === flat.id
              ? flat
              : (towers[saved.pin] ?? venues.find((v) => v.id === saved.pin) ?? null);
      if (Number.isInteger(saved.job?.id) && towers[saved.job.id]) {
        this.startJob(towers[saved.job.id]);
        this.job.help = saved.job.help === true;
        this.job.leak = saved.job.leak === true;
        this.job.next = clamp(Math.trunc(saved.job.next) || 0, 0, this.job.route.length);
        this.job.elapsed = clamp(Number(saved.job.elapsed) || 0, 0, 1e6);
        this.events.length = 0;
      }
      const b = Number.isInteger(saved.inside) && towers[saved.inside];
      if (b) {
        this.enter(b);
        const r = this.office;
        r.upper = saved.up === true;
        r.returning = saved.returning === true || this.job?.from === b;
        r.height = +r.upper;
        r.p.z = r.upper ? 17.4 : 3.65;
        let seat = saved.room;
        // An old save may be in the former dining bay beside the board.
        // Restore the tray and seat on the safe side of the new counter.
        if (r.upper && seat && !seat.layout && seat.x < -4.18 && seat.z > 32.3 && seat.z <= 38.34)
          seat = saved.clock?.today?.lunch?.tray === b.id ? join : pickup;
        const obstacles = r.upper ? r.walls : r.plaza;
        if (r.upper && seat?.seated === true) {
          Object.assign(r.p, { x: 0, z: 35.35 });
          r.seated = true;
          r.meetingDoor = 1;
        } else if (
          seat &&
          Number.isFinite(seat.x) &&
          Number.isFinite(seat.z) &&
          Math.abs(seat.x) <= 9.18 &&
          (r.upper ? seat.z >= r.frontLimit && seat.z <= r.backLimit : seat.z >= 0 && seat.z <= 10.74) &&
          !obstacles.some((o) => contains(o, seat, 0.429))
        ) {
          Object.assign(r.p, { x: seat.x, z: seat.z });
          r.meetingDoor = +(r.upper && Math.abs(seat.z - 32.3) < 3.45);
        }
        this.syncInside();
        this.events.length = 0;
      } else if (
        saved.pos &&
        Number.isFinite(saved.pos.x) &&
        Number.isFinite(saved.pos.z) &&
        within(saved.pos, 0.55)
      ) {
        const a = saved.pos;
        if (this.vehicles.some((v) => v.type === saved.mode)) {
          const v = this[saved.mode];
          this.mode = v.type;
          this.yaw = v.yaw;
          this.p.x = v.x;
          this.p.z = v.z;
        } else if (
          !volumes.some((o) => a.y >= o.h && touches(a, 0.48, o)) &&
          !solid.some(
            (o) =>
              touches(a, 0.48, o) && !(o.door && saved.mode === 'walk' && !homeCollision(a, 0.48, o.door)),
          ) &&
          !this.vehicles.some((v) => closeToCar(a, v, 0.48))
        ) {
          this.p.x = a.x;
          this.p.z = a.z;
          this.yaw = Number.isFinite(a.yaw) ? normal(a.yaw) : 0;
        } else if (Number.isFinite(a.y) && a.y > 1 && !solid.some((o) => a.y < o.h && touches(a, 0.48, o))) {
          Object.assign(this.p, { x: a.x, z: a.z, y: clamp(a.y, 0, 149) });
          this.mode = 'air';
          this.yaw = Number.isFinite(a.yaw) ? normal(a.yaw) : 0;
          const roof = volumes.find((o) => o.h <= a.y && touches(a, 0.48, o));
          if (roof && saved.mode === 'walk') {
            this.mode = 'walk';
            this.p.y = this.roof = roof.h;
          }
        }
        // At a sliding doorway the facade contains the centre of Miwl's
        // collision sphere. Restore him just outside it, never across town.
        const door = towers.find((b) => atEntrance(a, b) && Math.abs(a.z - b.z) < 0.56);
        if (door && saved.mode === 'walk' && a.y < 2) {
          this.p.x = a.x;
          this.p.z = door.z - 0.62;
          if (this.vehicles.some((v) => closeToCar(this.p, v, 0.48))) {
            this.enter(door);
            this.syncInside();
            this.events.length = 0;
          }
        }
        if (saved.mode === 'air' && Number.isFinite(a.y) && a.y > 0 && this.p.x === a.x && this.p.z === a.z) {
          this.p.y = clamp(a.y, 0, 149);
          this.mode = 'air';
        }
      }
    }
    // A saved vehicle can occupy a lane. Restore the same queue behind
    // it so a reload cannot place a moving bus on top of the driver.
    if (Array.isArray(saved?.traffic)) this.loops.forEach((loop, i) => loop.restore(saved.traffic[i]));
    this.rooms = towers.map((b) => this.makeRoom(b));
    if (this.office) this.rooms[this.office.site.id] = this.office;
    this.life = new CityLife(this, towers, saved);
    this.people = new Relationships(this, towers, saved?.people);
    this.activeStory = [1, 2].includes(saved?.activeStory) ? saved.activeStory : 0;
    this.shuttle = this.story = new CityWeek(this, towers, saved);
    this.life.answers.fill(null, this.story.week.day + 1);
    this.stories = [
      this.shuttle,
      ...[1, 2].map((id) => new TechStory(this, towers, id, saved?.cases?.[id - 1])),
    ];
    this.review = new Appraisal(this, towers[9], saved?.review);
    this.career = new Career(this, towers, saved?.career);
    this.tenure = new Tenure(this, towers, saved?.tenure);
    this.firstShift = new FirstShift(this, saved);
    this.employment = new Employment(this, towers, saved?.employment);
    this.wallet = new Wallet(this, saved?.wallet);
    this.after = new AfterHours(this, saved?.after, !!saved);
    // A previous save can be in the old lounge, or in an area that is now a building.
    if (
      !this.office &&
      this.mode === 'walk' &&
      saved?.mode === 'walk' &&
      Number.isFinite(saved.pos?.x) &&
      Number.isFinite(saved.pos?.z) &&
      !(saved.pos.y > 1)
    ) {
      for (const b of buildings)
        if (
          touches(saved.pos, 0.48, b) &&
          (b.door !== this.residence || homeCollision(saved.pos, 0.48, b.door))
        ) {
          this.p.x = b.door.x;
          this.p.z = b.door.z - 1.25 * b.door.direction;
          this.yaw = facing(b.door);
        }
    }
    if (saved?.activeStory === TENURE && this.career.done) this.activeStory = TENURE;
    if (saved?.activeStory === APPRAISAL && this.review.ready) this.activeStory = APPRAISAL;
    if (saved?.activeStory === CAREER && this.review.done) this.activeStory = CAREER;
    if (this.employment.away) this.activeStory = EMPLOYMENT;
    if (this.activeStory) {
      this.story = this.route(this.activeStory);
      this.story.refresh();
      if (this.office) this.story.enter(this.office);
    }
    this.clock = new Workday(this, towers, saved?.clock);
    this.routine = new Routine(this, saved?.routine);
    this.pool = new Carpool(this, saved?.pool);
    this.rideTalk = new RideTalk(this, saved?.rideTalk);
    if (this.office) this.rideTalk.arrive();
    this.plots = new OfficePlots(this, saved?.plots);
    if (this.office?.upper && saved?.room?.presenting && !this.office.seated) {
      const r = this.office;
      Object.assign(r.p, { x: 0, z: 33.98 });
      r.meetingDoor = 1;
      if (this.desk.show.begin()) r.p.z = seatAt;
      this.syncInside();
    }
    if (this.office?.seated && this.story.pressure?.active && this.story.dialogue)
      this.story.pressure.closed = true;
    this.story.pressure?.plan();
    if (this.office) this.plots.warn();
    this.patrol = new Patrol(this, saved?.patrol, east, north, venues[4]);
    if (this.patrol.bookFight) {
      this.patrol.book('Street fight · ₹8,000 fine');
      this.save();
    }
  }
  route(id) {
    if (this.employment?.away) return id === EMPLOYMENT ? this.employment : null;
    if (id === TENURE) return this.career.done ? this.tenure : null;
    if (id === CAREER) return this.review.done ? this.career : null;
    if (id === APPRAISAL) return this.review.ready ? this.review : null;
    return this.stories[id];
  }
  switchStory(id) {
    const target = this.route(id);
    if (
      !Number.isInteger(id) ||
      !target ||
      this.story.race ||
      this.job ||
      this.transition ||
      this.desk?.active ||
      this.lunch?.active ||
      this.office?.presenting ||
      this.office?.ride ||
      this.people.current
    )
      return false;
    if (this.office?.seated) this.leaveSeat(false);
    this.pool?.cancel(false);
    this.activeStory = id;
    this.story = target;
    this.story.pressure?.plan();
    this.story.guiding = false;
    this.pin = null;
    this.life.resetEncounter();
    this.story.refresh();
    if (this.office) {
      this.office.returning = this.office.site !== this.story.site;
      this.story.enter(this.office);
    }
    this.save();
    return true;
  }
  makeRoom(b) {
    const self = this;
    const context = {
      day: b.day,
      name: b.suite,
      page: 'choice',
      arrival: 'street',
      contacts: 0,
      passage: !!(this.passes & (1 << b.id)),
      // Founder appointments grant building access only during this venture.
      get invited() {
        return !self.job && self.employment?.venture?.invitations.has(b.id);
      },
      scene: { actor: ['bramble', 'byte', 'vesper', 'pip', 'byte'][b.day] },
      ally: !!this.tips,
      get helped() {
        const story = self.story;
        if (
          !self.job &&
          story?.site === b &&
          story.week.page !== 'won' &&
          (story.week.day < 5 ||
            story === self.review ||
            story === self.employment ||
            story === self.career ||
            story === self.tenure)
        )
          return story.week.helped;
        return !!(self.tips & (1 << b.id));
      },
      save() {
        if (this.contacts) self.tips |= 1 << b.id;
        if (this.passage) self.passes |= 1 << b.id;
        self.dirty = true;
      },
    };
    const room = new OfficeVisit(context, this.settings.gentle, this.settings.reduced);
    room.site = b;
    room.walls.push(...workFurniture, ...cafeWalls);
    room.frontLimit = cafeFront;
    room.backLimit = 36;
    room.plaza = room.plaza.filter((o) => lobbyFurniture.includes(o) || o.z === 0);
    return room;
  }
  save() {
    this.wallet?.sync();
    const { entries, tips, completed, passes, car, bike, mode, best, job, pin, office } = this;
    const p = this.transition && !this.transition.board ? this.transition.to : this.p;
    try {
      this.storage?.setItem(
        CITY_SAVE,
        JSON.stringify({
          activeStory: this.activeStory,
          firstShift: this.firstShift.snapshot(),
          employment: this.employment.snapshot(),
          review: this.review?.snapshot(),
          career: this.career?.snapshot(),
          tenure: this.tenure?.snapshot(),
          wallet: this.wallet?.snapshot(),
          after: this.after?.snapshot(),
          patrol: this.patrol?.snapshot(),
          clock: this.clock?.snapshot(),
          routine: this.routine?.snapshot(),
          pool: this.pool?.snapshot(),
          rideTalk: this.rideTalk?.snapshot(),
          cases: this.stories.slice(1).map((s) => s.snapshot()),
          story: this.shuttle.snapshot(),
          people: this.people.snapshot(),
          plots: this.plots?.files,
          life: { answers: this.life.answers, coverUsed: this.life.coverUsed },
          entries,
          tips,
          completed,
          passes,
          car,
          bike,
          mode,
          best,
          pos: { x: p.x, z: p.z, y: p.y, yaw: this.yaw },
          inside: office?.site.id,
          room:
            office && !office.ride
              ? {
                  x: office.p.x,
                  z: office.p.z,
                  layout: 2,
                  seated: office.seated,
                  presenting: !!office.presenting,
                  celebrate: office.celebrate,
                }
              : null,
          up: office?.upper,
          returning: office?.returning,
          pin: pin?.id,
          traffic: this.loops.map((loop) => loop.fleet.map((v) => v.u)),
          job: job
            ? { id: job.from.id, next: job.next, elapsed: job.elapsed, help: job.help, leak: job.leak }
            : null,
        }),
      );
    } catch {}
    this.dirty = false;
  }
  get desk() {
    return this.clock?.today.prep;
  }
  get lunch() {
    return this.clock?.today.lunch;
  }
  get ride() {
    return this.mode === 'car' || this.mode === 'bike' ? this[this.mode] : null;
  }
  get residence() {
    return this.wallet?.home ? home : flat;
  }
  get atHome() {
    return (
      this.mode === 'walk' &&
      !this.office &&
      !this.transition &&
      !this.roof &&
      contains(buildings[this.wallet?.home ? 0 : 1], this.p)
    );
  }
  get porchDoor() {
    return (
      this.mode === 'walk' &&
      !this.office &&
      !this.transition &&
      !this.roof &&
      residences.find((d) => dist(this.p, d) < 2.5)
    );
  }
  get porch() {
    return !!this.porchDoor;
  }
  parkAtHome() {
    if (!this.atHome || this.job || this.story.race) return false;
    // Both bays are on the private driveway beyond the traffic loops.
    this.routine.putCars();
    this.message('Your roadster and bike are in the driveway to the right.', 'ding');
    this.save();
    return true;
  }
  get label() {
    if (this.lunch?.here) return 'Cafeteria';
    if (this.atHome) return 'At home';
    return this.office ? this.office.location : modeName[this.mode];
  }
  get near() {
    if (this.atHome) return null;
    if (this.mode !== 'walk' || this.office || this.p.y > 0.15) return null;
    const start = this.story?.start;
    if (
      start &&
      !this.pin &&
      !this.job &&
      dist(this.story.vehicle, start) < 0.7 &&
      dist(this.story.vehicle, this.p) < 4.08
    )
      return this.story.vehicle;
    return (
      this.vehicles
        .filter((v) => dist(v, this.p) < 4.08)
        .sort((a, b) => dist(a, this.p) - dist(b, this.p))[0] ?? null
    );
  }
  get closest() {
    if (this.roof) {
      const building = volumes.find((o) => touches(this.p, 0.48, o) && o.h === this.roof);
      if (building) return building.site;
    }
    return towers.reduce((a, b) => (dist(b, this.p) < dist(a, this.p) ? b : a));
  }
  get destination() {
    return (
      this.job?.route[this.job.next] ??
      this.job?.to ??
      this.pool?.destination ??
      this.pin ??
      this.story.destination
    );
  }
  get action() {
    if (this.lunch?.active || this.lunch?.available) return this.lunch.action;
    if (this.office?.presenting) return this.office.presenting.action ?? '';
    if (this.transition) return 'Switching';
    const chase = this.patrol?.chase;
    if (chase)
      return chase.pulling ? 'Stopping' : chase.fleeing || this.patrol.arrestRisk ? 'Surrender' : 'Pull over';
    if (this.pool?.action) return this.pool.action;
    if (this.after?.place) return 'Visit';
    if (this.routine?.action) return this.routine.action;
    if (this.office && this.desk?.action) return this.desk.action;
    if (this.atHome && !this.job) return 'Call rides';
    if (this.porchDoor === home && !this.wallet.home) return 'View home';
    if (this.story.recall) return 'Call ride';
    if (this.story.floor) {
      const cp = this.story.week.checkpoint,
        p = this.office.p;
      if (cp === 1 && dist(p, { x: 0, z: 25.35 }) < 2) return 'Send test';
      if (cp === 3 && this.story.week.answers[2] === 0 && !this.story.gate && p.z > 28.6) return 'Speak up';
      if (this.office.atSeat) return cp === 3 ? 'Present' : 'Jump';
    }
    if (this.story.inHearing) return 'Jump';
    const inspection = this.plots?.action;
    if (inspection) return inspection;
    if (this.office?.nearFriend && !this.office.seated) return 'Ask for tip';
    if (this.office) return this.office.seated ? (this.job ? 'Stand' : 'Accept') : this.office.action;
    return this.ride
      ? this.parking
        ? 'Stopping'
        : Math.abs(this.speed) > 2
          ? 'Park'
          : 'Get out'
      : this.near?.type === 'car'
        ? 'Drive'
        : this.near
          ? 'Ride'
          : this.mode === 'air'
            ? this.landing
              ? 'Cancel'
              : 'Land'
            : 'Jump';
  }
  get done() {
    return towers.filter((b) => this.completed & (1 << b.id)).length;
  }
  message(text, sound = 'click') {
    this.events.push([sound, text]);
  }
  toggleGun() {
    this.gun?.reset();
    this.gun = this.gun ? null : new OutOfOffice(this, solid);
    this.events.push([this.gun ? 'unlatch' : 'shutDoor']);
  }
  startJob(b) {
    this.pool?.cancel(false);
    this.job = {
      from: b,
      to: towers[b.to],
      next: 0,
      route: routeFrom(b),
      elapsed: 0,
      help: !!this.people?.friend,
      leak: !!this.people?.gossip,
    };
    this.pin = null;
    this.dirty = true;
    this.message(
      b.sky
        ? 'Fly through the gold rings, then walk into ' + names[b.to] + '.'
        : 'Follow the gold markers to ' + names[b.to] + ' by any route.',
      'start',
    );
  }
  leaveSeat(accept) {
    const r = this.office;
    if (!r?.seated) return;
    if (accept && !this.job) this.startJob(r.site);
    r.sideOffer = r.celebrate = false;
    r.returning = true;
    r.stand();
    this.syncInside();
    this.dirty = true;
  }
  enter(b) {
    this.crossingYaw = null;
    const p = this.p,
      r = (this.office = this.rooms?.[b.id] ?? this.makeRoom(b));
    this.entries |= 1 << b.id;
    Object.assign(r.p, {
      x: clamp(p.x - b.x, -entryLimit, entryLimit),
      z: 0.02,
      y: 0,
      vx: p.vx,
      vz: p.vz,
      vy: 0,
    });
    r.seated = r.upper = r.returning = false;
    r.presenting = null;
    r.height = 0;
    r.door = 1;
    r.week.ally = !!this.tips;
    this.look = this.pitch = 0;
    this.yaw = 0;
    this.dirty = true;
    if (this.pin === b && !this.pool?.trip) this.pin = null;
    if (this.routine) this.routine.commuting = false;
    if (this.job?.to === b && this.job.next === this.job.route.length) {
      const j = this.job,
        id = j.from.id,
        time = Math.round(j.elapsed * 10) / 10;
      this.best[id] = Math.min(time, this.best[id] ?? Infinity);
      this.completed |= 1 << id;
      const cost = this.wallet?.deliver() ?? 0;
      this.message(
        this.done === 12
          ? 'All twelve deliveries complete! +' + money(deliveryFee) + ' · Bills ' + money(cost)
          : '+' +
              money(deliveryFee) +
              ' · Bills ' +
              money(cost) +
              ' · Delivered to ' +
              b.building +
              ' · ' +
              time.toFixed(1) +
              ' s · ' +
              this.done +
              '/12 offices',
        'win',
      );
      this.job = null;
    } else this.events.push(['hello']);
    this.story?.enter(r);
    this.story?.pressure?.plan();
    const c = this.clock;
    if (c?.atOffice && !this.job) {
      this.rideTalk?.arrive();
      const greeting = c.today.greeting;
      if (greeting && !(this.firstShift.street && this.firstShift.visit)) this.message(greeting);
    }
  }
  syncInside() {
    const r = this.office,
      q = r.p,
      b = r.site;
    Object.assign(this.p, {
      x: b.x + q.x,
      z: b.z + q.z,
      y: b.level * r.height + q.y,
      vx: q.vx,
      vz: q.vz,
      vy: q.vy,
    });
  }
  // Meetings with a finished report commit the attendance and any bonuses
  // after the presentation. Ordinary meetings still resolve on sitting down.
  confirmMeeting() {
    this.people.fallout.beforeMeeting();
    this.story.pressure?.settle();
    this.firstShift.present();
    this.lunch.remember();
    this.clock.boardroom();
    this.pin = null;
    this.dirty = true;
  }
  indoor(dt, input) {
    const r = this.office;
    if (r.presenting) {
      if (input.back) r.presenting.leave();
      else r.presenting.step(dt, input);
      return;
    }
    if (this.lunch.step(dt, input) || this.desk.step(dt, input)) {
      this.syncInside();
      return;
    }
    if (r.seated) {
      if (this.story.dialogue && !input.back) return;
      if (input.action || input.back) this.leaveSeat(input.action);
      return;
    }
    if (
      input.action &&
      r.nearFriend &&
      this.people.roster.get(r.friend.staffId)?.trust <= -2 &&
      !this.story.floor &&
      !this.story.hearing
    ) {
      this.message(r.site.friend + ' · “Maybe you should ask someone who trusts you.”');
      input.action = false;
    }
    if (input.action && this.plots.inspect()) return;
    if (!r.upper && !r.ride) this.plots.warn();
    const handled = this.story.indoor(r, dt, input);
    r.step(dt, input.side, input.forward, input.action && !handled);
    if (r.seated && this.story.dialogue && !this.desk.show.begin()) this.confirmMeeting();
    if (r.ride) r.returning = !r.ride.up;
    this.syncInside();
    for (const [sound, msg] of r.events)
      this.events.push(
        sound === 'tip' ? [sound, r.site.friend + ' · “' + this.story.coworker(r) + '”'] : [sound, msg],
      );
    r.events.length = 0;
    if (!r.upper && !r.ride && r.p.z < -0.04) {
      // A ride parked against the entrance can occupy one side of the
      // opening. Keep lobby controls until there is room to step outside.
      if (this.blocked(this.p, 0.48, 0, null, true)) {
        r.p.z = r.p.vz = 0;
        this.syncInside();
        return;
      }
      this.office = null;
      this.dirty = true;
    }
  }

  get floor() {
    const p = this.p;
    if (this.office) return this.office.site.level * this.office.height;
    for (const o of volumes) if (p.y >= o.h && touches(p, 0.48, o)) return o.h;
    let y = 0;
    for (const o of solid) if (touches(p, 0.48, o)) y = Math.max(y, o.h);
    for (const v of this.vehicles) if (v !== this.ride && closeToCar(p, v, 0.48)) y = Math.max(y, 1.62);
    if (p.y < 7) for (const v of this.traffic) if (closeToCar(p, v, 0.48)) y = Math.max(y, roofline(v));
    return y;
  }
  // Reserve the vehicle immediately and keep both ends of the transfer
  // stable for saving, passengers, and traffic clearance.
  board(v) {
    this.crossingYaw = null;
    this.transition = transfer(this, v);
    this.mode = v.type;
    this.braking = this.turbo = false;
    this.look = this.pitch = this.speed = this.steer = 0;
  }
  dismount(curb = false) {
    const v = this.ride,
      c = Math.cos(v.yaw),
      s = Math.sin(v.yaw);
    this.parking = false;
    this.speed = 0;
    // A narrow lift recess may have room for Miwl beside the door,
    // or past a bumper, even when the usual long hop won't fit.
    const exits = [0, 1, -1, 2.8, -2.8].map((a) => [a, v.w / 2 + 0.89]);
    exits.push([0, v.w / 2 + 0.54], [v.d / 2 + 0.65, 0], [-v.d / 2 - 0.65, 0]);
    for (const [a, offset] of exits)
      for (const side of curb ? [-1, 1] : directions) {
        const gap = side * offset;
        const dest = { x: v.x + gap * c + a * s, z: v.z - gap * s + a * c, y: 0 };
        if (this.blocked(dest, 0.49, 0, null, false)) continue;
        // A landing point on the far side of a pole or planter isn't an exit.
        if (
          [0.33, 0.66].some((t) =>
            this.obstacle({ x: mix(v.x, dest.x, t), z: mix(v.z, dest.z, t) }, 0.32, 0, false, v),
          )
        )
          continue;
        this.transition = transfer(this, v, dest);
        const entrance = this.routine.arrival
          ? this.clock.site
          : this.pin === this.residence && dist(dest, this.residence) < 20
            ? this.residence
            : null;
        if (entrance) {
          this.transition.exitYaw = Math.atan2(entrance.x - dest.x, entrance.z - dest.z);
          if (this.firstShift.street && !this.firstShift.resolved && entrance === this.shuttle.site)
            this.crossingYaw = this.transition.exitYaw;
        }
        this.mode = 'walk';
        this.look = 0;
        return;
      }
    this.launchAfterParking = false;
    this.message('Move to a clear spot before getting out.');
  }
  hop(dt, input) {
    const hop = this.transition,
      previous = hop.seatTime,
      moving = Math.min(1, Math.abs(input.forward) + Math.abs(input.side)),
      f = clamp((hop.t += dt * (1 + 0.44 * moving)) / hop.duration, 0, 1),
      blend = smooth(f);
    sampleTransfer(hop);
    const u = hop.seatTime;
    if (hop.bike) {
      if ((previous < 0.49 && u >= 0.49) || (previous >= 0.49 && u < 0.49)) this.events.push(['footPeg']);
    } else {
      if ((previous < 0.106 && u >= 0.106) || (previous >= 0.94 && u < 0.94)) this.events.push(['unlatch']);
      if ((previous < 0.94 && u >= 0.94) || (previous >= 0.106 && u < 0.106)) this.events.push(['shutDoor']);
    }
    Object.assign(this.p, {
      x: hop.worldX,
      z: hop.worldZ,
      y: hop.height,
      vx: 0,
      vz: 0,
      vy: 0,
    });
    this.yaw = normal(hop.yaw + turn(hop.yaw, hop.exitYaw ?? hop.v.yaw) * blend);
    if (f >= 1) {
      this.transition = null;
      // The driver's hip is behind the axle midpoint. The driving
      // simulation and a saved vehicle both use the midpoint.
      this.p.x = hop.to.x;
      this.p.z = hop.to.z;
      this.p.y = 0;
      if (hop.board) this.pool.boarded();
      this.dirty = true;
      if (this.launchAfterParking) {
        this.launchAfterParking = false;
        this.launch();
      }
    }
  }
  launch() {
    if (this.floor > this.p.y + 0.01) {
      this.message('Step clear of the doorway to fly.');
      return;
    }
    this.mode = 'air';
    this.landing = false;
    this.look = this.roof = this.steer = 0;
    this.takeoff = Math.min(149, this.p.y + 8);
    this.p.vy = 6;
    this.events.push(['jump']);
  }
  rideContact(body, v) {
    const wall = sceneryContact(body);
    if (wall) return wall;
    const unit = this.patrol?.chase?.unit;
    if (unit && unit !== v) {
      const hit = contact(body, footprint(unit));
      if (hit) return hit;
    }
    for (const o of this.vehicles) {
      if (o === v) continue;
      const hit = contact(body, footprint(o));
      if (hit) return hit;
    }
    for (const o of this.traffic) {
      if (Math.abs(o.x - body.x) > 8 || Math.abs(o.z - body.z) > 8) continue;
      const hit = contact(body, footprint(o));
      if (hit) {
        hit.traffic = o;
        return hit;
      }
    }
    return null;
  }
  rideBlocked(p, v) {
    return !!this.rideContact(footprint(v, p), v);
  }
  blocked(p, r, y, v, door) {
    if (v) return this.rideBlocked(p, v);
    return !!this.obstacle(p, r, y, door);
  }
  obstacle(p, r, y, door, ignore = null) {
    if (!within(p, r + 0.12)) return coast;
    for (const o of solid) {
      if (y + 0.001 >= o.h || !touches(p, r, o)) continue;
      if (o.door && door && o.door === this.residence && !homeCollision(p, r, o.door)) continue;
      if (door && o.site && o.end === undefined && atEntrance(p, o.site) && p.z <= o.site.z + 0.3) continue;
      return o;
    }
    if (y < 1.62) for (const o of this.vehicles) if (o !== ignore && closeToCar(p, o, r)) return o;
    if (y < 3.5)
      for (const o of this.traffic) {
        if (y >= roofline(o) || Math.abs(o.x - p.x) > 8 || Math.abs(o.z - p.z) > 8) continue;
        if (closeToCar(p, o, r)) return o;
      }
    return null;
  }
  move(dt) {
    if (dt <= 0) return;
    const p = this.p,
      walking = this.mode === 'walk';
    const y = walking ? (this.roof ?? 0) : p.y;
    const door = walking && y < 1.8;
    const next = { x: p.x + p.vx * dt, z: p.z + p.vz * dt };
    let hit = this.obstacle(next, 0.48, y, door);
    if (hit && walking && hit !== coast && !hit.door) {
      slide(next, 0.48, hit);
      hit = this.obstacle(next, 0.48, y, door);
    }
    if (hit) {
      // In a tight corner, keep any clear axis without clipping a second
      // object. Homes use their own interior plan and doorway checks.
      for (const axis of ['x', 'z']) {
        const previous = p[axis];
        p[axis] += p['v' + axis] * dt;
        if (this.obstacle(p, 0.48, y, door)) {
          p[axis] = previous;
          p['v' + axis] = 0;
        }
      }
    } else {
      p.vx = (next.x - p.x) / dt;
      p.vz = (next.z - p.z) / dt;
      p.x = next.x;
      p.z = next.z;
    }
    if (walking) {
      const b = towers.find((b) => atEntrance(p, b) && p.z >= b.z && p.z <= b.z + 0.28 && y < 1.8);
      if (b) this.enter(b);
    }
  }
  walk(dt, i) {
    const p = this.p,
      inside = this.atHome;
    if (i.action && this.pool.atCar && !(this.pool.atVenue && this.pool.stage === 'venue')) {
      if (this.clock.drinks) return this.pool.returnRide();
      return this.board(this.car);
    }
    if (i.action && this.after.place) {
      if (this.pin === this.after.place && !this.pool.atVenue) this.pin = null;
      this.events.push(['venue']);
      return;
    }
    if (i.action && this.routine.next) {
      this.routine.start();
      return;
    }
    if (inside && i.action && !this.job) {
      this.parkAtHome();
      return;
    }
    if (this.porchDoor === home && !this.wallet.home && i.action) {
      this.events.push(['property']);
      return;
    }
    if (i.fly && !inside) {
      this.launch();
      return;
    }
    if (i.action && this.story.recall) {
      if (!this.story.valet()) this.message('The bay is occupied. Try again when it clears.');
      else if (this.near === this.story.vehicle) this.board(this.near);
      return;
    }
    if (i.action && this.near) {
      if (this.routine.driveway && this.routine.takeRide(this.near.type)) return;
      return this.board(this.near);
    }
    const top = this.roof ?? 0;
    if ((i.action || i.jump) && p.y === top) {
      p.vy = 7.1;
      this.events.push(['jump']);
    }
    // A passing bus can push a straight walk sideways. Keep the first
    // crosswalk lined up with the glass doors until the player takes over.
    if (this.crossingYaw != null) {
      const gate = this.shuttle.site;
      const delta = turn(this.yaw, Math.atan2(gate.x - p.x, gate.z - p.z));
      if (
        i.turn ||
        i.side ||
        i.forward < 0 ||
        !this.routine.arrival ||
        this.pin !== gate ||
        Math.abs(turn(this.yaw, this.crossingYaw)) > 0.02 ||
        Math.abs(delta) > 0.83 ||
        dist(p, gate) < 1.4
      )
        this.crossingYaw = null;
      else if (i.forward > 0)
        this.crossingYaw = this.yaw = normal(this.yaw + delta * (1 - Math.exp(-6 * dt)));
    }
    this.yaw = inside ? facing(this.residence) : normal(this.yaw + i.turn * dt * 2.3);
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    const pace = (inside ? 3.7 : i.boost ? 10.85 : 6.85) / Math.max(1, Math.hypot(i.side, i.forward)),
      k = 1 - Math.exp(-dt * 16);
    p.vx = mix(p.vx, pace * (i.side * c + i.forward * s), k);
    p.vz = mix(p.vz, pace * (i.forward * c - i.side * s), k);
    p.y = Math.max(top, p.y + p.vy * dt);
    p.vy = p.y > top ? p.vy - 21 * dt : 0;
    this.move(dt);
    if (inside && !this.atHome) this.routine.depart();
    if (!inside && this.atHome) {
      this.yaw = facing(this.residence);
      this.look = this.pitch = 0;
      if (this.pin === this.residence) this.pin = null;
      this.events.push(['hello']);
      this.dirty = true;
    }
    if (this.roof && this.floor < this.roof) {
      this.roof = 0;
      this.mode = 'air';
      this.takeoff = 0;
      this.landing = false;
      this.events.push(['jump']);
    }
  }
  drive(dt, i) {
    const chase = this.patrol.chase;
    if (!chase && this.story.drive(dt, i)) return;
    const { ride: v, p } = this,
      bike = v === this.bike;
    if (chase) {
      if (i.action) chase.pulling = true;
    } else if (i.action || i.fly) {
      this.parking = true;
      this.launchAfterParking = !!i.fly;
    }
    const stopping = this.parking || !!chase?.pulling;
    const gas = stopping ? 0 : i.forward;
    const reversing = gas * this.speed < 0;
    const turbo = (this.turbo = !!((i.up || i.boost) && gas > 0 && street(p)));
    this.braking = reversing || stopping;
    const kit = tune[this.wallet.level[v.type]];
    // Ease off at the first marked bay. Steering, reversing and boost are
    // always under player control, including if they drive right past it.
    const bay =
      this.firstShift.street &&
      !this.firstShift.resolved &&
      this.routine.active &&
      !turbo &&
      gas > 0 &&
      !chase &&
      this.clock.site === this.shuttle.site &&
      this.routine.parkingSpot;
    const approach =
      bay &&
      dist(p, bay) < 15 &&
      Math.abs(i.side) < 0.3 &&
      (bay.x - p.x) * Math.sin(v.yaw) + (bay.z - p.z) * Math.cos(v.yaw) > -2;
    const limit =
      gas < 0
        ? 10
        : approach
          ? Math.max(3, dist(p, bay) * 0.9)
          : !street(p)
            ? 11
            : (turbo ? (bike ? 42 : 39) : bike ? 30 : 28) * kit.speed;
    const accel = stopping
      ? this.pool.braking(43)
      : reversing
        ? 31
        : !gas
          ? 8.7
          : Math.abs(this.speed) > limit
            ? 22
            : turbo
              ? 20
              : bike
                ? 16
                : 13;
    const power = this.braking ? kit.brake : gas > 0 && this.speed < limit ? kit.accel : 1;
    this.speed = stepTo(this.speed, gas * limit, dt * accel * power);
    if (this.parking && Math.abs(this.speed) < 0.1) {
      if (!this.launchAfterParking && this.pool.stop()) return;
      return this.dismount();
    }
    this.steer = mix(this.steer, i.side, 1 - Math.exp(-12 * dt));
    const angleRate = (kit.grip * (bike ? 2.28 : 1.98)) / (1 + Math.abs(this.speed) * 0.024);
    const yaw = normal(v.yaw + this.steer * angleRate * dt * (this.speed < -0.1 ? -1 : 1));
    if (Math.abs(this.speed) > 4 && !this.job && this.clock.pending) this.clock.today.route = this.mode;
    const rearEnd = this.moveRide(dt, yaw);
    this.patrol.drive(dt, gas, rearEnd);
  }
  moveRide(dt, yaw) {
    if (dt <= 0) return;
    const { p, ride: v } = this;
    const body = footprint(v, { x: p.x, z: p.z, yaw });
    body.x += body.s * this.speed * dt;
    body.z += body.c * this.speed * dt;
    // Resolve translation and steering together. Push only the touching
    // corner clear so a glancing scrape keeps its motion along the wall.
    let rearEnd = false;
    let hit = this.rideContact(body, v),
      impact = 0;
    for (let n = 0; hit && n < 4; n++) {
      const approach = -(body.s * hit.x + body.c * hit.z);
      // Only a hard hit from behind in the same lane counts. A vehicle
      // crossing our path, reversing or a nudge while parking never does.
      if (
        hit.traffic &&
        approach > 0.93 &&
        Math.cos(hit.traffic.yaw - yaw) > 0.97 &&
        this.speed - (hit.traffic.speed ?? 0) > 18
      )
        rearEnd = true;
      impact = Math.max(impact, Math.sign(this.speed) * approach);
      body.x += hit.x * (hit.depth + 1e-6);
      body.z += hit.z * (hit.depth + 1e-6);
      hit = this.rideContact(body, v);
    }
    // A tight gap can allow forward travel but no room to pivot.
    if (hit && yaw !== v.yaw) return this.moveRide(dt, v.yaw);
    if (hit) {
      p.vx = p.vz = this.speed = 0;
      return;
    }
    p.vx = (body.x - p.x) / dt;
    p.vz = (body.z - p.z) / dt;
    this.yaw = v.yaw = yaw;
    v.roll += dt * (p.vx * body.s + p.vz * body.c);
    v.x = p.x = body.x;
    v.z = p.z = body.z;
    if (impact * Math.abs(this.speed) > 9 && this.bumpTimer <= 0) {
      this.events.push(['hit']);
      this.bumpTimer = 0.8;
    }
    // A grazing contact loses very little speed. Head-on contact stops the ride.
    this.speed *= 1 - Math.min(1, impact) ** 4;
    return rearEnd;
  }
  // If a tree or vehicle is directly underneath, ease sideways toward
  // open pavement before descending. Steering always overrides the assist.
  landingSpot() {
    const p = this.p;
    for (let radius = 1; radius <= 7; radius += 0.5) {
      for (let k = 0; k < 16; k++) {
        const angle = this.yaw + (k * Math.PI) / 8;
        const target = { x: p.x + Math.sin(angle) * radius, z: p.z + Math.cos(angle) * radius };
        if (this.blocked(target, 0.81, 0, null, false)) continue;
        let clear = true;
        for (let n = 1; n < radius; n += 0.5) {
          const q = { x: mix(p.x, target.x, n / radius), z: mix(p.z, target.z, n / radius) };
          if (this.blocked(q, 0.48, p.y, null, false)) {
            clear = false;
            break;
          }
        }
        if (clear) return target;
      }
    }
    return null;
  }
  fly(dt, i) {
    const p = this.p;
    this.turbo = !!i.boost;
    const guided =
      this.story.stage?.flight &&
      !this.job &&
      !this.pin &&
      this.story.week.confirmations < this.story.airGoal;
    if (i.action && guided) {
      this.story.guiding = !this.story.guiding;
      this.landing = false;
      this.takeoff = 0;
    }
    if (!guided || i.fly || i.side || i.up || i.down) this.story.guiding = false;
    const ring = this.story.guiding ? this.story.nextRing : null;
    if (i.fly || (i.action && !guided)) {
      this.landing = !this.landing;
      this.takeoff = 0;
    }
    if (i.down || i.up) {
      this.takeoff = 0;
      this.landing = false;
    }
    if (!this.landing || i.forward || i.side) this.approach = null;
    else if (!this.approach && this.floor > 0 && !volumes.some((o) => p.y >= o.h && touches(p, 0.48, o)))
      this.approach = this.landingSpot();
    if (p.y >= this.takeoff - 0.15) this.takeoff = 0;
    this.steer = mix(this.steer, i.side, 1 - Math.exp(-dt * 9));
    this.yaw = normal(this.yaw + this.steer * dt * 1.92);
    const k = 1 - Math.exp(-dt * 6);
    let speed = (i.boost ? 35 : 19) * i.forward;
    if (Math.abs(speed) > 4 && !this.job && this.clock.pending) this.clock.today.route = 'air';
    if (ring) {
      const heading = Math.atan2(ring.x - p.x, ring.z - p.z);
      const angle = turn(this.yaw, heading);
      this.yaw += clamp(angle, -dt * 3.6, dt * 3.6);
      speed *= Math.max(0, Math.cos(angle)) ** 3;
    }
    const target = this.approach;
    if (target) {
      const gain = Math.min(5, 7 / Math.max(0.01, dist(p, target)));
      p.vx = mix(p.vx, (target.x - p.x) * gain, k);
      p.vz = mix(p.vz, (target.z - p.z) * gain, k);
      if (dist(p, target) < 0.28) this.approach = null;
    } else {
      p.vx = mix(p.vx, speed * Math.sin(this.yaw), k);
      p.vz = mix(p.vz, speed * Math.cos(this.yaw), k);
    }
    this.move(dt);
    const ground = this.floor;
    const vertical = ring
      ? clamp((ring.y - 1 - p.y) * 5, -18, 18)
      : this.approach
        ? 0
        : this.landing
          ? -clamp((p.y - ground) * 3, 2, 23)
          : this.takeoff
            ? clamp((this.takeoff - p.y) * 4, 2, 13)
            : (i.up ? 1 : i.down ? -1 : 0) * (i.boost ? 29 : 16);
    p.vy = mix(p.vy, vertical, 1 - Math.exp(-dt * 9));
    const overhang = volumes.find((o) => p.y < o.h && ground < o.h && touches(p, 0.48, o));
    const ceiling = overhang ? overhang.h - 1.85 : 150;
    p.y = clamp(p.y + p.vy * dt, ground, ceiling);
    if (p.y >= ceiling) p.vy = Math.min(0, p.vy);
    if (!i.down && p.y > ground + 0.12) this.waitLand = false;
    if (p.y <= ground) {
      p.vy = Math.max(p.vy, 0);
      if (this.approach) return;
      if (
        (this.landing || i.down) &&
        ground > 0 &&
        !volumes.some((o) => o.h === ground && touches(p, 0.48, o))
      ) {
        this.landing = false;
        this.takeoff = ground + 2;
        if (!this.waitLand) this.message('Find a clear spot to land.');
        this.waitLand = true;
      } else if ((this.landing || i.down) && !this.takeoff) {
        this.mode = 'walk';
        this.roof = ground;
        this.landing = false;
        this.steer = this.pitch = this.speed = 0;
        this.events.push(['ding']);
        this.dirty = true;
      }
    }
  }
  checkpoint(dt) {
    const { job: j, p } = this;
    if (!j || this.office || this.people.talking) return;
    if (!this.transition) j.elapsed += dt;
    const goal = j.route[j.next];
    if (!goal) return;
    const range = (this.tips & (1 << j.from.id) ? 7 : 5.3) + (j.help ? 1.1 : 0) - (j.leak ? 0.8 : 0);
    if (
      dist(p, goal) < range &&
      (j.from.sky ? this.mode === 'air' && Math.abs(p.y + 1 - goal.y) < 4.4 : p.y < 5)
    ) {
      j.next++;
      this.dirty = true;
      if (j.next === j.route.length) this.message('Walk into ' + j.to.building + ' to deliver.', 'ding');
      else this.events.push(['ding']);
    }
  }
  advanceTraffic(dt) {
    // Keep traffic clear of the driver at the door and of the reserved
    // landing point when stepping back onto the road.
    const pedestrian = this.transition
      ? this.transition.board
        ? this.p
        : this.transition.to
      : this.ride
        ? null
        : this.p;
    const rides = this.vehicles.map((v) => footprint(v));
    // Traffic yields to the actual walkers on either side of the car.
    if (this.pool.animation) for (const r of this.pool.animation.riders) if (r.sit < 0.6) rides.push(r.guard);
    const group = this.pool.arrival;
    if (group && !group.upstairs && !this.office?.ride)
      for (const a of group.walkers) if (a.z < 0) rides.push(a.guard);
    if (this.patrol.chase) rides.push(footprint(this.patrol.chase.unit));
    const { x, z, vx, vz } = this.p;
    const speed = Math.hypot(vx, vz);
    const path =
      !this.transition && !this.story.race && !this.office && this.p.y < 1.7 && speed > 1 && street(this.p)
        ? {
            x,
            z,
            s: vx / speed,
            c: vz / speed,
            width: (this.ride ? this.ride.w / 2 : 0.48) + 0.12,
            reach: Math.min(30, Math.max(24, 1.2 * speed)),
          }
        : null;
    for (const loop of this.loops) loop.step(dt, pedestrian, rides, path);
  }
  step(dt, inputs = {}) {
    if (this.rideTalk.focus) return;
    const i = { forward: 0, side: 0, turn: 0, ...(this.people.current ? {} : inputs) };
    this.time += dt;
    this.gun?.step(dt);
    this.patrol.tick(dt);
    if (this.after.game) {
      this.after.tick(dt);
      return;
    }
    if (this.routine.tick(dt, i)) {
      this.advanceTraffic(dt);
      this.life.step(dt);
      return;
    }
    this.clock.tick(dt);
    if (this.clock.report) return;
    this.bumpTimer -= dt;
    if (this.pool.tick(dt, i)) {
      this.advanceTraffic(dt);
      this.life.step(dt);
      return;
    }
    if (this.office) this.indoor(dt, i);
    else if (this.transition) this.hop(dt, i);
    else if (this.ride) this.drive(dt, i);
    else if (this.mode === 'air') this.fly(dt, i);
    else this.walk(dt, i);
    this.advanceTraffic(dt);
    this.checkpoint(dt);
    this.story.tick(dt);
    this.life.step(dt);
  }
}
