// Where the road splits, as a real place: the lie of the land, everything standing on it, and the car you can take down either way.
// It's measured from where you look at it, in metres: across, up, and on. Night Shift's road goes off to the left, and Just Drive's to the right. No React.
import { GATE, HALF, SPLIT, bend, lean, look, places } from "./night-drive-fork.js";
import { lampPost } from "./night-drive-furniture.js";
import { speck } from "./night-drive-land.js";
import { squares, wide } from "./night-drive-letters.js";
import { Pile, boat, church, home, house, lighthouse } from "./night-drive-standing.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const smooth = (from, to, value) => { const t = clamp((value - from) / (to - from)); return t * t * (3 - 2 * t); };
export const TIDE = -5.2; // how high the water is
export const WALL = 1.9; // metres from the edge of the road to what runs beside it
const BACK = -470; // how far the road behind you goes
const [PLAIN, AFLOAT] = [0, 0.25];
/** Where it's looked at from: as it was painted, with the car a little further on, so all of it's above the dashboard. */
export function lookOn(w, h, high) {
  const v = look(w, h, high);
  const more = v.tall ? 0.9 : 1.15;
  return { ...v, carAt: v.carAt + more, paintAt: v.paintAt + more * 0.5 };
}
const slant = (v, z) => Math.hypot(1, lean(v, z));

/** How far off the road a place is: less than nothing when it's on it. */
export function offRoad(v, x, z) {
  const straight = z < SPLIT + 6 ? Math.abs(x) - HALF : 99;
  return Math.min(straight, Math.abs(Math.abs(x) - bend(v, z)) / slant(v, z) - HALF);
}
/** The same for only the far side of whichever road it is: what stops you going through the wall. */
const beyond = (v, x, z) => (Math.abs(x) - bend(v, z)) / slant(v, z) - HALF;
/** Where the land stops on the near side of the road to the coast. */
const quay = (v, z) => bend(v, z) - HALF * slant(v, z) - 2.2;
const pointOf = (v) => v.spread * (v.tall ? 8 : 7.7) + 14; // the headland: how far across it is
/** How far out into the water a place is, in metres, or how far from it. */
export function outToSea(v, x, z) {
  const open = Math.max(0, z - 112) * 3;
  const shore = Math.min(x - 1.2 - Math.sin(z * 0.3) * 0.8, (quay(v, z) - x) / slant(v, z) + open, z - 33);
  const [a, b] = [(x - pointOf(v)) / 32, (z - 136) / 15];
  return Math.min(shore, (Math.hypot(a, b) - 1) * 15);
}
/** How high the ground is. */
export function groundAt(v, x, z) {
  const sea = outToSea(v, x, z);
  const off = offRoad(v, x, z);
  const [a, b] = [(x - pointOf(v)) / 32, (z - 136) / 15];
  const point = 8.5 * smooth(1, 0.72, Math.hypot(a, b));
  if (sea > 0) return Math.max(-13, -sea * 1.1 - 0.1) + point;
  const town = (16 * Math.exp(-(((x + v.spread * 5.2) / 44) ** 2)) + 3 * Math.exp(-(((x + 14) / 20) ** 2))) * smooth(34, 104, z) * (1 - 0.75 * smooth(170, 420, z));
  const rolling = (1 + Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027)) * 3.4 * smooth(12, 90, off);
  return (town * smooth(2, 16, off) + rolling) * smooth(0, 14, -sea) + point - 0.05 - 0.12 * smooth(1.2, 3, off);
}

/** The ground as a sheet, closer together where you are. */
export function sheetOf(v) {
  const steps = (from, to, near) => {
    const list = [];
    for (let at = near; at > from;) { list.unshift(at); at -= 2.4 + Math.max(0, Math.abs(at - near) - 50) * 0.1; }
    list.unshift(from);
    for (let at = near + 2.4; at < to; at += 2.4 + Math.max(0, Math.abs(at - near) - 110) * 0.09) list.push(at);
    return [...list, to];
  };
  const [xs, zs] = [steps(-700, 900, 0), steps(-560, 900, 20)];
  const place = zs.flatMap((z) => xs.flatMap((x) => [x, groundAt(v, x, z), z]));
  const wild = zs.flatMap((z) => xs.map((x) => smooth(70, 190, offRoad(v, x, z))));
  const index = [];
  for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < xs.length - 1; i += 1) { const n = j * xs.length + i; index.push(n, n + 1, n + xs.length + 1, n, n + xs.length + 1, n + xs.length); }
  return { place, wild, index, box: [xs[0], xs.at(-1), zs[0], zs.at(-1)] };
}
/** The tar and its verges, laid along each of the roads. Where they meet they lie in the same place. */
export function tarOf(v) {
  const [place, index] = [[], []];
  for (const way of [-1, 1]) {
    const rows = [];
    for (let z = BACK; z < 420; z += z < -20 ? 30 : z < 90 ? 1.5 : 6) rows.push(z);
    rows.forEach((z, n) => {
      const [c, turn] = [way * bend(v, z), Math.atan(way * lean(v, z))];
      for (const side of [-7.2, 0, 7.2]) place.push(c + side * Math.cos(turn), 0, z - side * Math.sin(turn));
      if (!n) return;
      const at = (n - 1) * 3 + (way > 0 ? place.length / 3 - (n + 1) * 3 : 0);
      for (const k of [0, 1]) index.push(at + k, at + k + 1, at + k + 4, at + k, at + k + 4, at + k + 3);
    });
  }
  return { place, index };
}
/** What runs beside the roads: a stone wall on the side with the town, and a white fence on the side with the sea. Each is { place, lay, sort, index }. */
export function edgesOf(v) {
  const [wall, fence] = [0, 1].map(() => ({ place: [], lay: [], sort: [], index: [] }));
  const face = (into, corners, lays, sort) => {
    const n = into.place.length / 3;
    corners.forEach((corner) => into.place.push(...corner));
    lays.forEach((lay) => into.lay.push(...lay));
    for (let k = 0; k < 4; k += 1) into.sort.push(...sort);
    into.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  const run = (into, from, across, tall, side) => {
    let along = 0;
    for (let z = from; z < 300; z += 2) {
      const [a, b] = [[across(z), z], [across(z + 2), z + 2]];
      const next = along + Math.hypot(b[0] - a[0], 2);
      const lay = (low, high, how, much) => [[along, low, how, much], [next, low, how, much], [next, high, how, much], [along, high, how, much]];
      const up = ([x, on], y) => [x, y, on];
      if (into === fence) face(fence, [up(a, 0), up(b, 0), up(b, tall), up(a, tall)], lay(0, tall, 1, 1), [1, 1]);
      else {
        const out = ([x, on]) => [x + side * 0.45, on];
        face(wall, [up(a, -0.3), up(b, -0.3), up(b, tall), up(a, tall)], lay(-0.3, tall, tall, 1), [1, 0.8]);
        face(wall, [up(a, tall), up(b, tall), up(out(b), tall), up(out(a), tall)], lay(0, 0.45, 9, 1.5), [1, 0.8]);
        face(wall, [up(out(a), tall), up(out(b), tall), up(out(b), -1.6), up(out(a), -1.6)], [[along, tall, 9, 0.8], [next, tall, 9, 0.8], [next, -1.6, 9, 0.8], [along, -1.6, 9, 0.8]], [1, 0.8]);
      }
      along = next;
    }
  };
  const outer = (way) => (z) => way * (bend(v, z) + (HALF + WALL) * slant(v, z));
  run(wall, BACK, outer(-1), 0.95, -1);
  run(fence, BACK, outer(1), 1.17);
  run(fence, 31, (z) => quay(v, z) + 1.2, 1.17);
  run(wall, 38, (z) => -(bend(v, z) - (HALF + WALL) * slant(v, z)), 0.95, 1);
  return { wall, fence };
}

/** The squares of the two signs, for a surface that lights them, and what they hang on. Each corner is { place, lay, sort }: where on its square, and which sort of light it is. */
function signsOn(p, v) {
  const [one, base] = [v.one, 6.1];
  const top = base + 16.6 * one;
  const half = 13.5 * one + (v.tall ? 0.55 : 0.95);
  const squaresOf = { place: [], lay: [], sort: [] };
  const flat = (l, r, low, high, on, kind, seed = 0) => {
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      squaresOf.place.push(x ? r : l, y ? high : low, on);
      squaresOf.lay.push(x, y);
      squaresOf.sort.push(kind, seed);
    }
  };
  const words = (list, x, kind, on, grow = 0) => list.forEach((word, row) => {
    const left = x - (wide(word) * one) / 2;
    const head = top - 0.1 - row * one * 8;
    squares(word, (u, q) => flat(left + u * one - grow, left + (u + 1) * one + grow, head - (q + 1) * one - grow, head - q * one + grow, on, kind, u + row * 31));
  });
  p.stand(0, 0, 0, 0);
  const iron = (l, r, low, high, tone, near = GATE - 0.1, far = GATE + 0.1) => p.box([l, r], [low, high], [near, far], PLAIN, tone);
  { // lit letters on an iron frame, over the road to town
    const x = -v.spread;
    for (const a of [x - half, x + half]) {
      iron(a - 0.17, a + 0.17, 0, top + 0.3, 0.16, GATE - 0.17, GATE + 0.17);
      iron(a - 0.45, a + 0.45, 0, 0.8, 0.4, GATE - 0.45, GATE + 0.45);
      p.rod([a, 0.6, GATE + 3.2], [a, base + 8 * one, GATE], 0.07, PLAIN, 0.16, { sides: 6 });
    }
    for (const y of [top + 0.16, base + 7.9 * one, base + 0.1]) iron(x - half, x + half, y - 0.16, y, 0.18);
    for (let k = 1; k < 10; k += 1) iron(x - half + (k * half) / 5 - 0.03, x - half + (k * half) / 5 + 0.03, top - 16 * one, top, 0.14, GATE, GATE + 0.06);
    words(["NIGHT", "SHIFT"], x, 0, GATE - 0.13, one * 0.14);
    words(["NIGHT", "SHIFT"], x, 1, GATE - 0.2);
  }
  { // a painted board on two posts, over the road to the sea, with a lamp on each arm over it
    const x = v.spread;
    const low = top + 0.55 - (15 * one + 1.3);
    for (const a of [x - half + 0.68, x + half - 0.62]) iron(a - 0.18, a + 0.18, 0, top + 0.3, 0.5, GATE, GATE + 0.36);
    iron(x - half - 0.1, x + half + 0.1, low - 0.1, top + 0.65, 0.1, GATE - 0.08, GATE);
    flat(x - half, x + half, low, top + 0.55, GATE - 0.1, 2);
    flat(x - half + 0.22, x + half - 0.22, low + 0.22, top + 0.33, GATE - 0.12, 3);
    words(["JUST", "DRIVE"], x, 2, GATE - 0.15);
    for (const a of [x - half * 0.5, x + half * 0.5]) {
      p.rod([a, top + 0.6, GATE], [a, top + 1.1, GATE - 1.1], 0.04, PLAIN, 0.4, { sides: 5 });
      p.box([a - 0.3, a + 0.3], [top + 1, top + 1.16], [GATE - 1.35, GATE - 0.95], PLAIN, 0.45);
    }
  }
  return { squares: squaresOf, middle: [-v.spread, base + 8 * one, GATE - 0.3], board: [v.spread, base + 8 * one, GATE - 1], half };
}

/** Everything standing about: { pile, squares, lights, shines, beacon, growing, middle, half }. `lit` is how many people are still up. */
export function standingAt(v, lit) {
  const p = new Pile();
  const signs = signsOn(p, v);
  const [lights, shines] = [[], []]; // the lamps that light things, and the ones the water gives back
  const on = (z, out) => -(bend(v, z) + HALF * slant(v, z)) - out;
  for (const z of [-46, -20, 6, 23, 34, 47, 62, 80]) {
    const x = on(z, 1.25);
    lampPost(p.stand(x, 0, z, 0), 0, 0);
    lights.push([x, 3.8, z, 0.85]);
  }
  house(p.stand(-13.6, -0.1, 14, -Math.PI / 2), 4, Math.max(0.6, lit));
  lights.push([-12.6, 2.6, 14, 0.4]);
  // The town on its hill. Nobody's window is behind the letters.
  const streets = [];
  const signsAt = places(v);
  const { middle, horizon, reach, up } = v.eye;
  for (let k = 0; k < 1400; k += 1) {
    const [x, z] = [-128 + speck(k, 41) * 124, 56 + speck(k, 42) * 84];
    const y = groundAt(v, x, z);
    const [px, py, s] = [middle + (x * reach) / z, horizon + ((up - y) * reach) / z, reach / z];
    if (offRoad(v, x, z) < 8 || offRoad(v, x + 9, z + 5) < 6 || outToSea(v, x + 10, z) > -5) continue;
    if (signsAt.some((sign) => px + 11 * s > sign.x - 2 && px - 2 * s < sign.x + sign.w + 2 && py - 9 * s < sign.y + sign.sign + 2)) continue;
    if (streets.some(([a, b]) => Math.abs(a - x) < 10.5 && Math.abs(b - z) < 9)) continue;
    streets.push([x, z]);
    home(p.stand(x, y - 0.6, z, (speck(k, 77) - 0.5) * 1.1), 8 + speck(k, 5) * 3, k, lit);
  }
  const [cx, cz] = [-v.spread * 3.6, 124];
  church(p.stand(cx, groundAt(v, cx, cz) - 0.5, cz, 0.2));
  // The light on the end of the headland, and two boats still out.
  const [lx, lz] = [pointOf(v) - 9, 134];
  const ground = groundAt(v, lx, lz);
  const beacon = { x: lx, z: lz, y: ground + lighthouse(p.stand(lx, ground - 0.2, lz, 0.3)) };
  shines.push([beacon.x, beacon.y, beacon.z, 1.5]);
  for (const [x, z, s, n, turned] of [[v.spread * 1.25, 74, 1.1, 1, 0.3], [v.spread * 2.2, 104, 1.2, 2, 2.6], [v.spread * 1.6, 168, 1.2, 3, 0.1]]) {
    if (outToSea(v, x, z) < 4) continue;
    boat(p.stand(x, TIDE - 0.4, z, turned), [0, 0, 0], s, n, AFLOAT, n !== 3);
    shines.push([x, TIDE + 5, z, 0.7]);
  }
  return { pile: p, homes: streets.length, lights, shines, beacon, ...signs, growing: growingAt(v, streets) };
}
function growingAt(v, homes) {
  const list = [];
  const put = (kind, x, z, tall, which, dim = 1) => {
    if (offRoad(v, x, z) < (tall > 3 ? 3.4 : 2.2) || outToSea(v, x, z) > -1) return;
    list.push({ kind, which, x, y: groundAt(v, x, z) - 0.05, z, tall, dim, near: tall > 3 ? 1.5 : 0.6 });
  };
  // Where the two roads part, and between them as far as the water.
  for (let k = 0; k < 34; k += 1) {
    const z = 25.4 + k * 0.42;
    const room = bend(v, z) - HALF * slant(v, z) - 0.9;
    const x = -room + speck(k, 51) * Math.max(0, room * 2);
    if (room > 0.2 && outToSea(v, x, z) < -0.8) list.push({ kind: k === 21 || k === 30 ? "conifer" : k % 5 === 3 ? "flowers" : k % 3 ? "bush" : "grass", which: k, x, y: -0.1, z, tall: k === 21 ? 6.4 : k === 30 ? 5.2 : k % 3 ? 1.3 + speck(k, 52) * 0.8 : 0.9, dim: 1.1, near: 0.6 });
  }
  // Along both roads, and a long way back down the one you came by.
  for (let k = 0; k < 190; k += 1) for (const way of [-1, 1]) {
    const z = BACK + 20 + k * 3.35;
    const out = (bend(v, z) + HALF * slant(v, z)) * way;
    const far = 3 + speck(k, 71 + way) * 24;
    const x = out + way * far * slant(v, z);
    if (way < 0 && x > -22 && z > 5 && z < 24) continue; // somebody's house
    const big = (way > 0 || z < 30) && speck(k, 74 + way) > (way < 0 ? 0.45 : 0.72);
    put(big ? (speck(k, 75 + way) > 0.66 ? "conifer" : "broadleaf") : "bush", x, z, big ? 5.5 + speck(k, 72) * 4 : 1.5 + speck(k, 73) * 1.5, k + 5 + way, 0.8);
  }
  for (let k = 0; k < 260; k += 1) for (const way of [-1, 1]) {
    const z = -60 + k * 0.62;
    put(speck(k, 33 + way) > 0.86 ? "flowers" : "grass", way * (bend(v, z) + (HALF + 1.5 + speck(k, 31 + way) * 2.6) * slant(v, z)), z, 0.4 + speck(k, 32) * 0.4, k, 0.95);
  }
  // And in among the houses, never in front of a window.
  for (let k = 0; k < 90; k += 1) {
    const [x, z] = [-130 + speck(k, 61) * 124, 50 + speck(k, 62) * 110];
    if (homes.every(([a, b]) => b < z - 1 || Math.abs(a + 5 - x) > 9)) put("broadleaf", x, z, 4.5 + speck(k, 63) * 3, k, 0.75);
  }
  return list;
}

// ---- the car, which you can take down either of them
const [FROM, TOP, DECEL] = [19, 11.5, 6.4]; // how far back you come from, how fast, and how hard you brake
const [QUICK, MOST] = [16 / 3600, 19 / 60]; // setting off down the way you've picked
const THERE = 84; // steps down it before the next room's there
const [GAS, BRAKE, ROLLING, FAST] = [7 / 3600, 12 / 3600, 0.4 / 3600, 17 / 60]; // driving it yourself
const [WENT, LONG] = [GATE + 5, 2.6]; // how far on you've chosen, and metres from axle to axle
/** When things come on once the place is there to be seen, in sixtieths of a second. */
export const COMES = Object.freeze({ lamps: 8, sky: 20, letters: 54, board: 96, done: 130 });

/** Where the car is and what it's doing. `arriving` has it still coming up the road. */
export const createCarAt = (v, arriving) => ({ x: 0, z: v.carAt - (arriving ? FROM : 0), yaw: 0, speed: arriving ? TOP / 60 : 0, wheel: 0, roll: 0, pitch: 0, chase: arriving ? 1 : 0, look: 0, lean: 0, since: arriving ? 0 : COMES.done, tick: 0, gone: 0, coming: arriving, driven: false });

/**
 * Everything a sixtieth of a second later. `hands` is { gas, brake, steer } as you're doing it, `side` the way you're pointing at and `going` the way you've picked, each -1, 0 or 1.
 * Gives back the way you've gone, once you have.
 */
export function stepCar(car, v, { gas = 0, brake = 0, steer = 0 } = {}, side = 0, going = 0) {
  car.tick += 1;
  car.since += 1;
  const before = car.speed;
  car.lean = Math.abs(car.lean - side) < 0.02 ? side : car.lean + (side - car.lean) * 0.13;
  if (going) {
    car.coming = false;
    car.gone += 1;
    car.speed = Math.min(MOST, Math.max(0, car.speed) + QUICK);
    // It's steered at a place a little further down the road.
    const on = car.z + 5 + car.speed * 40;
    const want = Math.atan2(going * bend(v, on) - car.x, on - car.z);
    const turn = want - car.yaw;
    car.wheel += (clamp(Math.atan2(Math.sin(turn), Math.cos(turn)) * 2.2, -0.6, 0.6) - car.wheel) * 0.22;
  } else if (gas || brake || car.driven) {
    if (gas || brake) [car.driven, car.coming] = [true, false];
    const braking = brake && car.speed > 0.01;
    car.speed += gas * GAS * (1 - clamp(car.speed / FAST)) - brake * (braking ? BRAKE : GAS * 0.7);
    car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), ROLLING + Math.abs(car.speed) * 0.004);
    car.speed = Math.max(-5 / 60, car.speed);
    car.wheel += (steer * 0.58 / (1 + Math.abs(car.speed) * 4.4) - car.wheel) * 0.14;
  } else if (car.coming) {
    const left = v.carAt - car.z;
    car.speed = Math.min(TOP / 60, Math.sqrt(Math.max(0, 2 * DECEL * left)) / 60 + 0.0006);
    if (left <= car.speed + 0.002) [car.z, car.speed, car.coming] = [v.carAt, 0, false];
  }
  if (!car.driven && !going && !car.coming) { car.speed = 0; car.wheel += (side * 0.3 - car.wheel) * 0.1; } // at rest the wheels turn the way you're pointing
  car.yaw += (car.speed * Math.tan(car.wheel)) / LONG;
  car.x += Math.sin(car.yaw) * car.speed;
  car.z += Math.cos(car.yaw) * car.speed;
  // Along the wall and the fence, and never through them.
  const over = beyond(v, car.x, car.z) - (WALL - 0.95);
  if (over > 0) {
    const way = Math.sign(car.x);
    car.x -= way * over * slant(v, car.z);
    const along = Math.atan(way * lean(v, car.z)) + (Math.cos(car.yaw) < 0 ? Math.PI : 0);
    const turn = along - car.yaw;
    car.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.12;
    car.speed *= 0.975;
  }
  if (car.z < BACK + 110) car.z += 200.2; // the road behind you is the same all the way
  const turning = car.speed * car.speed * Math.tan(car.wheel) * 60;
  car.roll += (clamp(turning * 0.12, -0.06, 0.06) - car.roll) * 0.1;
  car.pitch += (clamp((car.speed - before) * 9, -0.03, 0.03) - car.pitch) * 0.1;
  // Looking from high up behind it while it's stopped, and from behind the car once it's moving.
  const near = car.coming ? smooth(0, FROM * 0.9, v.carAt - car.z) : car.driven || going ? 1 : 0;
  car.chase += (near - car.chase) * (car.coming ? 0.2 : 0.045);
  const turn = car.yaw - car.look;
  car.look += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.085;
  if (going) return car.gone >= THERE ? going : 0;
  return car.driven && car.z > WENT && Math.cos(car.yaw) > 0 ? (car.x < 0 ? -1 : 1) : 0;
}
/** Whether it's stopped where the signs are in front of you, to be pressed. */
export const atRest = (car, v) => !car.driven && !car.gone && Math.abs(car.z - v.carAt) < 4;
/** How far under the water the ground is, as a sheet to look it up on: { data, wide, deep, at }. A dot is (metres under + 3) / 14. */
export function depthsOf(v) {
  const [wide, deep, step, left, near] = [160, 128, 6, -60, 20];
  const data = new Uint8Array(wide * deep);
  for (let j = 0; j < deep; j += 1) for (let i = 0; i < wide; i += 1) data[j * wide + i] = clamp((TIDE - groundAt(v, left + i * step, near + j * step) + 3) / 14) * 255;
  return { data, wide, deep, at: [left - step / 2, near - step / 2, wide * step, deep * step] };
}
