// The car on its springs: four tyres on the ground, and a body that dips, squats, leans and rises over them.
// What the springs press down with is what the tyres have to hold with, so what you see is what you feel. No React.
import { HALF_ROAD, SEG, bowAt, isMade } from "./night-drive-roads.js";

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const toward = (value, goal, most) => value + clamp(goal - value, -most, most);

/** Which roads are driven like this: all seven, and any that somebody's made. */
export const isRidden = (id) => /^(hill|coast|town|forest|airfield|mast|straight)(-back)?$/.test(id) || isMade(id);
/** How far the nose is in front of the middle of the car, in metres. */
export const NOSE = 1.95;

// How uneven the ground is, in metres, and how long its waves are. Tar is nearly flat, and grass isn't.
const ROUGH = { road: 0.0035, puddle: 0.0035, gravel: 0.011, cobbles: 0.009, pavement: 0.006, dirt: 0.018, grass: 0.032 };
const [STIFF, SETTLES] = [180, 11.5]; // the springs of the plainest car, and what stops them bouncing
const [FRONT, SIDE] = [1.15, 0.7]; // metres from the middle to a wheel
const JOINT = 0.028; // the step where a bridge meets the road

export const createRide = () => ({ up: 0, rising: 0, pitch: 0, pitching: 0, roll: 0, rolling: 0, gas: 0, brake: 0, near: 0, spin: 0, leaning: false, before: null, swung: 0, spot: null });

/** Whether there are flagstones either side here, and not grass: all the way round the town, and along any street on a road somebody's made. */
export const hasPavement = (road, at) => (road.made ? !road.tangled && road.beside[Math.floor((((at % road.length) + road.length) % road.length) / SEG) % road.count] === "street" : road.beside[0] === "street");
const STEP_UP = 0.05; // how much of a kerb gets past the tyres to the springs, in metres

const waveAt = (at, across) => Math.sin(at * 1.31 + across * 0.9) * 0.45 + Math.sin(at * 2.17 - across * 1.7 + 1.3) * 0.35 + Math.sin(at * 0.53 + across * 0.31 + 4.1) * 0.6;
/** How high the ground is here, next to the road as it's drawn. It's always the same at the same place. */
function bumpAt(road, at, across, much) {
  const wave = waveAt(at, across);
  const i = Math.floor((((at % road.length) + road.length) % road.length) / SEG);
  const on = road.beside[i] === "bridge";
  const near = (((at % SEG) + SEG) % SEG) / SEG;
  const joins = on !== (road.beside[(i + 1) % road.count] === "bridge") ? Math.max(0, 1 - Math.abs(near - 0.88) * 8) : 0;
  const kerb = hasPavement(road, at) && Math.abs(across) > HALF_ROAD + 0.1 ? STEP_UP : 0;
  return wave * much + joins * JOINT + kerb;
}

/** Your feet: a pedal takes a moment to go down, and less to come up. */
export function press(ride, { gas, brake }, dt) {
  ride.gas = toward(ride.gas, gas, dt * (gas > ride.gas ? 14 : 16));
  ride.brake = toward(ride.brake, brake, dt * (brake > ride.brake ? 7 : 14));
}

/** The body goes on by `dt` seconds. `push` and `pull` are how hard the tyres shove it forward and to the right, in metres a second a second. */
export function sway(ride, drive, road, { soft, push, pull, gravity }, dt) {
  const much = ROUGH[drive.surface] ?? ROUGH.road;
  const [sin, cos] = [Math.sin(drive.facing), Math.cos(drive.facing)];
  // Out in the open, it's the place on the map that's uneven, whichever bit of road is nearest.
  const { spot } = ride;
  const [turnS, turnC] = spot ? [Math.sin(spot.way), Math.cos(spot.way)] : [0, 0];
  const wheel = spot ? (ahead, right) => waveAt(spot.x + ahead * turnS + right * turnC, spot.z + ahead * turnC - right * turnS) * much : (ahead, right) => bumpAt(road, drive.at + ahead * cos - right * sin, drive.across + ahead * sin + right * cos, much);
  const [a, b, c, d] = [wheel(FRONT, -SIDE), wheel(FRONT, SIDE), wheel(-FRONT, -SIDE), wheel(-FRONT, SIDE)];
  const now = [(a + b + c + d) / 4, (a + b - c - d) / (4 * FRONT), (b + d - a - c) / (4 * SIDE)];
  const was = ride.before ?? now;
  ride.before = now;
  const [stiff, settles] = [STIFF / soft, SETTLES / Math.sqrt(soft)];
  // Up and down: a dip in the road squashes the springs, and over a crest they let go.
  const lift = -stiff * (ride.up - now[0]) - settles * (ride.rising - (now[0] - was[0]) / dt);
  ride.rising += (lift - drive.ahead ** 2 * (spot && Math.abs(drive.across) > 12 ? 0 : bowAt(road, drive.at)) * cos * cos) * dt;
  ride.up = clamp(ride.up + ride.rising * dt, -0.13, 0.13);
  if (Math.abs(ride.up) === 0.13) ride.rising *= 0.5; // as far as they go
  // Nose and tail, and side to side.
  const nose = clamp(push * 0.0052 * soft, -0.08, 0.06);
  ride.pitching += (-stiff * (ride.pitch - nose - now[1]) - settles * (ride.pitching - (now[1] - was[1]) / dt)) * dt;
  ride.pitch += ride.pitching * dt;
  const lean = clamp(-pull * 0.0085 * soft, -0.15, 0.15);
  ride.rolling += (-stiff * (ride.roll - lean - now[2]) - settles * (ride.rolling - (now[2] - was[2]) / dt)) * dt;
  ride.roll += ride.rolling * dt;
  drive.weight = clamp(1 + lift / gravity, 0.45, 1.5);
}

/** What the camera shows of it. With reduced motion the car stays level, and drives just the same. */
export function showRide(camera, { ride }, still) {
  Object.assign(camera, still ? { roll: 0, pitch: 0, heave: 0 } : { roll: ride.roll, pitch: ride.pitch, heave: ride.up });
}

/** How hard the engine pushes at these revs, next to its best: it's flat low down, and runs out at the top. */
export const engineAt = (revs) => 1 - 0.9 * (clamp(revs, 0.14, 1.1) - 0.78) ** 2;
/** What the engine holds back with once you let go, in metres a second a second. More in a low gear. */
export const holdsBack = (revs, speed) => (0.25 + 0.85 * clamp(revs, 0, 1)) * Math.min(1, speed / 5);

/** How far a car reaches across the road when it's turned, in metres from its middle. */
export const reachOf = (half, facing) => half * Math.abs(Math.cos(facing)) + NOSE * Math.abs(Math.sin(facing));
