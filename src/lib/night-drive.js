// How a car drives in Night Drive: weight, tyres, slides and walls, sixty steps a second.
// Everything is measured along the road: `at` metres on, `across` metres right of the middle,
// and `facing`, how far the car is turned from the way the road goes. No React.
import { astray, hardAt, hasField, meetsField, roadFrom, spotOf } from "./night-drive-field.js";
import { onSlabs } from "./night-drive-airfield.js";
import { worldOf } from "./night-drive-sky.js";
import { holdOn, rollOn } from "./night-drive-laid.js";
import { hasPavement, createRide, engineAt, holdsBack, isRidden, press, reachOf, sway } from "./night-drive-ride.js";
import { HALF_ROAD, LANE, SEG, VERGE, along, bowAt, edgeAt, findRoad, inBay, inPuddle, markerAt, postOf, slopeAt } from "./night-drive-roads.js";
import { hasPeak } from "./night-drive-peak.js";
import { deepAt, hasWoods, meetsTree } from "./night-drive-woods.js";

const STEP = 1 / 60;
const HALVES = 2; // each step is worked out in two
const GRAVITY = 9.81;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const toward = (value, goal, most) => value + clamp(goal - value, -most, most);

// What makes one car unlike another. Lengths in metres, weight in kilograms. `tail` is how easily
// power loosens the back; `rough` and `wet` are what it keeps of its grip on grass and in standing
// water; `eye` is how high you sit, `tall` how high it is, and `voice` how its engine sounds.
const make = (id, name, kind, about, parts) => Object.freeze({
  id, name, kind, about, tail: 0.16, rough: 0.6, wet: 0.5, eye: 1.16, tall: 1.42, voice: 1,
  // These are the same for all six, and are for cars from the Garage to change.
  loud: 1, sure: 0, wing: 0, beam: 1, spread: 1, row: 0, guard: 1, snub: false, ...parts,
});
export const CARS = Object.freeze(Object.fromEntries([
  make("wren", "The Wren", "Small and light", "Honest. It tells you before it lets go.", {
    weight: 880, front: 1.02, rear: 1.13, swing: 1080, power: 96_000, pull: 6.3, brakes: 10.2, drag: 0.62,
    grip: 1.24, bite: 8.5, lock: 0.58, gears: [13, 21, 30, 40, 54], half: 0.78,
  }),
  make("alderman", "The Alderman", "Big and old", "Slow to turn and slow to stop, but nothing knocks it about.", {
    weight: 1650, front: 1.38, rear: 1.5, swing: 3000, power: 168_000, pull: 5.6, brakes: 8.6, drag: 0.8,
    grip: 1.17, bite: 7.2, lock: 0.52, gears: [14, 24, 35, 47, 60], half: 0.9, eye: 1.2, tall: 1.46, tail: 0.13, voice: 0.72,
  }),
  make("magpie", "The Magpie", "Fast and wild", "The quickest here. Be gentle with the pedal coming out of a bend.", {
    weight: 1040, front: 1.2, rear: 1.18, swing: 1500, power: 178_000, pull: 8.4, brakes: 11.4, drag: 0.55,
    grip: 1.27, bite: 9.4, lock: 0.56, gears: [17, 27, 38, 51, 66], half: 0.86, eye: 1.02, tall: 1.2, tail: 0.3, wet: 0.42, voice: 1.22,
  }),
  make("parcel", "The Parcel", "A bakery van", "Tall, steady and in no hurry. You see over the walls.", {
    weight: 1300, front: 1.2, rear: 1.35, swing: 2100, power: 88_000, pull: 5.4, brakes: 9.4, drag: 1.02,
    grip: 1.13, bite: 7.6, lock: 0.62, gears: [11, 18, 27, 37, 48], half: 0.86, eye: 1.62, tall: 2.12, tail: 0.08, voice: 0.84, snub: true,
  }),
  make("badger", "The Badger", "Built for rallies", "At home on wet grass, where the others give up.", {
    weight: 1080, front: 1.12, rear: 1.2, swing: 1420, power: 128_000, pull: 7.4, brakes: 10.6, drag: 0.72,
    grip: 1.22, bite: 8, lock: 0.64, gears: [13, 21, 30, 41, 53], half: 0.84, eye: 1.2, tall: 1.44, tail: 0.24, rough: 0.92, wet: 0.82, voice: 1.1,
  }),
  make("cab", "The Night Cab", "The last taxi home", "Turns in its own length, and knows this road.", {
    weight: 1420, front: 1.22, rear: 1.42, swing: 2050, power: 116_000, pull: 5.8, brakes: 10.2, drag: 0.74,
    grip: 1.23, bite: 8.6, lock: 0.7, gears: [12, 20, 30, 41, 53], half: 0.86, eye: 1.28, tall: 1.6, tail: 0.1, voice: 0.8,
  }),
].map((car) => [car.id, car])));
// Hands on the wheel, car by car: how hard a held key turns it, how soon it answers, and how much its body moves on its springs.
const FEELS = Object.freeze({ wren: [4.4, 4.2, 1], alderman: [3.1, 2.3, 1.7], magpie: [5.4, 5.6, 0.45], parcel: [3.1, 2.7, 1.9], badger: [4.7, 4.3, 1.35], cab: [4, 3.2, 1.45] });
/** The same for a car from the Garage, from the parts in it: sharp tyres and a light body answer sooner, and a tall or heavy one leans. */
function feelFrom({ bite, weight, tall, plan }) {
  const soon = clamp(2.6 + (bite - 7.2) * 1.25 + (1100 - weight) / 700, 2.2, 5.8);
  const stance = { low: -0.3, stilts: 0.35 }[plan?.height] ?? 0;
  const [sooner, softer] = { soft: [-0.8, 1.6], firm: [0.9, 0.55] }[plan?.springs] ?? [0, 1];
  const answers = clamp(soon + sooner, 1.9, 6.4);
  return [clamp(3.1 + (answers - 2.3) * 0.7, 2.8, 5.9), answers, clamp((0.7 + (tall - 1.2) * 1.2 + (weight - 900) / 1600 + stance) * softer, 0.25, 3)];
}
export const feelOf = (car) => (typeof car === "string" ? FEELS[car] : feelFrom(car));
export const CAR_LIST = Object.freeze(Object.values(CARS));
/** One of the six by its id, or a car from the Garage as it is. */
export const carOf = (car) => (typeof car === "string" ? CARS[car] : car);

const LOOSE = 0.07; // radians of slide before the car starts to steer into it for you
const CLIMBS = 4.6; // metres a second a second it can always find to pull away with
const HARD = 6.5; // metres a second into a wall that breaks a lamp
const ROUND = 0.02; // and by itself, when it's pushed at a slant
const NUDGE = 0.03; // radians the front slides round, each time it touches
export const KNOCK = 1.2; // and what can be felt

/** A car waiting to set off. `at` is how far round the road it stands, and `world` how the road holds. */
export function createDrive(roadId = "hill", car = "wren", at = 0, world = worldOf()) {
  return {
    road: roadId, car, world, // `car` is one of the six by its id, or one from the Garage
    at, across: LANE, facing: 0, // on the right of the line, by the last houses
    ahead: 0, side: 0, turning: 0, // metres and radians a second, from the driver's seat
    steer: 0, wheel: 0, gear: 0, revs: 0.14, shifting: 0, reversing: 0, thrown: 0,
    slide: 0, spray: 0, surface: "road", weight: 1, braking: false, knock: 0,
    hit: null, rubbing: null, // what the knock was against, and what it's scraping along: "rail", "stone", "post", "thing" or "car"
    lamps: [true, true], // left, right
    load: 0, // how far the weight has gone forward, on its springs: below 0 is back
    ride: isRidden(roadId) ? createRide() : null, // its springs and your feet, on the roads that have them
    fallen: [], // the posts you've knocked over: see postOf
    turn: null, asking: 0, // turning round in the road: see night-drive-turn.js
    time: 0, laps: 0, last: null, travelled: 0, moved: false, ticks: 0,
  };
}
export const speedOf = (drive) => Math.hypot(drive.ahead, drive.side);
export const milesAnHour = (drive) => Math.round(speedOf(drive) * 2.237);

// A tyre: holds more the more it slips, up to a point, then lets go gently.
const hold = (slip, bite) => Math.sin(1.5 * Math.atan(bite * slip));
/** And the other way about: how much it has to slip to hold by this much. */
const slipFor = (share, bite) => Math.tan(Math.asin(share) / 1.5) / bite;

function shift(drive, car, gas) {
  const speed = Math.abs(drive.ahead);
  if (drive.shifting > 0) drive.shifting = Math.max(0, drive.shifting - STEP);
  else if (speed > car.gears[drive.gear] * 0.95 && drive.gear < car.gears.length - 1) {
    drive.gear += 1;
    drive.shifting = 0.16;
  } else if (drive.gear > 0 && speed < car.gears[drive.gear - 1] * 0.7) drive.gear -= 1;
  const goal = Math.max(0.14 + gas * 0.1, speed / car.gears[drive.gear]);
  drive.revs += (Math.min(goal, 1) - drive.revs) * 0.22;
}

/** A post by the edge gives way. It costs you a little, and stays down. */
function meetPost(drive, road, half) {
  const side = Math.sign(drive.across);
  if (Math.abs(drive.across) < HALF_ROAD + VERGE - 0.45 - half || speedOf(drive) < 2) return;
  const i = Math.floor((((drive.at % road.length) + road.length) % road.length) / SEG) % road.count;
  const post = postOf(road, i, side);
  if (markerAt(road, i, side) !== "post" || drive.fallen.includes(post)) return;
  drive.fallen.push(post);
  drive.ahead *= 0.96;
  drive.knock = Math.max(drive.knock, 1.6);
  drive.hit = "post";
}

/** Something standing in a lay-by. It doesn't move, so you do. */
function meetThing(drive, { at, out, round, long: reach }, road, half) {
  const ahead = ((((at - drive.at) % road.length) + road.length * 1.5) % road.length) - road.length / 2;
  const aside = out - drive.across;
  const [long, wide] = [(drive.ride && reach ? reach : 2 + round * 0.4) - Math.abs(ahead), half + round - Math.abs(aside)];
  if (long <= 0 || wide <= 0) return;
  if (long < wide) {
    drive.at -= Math.sign(ahead) * long;
    if (drive.ahead * ahead <= 0) return;
    if (ahead > 0 && drive.ahead < 1) drive.across += drive.steer * 0.012; // nose to it and steering away: it slides off, and never sticks
    drive.knock = Math.max(drive.knock, Math.abs(drive.ahead));
    drive.hit = "thing";
    if (ahead > 0 && drive.ahead > HARD * carOf(drive.car).guard) drive.lamps[aside > 0 ? 1 : 0] = false;
    drive.ahead *= -0.15;
  } else {
    drive.across -= Math.sign(aside) * wide;
    if (drive.side * aside > 0) {
      drive.knock = Math.max(drive.knock, Math.abs(drive.side));
      drive.hit = "thing";
      drive.side *= -0.2;
    }
    drive.facing *= 0.96;
  }
}

/** Something solid, and where it catches the car decides what happens: square on it stops you, and by a corner it swings you round. */
function shoveOff(drive, car, { ahead, side, at, beside }, hard) {
  const arm = at * side - beside * ahead;
  const into = -(drive.ahead * ahead + drive.side * side + drive.turning * arm);
  if (into > 0) {
    const shove = (into * 1.12) / (1 / car.weight + arm ** 2 / car.swing);
    drive.ahead += (shove * ahead) / car.weight;
    drive.side += (shove * side) / car.weight;
    const swing = clamp((shove * arm) / car.swing, -2.6, 2.6);
    drive.turning = clamp(drive.turning + swing, -2.6, 2.6);
    // Brought nearly to a stop, its tyres would hold it straight: but the blow carries the back of it on round.
    if (into > 1.5) drive.ride.swung = swing * clamp(1 - Math.abs(drive.ahead) / 7, 0, 1);
    drive.knock = Math.max(drive.knock, into);
    drive.hit = "thing";
    if (at > 1 && into > hard) drive.lamps[beside > 0 ? 1 : 0] = false;
  }
  // Nose to it and steering away, the front slides round until it's clear.
  return ahead < -0.5 && Math.abs(drive.ahead) < 1.5 && drive.ride.gas > 0 && drive.steer;
}

/** A trunk. It doesn't move, and where it catches the car decides what happens: square on it stops you, and by a corner it swings you round. */
function meetTree(drive, road, car) {
  for (let n = 0; n < 3; n += 1) if (!offTree(drive, road, car)) return; // out of one, it can be up against the next
}
function offTree(drive, road, car) {
  const met = meetsTree(road, drive, car.half);
  if (!met) return false;
  const { deep } = met;
  drive.at += (met.on * deep) / Math.max(0.3, 1 - drive.across * along(road, road.bend, drive.at));
  drive.across += met.out * deep;
  if (shoveOff(drive, car, met, HARD * car.guard)) {
    drive.facing += drive.steer * NUDGE;
    drive.at -= Math.sin(drive.facing) * drive.steer * 0.012;
    drive.across += Math.cos(drive.facing) * drive.steer * 0.012;
  }
  return true;
}

/**
 * Out on the airfield there's no edge. The car goes where it goes on the map, and the nearest bit of road only says whereabouts that is.
 * What's solid there stops it, and nothing else does.
 */
function roam(drive, road, car, dt) {
  const { ride } = drive;
  const was = spotOf(road, drive);
  let { x, z, way } = was;
  const [sin, cos] = [Math.sin(way), Math.cos(way)];
  x += (drive.ahead * sin + drive.side * cos) * dt;
  z += (drive.ahead * cos - drive.side * sin) * dt;
  way += (drive.turning + ride.swung) * dt;
  ride.swung = Math.abs(ride.swung) < 0.05 ? 0 : ride.swung * (1 - dt * 4.5);
  if (drive.ahead > 0) drive.travelled += drive.ahead * dt;
  for (let n = 0; n < 4; n += 1) { // out of one thing, it can be up against the next
    const met = meetsField(road, { x, z, way }, car.half, drive.fallen, topple);
    if (!met) break;
    x += met.dx * met.deep;
    z += met.dz * met.deep;
    if (shoveOff(drive, car, met, HARD * car.guard)) {
      way += drive.steer * NUDGE;
      x += Math.cos(way) * drive.steer * 0.012;
      z -= Math.sin(way) * drive.steer * 0.012;
    }
  }
  // Wedged between two of them, it stops where it was before.
  if (meetsField(road, { x, z, way }, car.half, drive.fallen)?.deep > 0.02 && !(meetsField(road, was, car.half, drive.fallen)?.deep > 0.02)) {
    ({ x, z, way } = was);
    drive.ahead = drive.side = drive.turning = ride.swung = 0;
  }
  /** An empty drum goes over, and costs you next to nothing. */
  function topple({ id }) {
    drive.fallen.push(id);
    drive.ahead *= 0.97;
    drive.knock = Math.max(drive.knock, Math.min(1.6, Math.hypot(drive.ahead, drive.side)));
    drive.hit = "post";
  }
  const found = roadFrom(road, x, z, drive.at);
  drive.at = found.at;
  drive.across = found.across;
  const facing = way - found.h;
  drive.facing = facing - Math.round((facing - drive.facing) / (Math.PI * 2)) * Math.PI * 2;
  ride.spot = { x, z, way };
}

/** Coming up against the edge. A steel rail gives, and lets you slide along it; stone doesn't. The end of a lay-by comes in at an angle. */
function meetEdge(drive, road, edge, forward, out) {
  const side = Math.sign(drive.across);
  const which = side > 0 ? 1 : 0;
  drive.across = side * Math.min(Math.abs(drive.across), edge);
  const lean = road.wide ? (along(road, road.wide[which], drive.at + 1) - along(road, road.wide[which], drive.at - 1)) / 2 : 0;
  const into = out * side - forward * lean;
  if (into <= 0) return;
  const rail = along(road, road.land[which], drive.at) < -0.35;
  drive.knock = Math.max(drive.knock, into);
  const soft = road.beside[Math.floor((((drive.at % road.length) + road.length) % road.length) / SEG) % road.count] === "field"; // rope, tyres and empty drums: they stop you, and break nothing
  drive.hit = rail ? "rail" : soft || along(road, road.give[which], drive.at) > 0 ? "thing" : "stone";
  drive.rubbing = drive.hit;
  if (!soft && into > HARD * carOf(drive.car).guard * (rail ? 1.5 : 1)) drive.lamps[which] = false;
  // Along it, steel lets you go by and stone holds you back.
  const kept = drive.ride ? toward(forward * (1 - clamp(into * (rail ? 0.025 : 0.06), 0, 0.6)), 0, (((rail ? 0.4 : 1) + (rail ? 1.5 : 4) * Math.abs(Math.sin(drive.facing))) * STEP) / HALVES)
    : forward * (1 - clamp(into * (rail ? 0.025 : 0.06), rail ? 0.004 : 0.011, 0.6));
  const back = side * (kept * lean - into * (drive.ride && into < KNOCK ? 0 : 0.3));
  // At a slant the nose is knocked round a little, along what it's met. Head on it only stops you.
  const wall = side * Math.atan(lean) + (Math.abs(drive.facing) > Math.PI / 2 ? Math.sign(drive.facing) * Math.PI : 0);
  const slant = drive.facing - wall;
  // Pushed at a wall from an angle, the nose slides along it. Square on, it stops there.
  if (drive.ride && drive.ahead > 0 && drive.ride.gas > 0) drive.facing -= Math.sign(slant) * Math.min(Math.abs(slant), Math.max(0, Math.cos(slant)) * ROUND * drive.ride.gas * clamp(1 - drive.ahead / 8, 0, 1));
  if (Math.abs(slant) < 0.8) drive.facing = wall + slant * (into > KNOCK ? 0.8 : 0.985);
  // Nose to it and steering away, the front slides round until it's clear: you never have to back out unless you'd like to.
  if (drive.ahead > 0 && drive.ahead < 4 && -side * Math.cos(drive.facing) * drive.steer > -0.3) drive.facing += drive.steer * NUDGE;
  if (drive.turning * side > 0) drive.turning *= 0.4; // only what turns it further in: steering away is never held back
  drive.ahead = kept * Math.cos(drive.facing) + back * Math.sin(drive.facing);
  drive.side = -kept * Math.sin(drive.facing) + back * Math.cos(drive.facing);
  if (drive.ride && into < KNOCK && drive.ahead > 0) [drive.ahead, drive.side] = [Math.abs(kept), 0]; // leaning on it, it rolls along and round
}

/** Another car, `gap` metres ahead and `aside` metres to the right, is touching this one. Both give way. */
export function hitCar(drive, other, gap, aside, long) {
  const theirs = other.way * other.speed;
  const into = Math.abs(drive.ahead - theirs);
  const beside = Math.abs(gap) < long * 0.72 && Math.abs(drive.ahead - theirs) < 12;
  drive.knock = Math.max(drive.knock, beside ? Math.min(2, into) : into);
  drive.hit = "car";
  if (beside) {
    // Door to door: pushed apart.
    drive.side -= Math.sign(aside) * 1.4;
    drive.across -= Math.sign(aside) * 0.06;
    return;
  }
  if (into > HARD * carOf(drive.car).guard && gap > 0) drive.lamps[aside > 0 ? 1 : 0] = false;
  drive.at -= Math.sign(gap) * Math.min(0.6, long - Math.abs(gap));
  drive.ahead = gap > 0 ? theirs * 0.7 - into * 0.12 : Math.max(drive.ahead, theirs + 0.5);
  drive.turning += Math.sign(aside || 1) * Math.min(1, into * 0.04);
  other.speed *= 0.4;
}

// The wheel is yours. A key is all or nothing, so holding one winds the wheel on and letting go brings it back to the middle, but
// the car goes on the way it's pointing. Nothing here knows where the road goes: not in a bend, not at the edge, and not once you're off it.
const STEADY = 0.94; // how much of the steering is worked out from how fast it should turn, and not only from how far the wheels are over
const [TIGHTEST, FINE] = [1.3, 1.35]; // radians a second at walking pace, and how much gentler the first of the wheel is than the last
const SCRUB = 2.6; // metres a second lost each second with the wheel right over
const PROMPT = 40; // how soon it goes from turning as it is to turning as it should: you stop, and it stops
const mixed = (by, hands, share) => by + (hands - by) * share;
/** None of it going backwards or crawling, and less once the tail is out or the handbrake's on, so slides are yours. */
function steadyAt(drive, hand, speed) {
  if (hand || drive.ahead < 2) return 0; // `thrown` is seconds left of a slide you asked for
  const out = Math.abs(Math.atan2(drive.side, Math.max(speed, 3)));
  return STEADY * (1 - Math.min(1, drive.thrown)) * clamp((speed - 2) / 5, 0, 1) * clamp(2 - out * 3.4, 0, 1);
}
/** Radians a second with the wheel right over, at this speed: tight when it's slow, wide when it's fast, and nearly all the tyres have. */
const fullLock = (drive, speed) => Math.min(TIGHTEST, (6.6 + feelOf(drive.car)[0]) / Math.max(speed, 5));
/** How far over the wheel has to be, from -1 to 1, to turn by this many radians a second. For anyone who isn't you. */
export function wheelFor(drive, turn) {
  const share = clamp(turn / fullLock(drive, Math.abs(drive.ahead)), -1, 1);
  return Math.sign(share) * Math.abs(share) ** (1 / FINE);
}
function handsOn(drive, car, road, speed) {
  const base = Math.max(speed, 3);
  const grip = car.grip * holdOf(car, drive.world) * GRAVITY * drive.world.gravity * holdOn(laidAt(road, drive.at), car, drive.world);
  const holds = (grip * 0.95) / base;
  const wanted = clamp(Math.sign(drive.steer) * Math.abs(drive.steer) ** FINE * fullLock(drive, speed), -holds, holds); // radians a second it should be turning
  // The front wheels turn as far as that takes: past the way the car's going, by as much as the tyres have to slip to pull it round.
  // Never past where they'd let go.
  const back = -hold(Math.atan2(drive.side - car.rear * drive.turning, base), car.bite) * grip * 1.06; // what the back tyres are doing, so the nose stays where you leave it while they settle
  const pull = back + ((wanted - drive.turning) * PROMPT * car.swing) / (car.weight * car.front);
  return Math.atan2(drive.side + car.front * drive.turning, base) + slipFor(clamp(pull / grip, -0.97, 0.97), car.bite);
}

/** What the road's made of here. Only roads from the Road Maker are ever anything but tar. */
export const laidAt = (road, at) => road.laid?.[Math.floor((((at % road.length) + road.length) % road.length) / 4)] ?? "tar";

/** How the road holds this car. Tyres made for it get some of their hold back on snow and ice. */
export const holdOf = (car, { grip }) => (grip < 1 ? grip + (1 - grip) * car.sure : grip);

const STEEPER = 1.4; // how much more a mountain pulls at you than the slope of it would: it works the car on the way up, and the brakes on the way down
function move(drive, car, road, input, dt) {
  const { world, ride } = drive;
  if (ride) press(ride, input, dt);
  const { gas, brake } = ride ?? input;
  const { hand } = input;
  const gravity = GRAVITY * world.gravity;
  const { weight, front, rear } = car;
  const speed = Math.abs(drive.ahead);
  const open = Boolean(ride) && hasField(road);
  const bay = !open && inBay(road, drive.at, drive.across);
  const strayed = open ? astray(drive.across) : 0; // what the road does is nothing to you out there
  if (open && !ride.spot) ride.spot = spotOf(road, drive);
  const beyond = open ? !hardAt(road, ride.spot.x, ride.spot.z, drive.across) : !bay && Math.abs(drive.across) > HALF_ROAD + 0.2 && !onSlabs(road, drive.at, drive.across);
  const flags = beyond && Boolean(ride) && hasPavement(road, drive.at); // flagstones, up a kerb: as good to drive on as the road
  const rough = beyond && !flags;
  drive.surface = rough ? "grass" : flags ? "pavement" : world.puddles && inPuddle(road, drive.at, drive.across) ? "puddle" : "road";
  const laid = rough ? "tar" : bay ? "gravel" : laidAt(road, drive.at);
  if (laid !== "tar" && drive.surface === "road") drive.surface = laid;
  if (!ride) drive.weight = clamp(1 + (drive.ahead ** 2 * bowAt(road, drive.at)) / gravity, 0.4, 1.5);
  const kept = ({ puddle: car.wet, grass: car.rough }[drive.surface] ?? 1) * holdOn(laid, car, world);
  const holds = holdOf(car, world);
  const grip = car.grip * holds * kept * drive.weight * gravity * (1 + car.wing * Math.min(1, (speed / 48) ** 2));
  // What the tyres can put down or stop with, on ice and on the Moon.
  const bite = clamp(holds * world.gravity, 0.3, 1.15);

  // The quicker it goes, the less the wheels turn. Once the tail is out they turn into the slide by themselves.
  const drift = Math.atan2(drive.side, Math.max(speed, 3));
  const help = Math.sign(drift) * Math.max(0, Math.abs(drift) - LOOSE) * 0.62 * Math.sign(drive.ahead || 1);
  const by = (drive.steer * car.lock) / (1 + speed * 0.062 + (speed / 34) ** 2);
  const steady = steadyAt(drive, hand, speed);
  drive.wheel = clamp(mixed(by, handsOn(drive, car, road, speed), steady) + help, -0.7, 0.7);

  const push = drive.shifting > 0 ? 0.25 : 1;
  let force = gas * push * Math.min(car.pull * Math.min(1, bite + 0.12) * weight, car.power / Math.max(speed, 4));
  let stopping = Math.min(1, brake + (hand ? 0.35 : 0)) * car.brakes * bite * weight * Math.min(1, kept + 0.25);
  if (ride) {
    // The tyres can only push or stop with what they're holding, so grass, snow and standing water all take longer.
    const [wants, most] = [Math.min(car.pull, (car.power * engineAt(drive.revs)) / Math.max(speed, 4) / weight), Math.max(grip * 0.6, CLIMBS * Math.min(1, world.gravity))]; // never so little that it can't get off a snowy verge uphill
    force = gas * push * Math.min(wants, most) * weight;
    ride.spin = clamp((wants / most - 1) * 2, 0, 1) * gas * push;
    stopping = Math.min(1, brake + (hand ? 0.35 : 0)) * Math.min(car.brakes * Math.min(1.1, holds * kept), grip * 0.9) * weight;
    force -= Math.sign(drive.ahead) * (1 - gas) * holdsBack(drive.revs, speed) * Math.min(1, holds) * weight;
  }
  if (drive.ahead > 0.3) force -= stopping;
  else if (brake) force -= Math.min(car.pull * 0.5 * weight, 3000) * (drive.reversing > 0.25 && drive.ahead > -5 ? 1 : 0);
  const rolling = (rough ? (ride ? weight * 5.3 : 3750) * (1 - car.rough) : 150 + rollOn(laid)) * Math.min(1, speed) * Math.sign(drive.ahead);
  force -= rolling + car.drag * drive.ahead * speed;
  // Turned hard at speed the front tyres scrub, wherever you are, and it slows a little.
  force -= weight * SCRUB * steady * drive.steer ** 2 * clamp((speed - 8) / 10, 0, 1) * Math.min(1, holds);
  const shoved = force / weight;
  force -= weight * gravity * slopeAt(road, drive.at) * (ride && hasPeak(road) ? STEEPER : 1) * (1 - strayed) * Math.cos(drive.facing) * (speed < 0.4 && !gas ? 0 : 1);

  // The weight goes forward when you brake and back when you pull away, a moment after you do it.
  drive.load += (clamp(-force / weight / 9, -0.6, 1) - drive.load) * Math.min(1, dt * 7);
  const goes = ride ? 0.2 : 0.12; // how much of it
  const [nose, back] = [1 + goes * drive.load, 1 - goes * drive.load];
  // Sideways: what each pair of tyres holds. Braking and the handbrake loosen the back, and so does a boot of power.
  const base = Math.max(speed, 3);
  const slipFront = Math.atan2(drive.side + front * drive.turning, base) - drive.wheel * Math.sign(drive.ahead || 1);
  const slipRear = Math.atan2(drive.side - rear * drive.turning, base);
  const share = weight / (front + rear);
  const loose = (1 - 0.12 * brake * Math.min(1, speed / 12)) * (1 - car.tail * gas * Math.min(1, 14 / base) * (1 - 0.7 * steady)) * (hand && speed > 4 ? 0.42 : 1);
  const busy = ride && speed > 3 ? Math.sqrt(1 - (0.55 * brake) ** 2) : 1; // tyres that are stopping you have less left to turn with
  const holdFront = -hold(slipFront, car.bite) * grip * share * rear * nose * busy;
  const holdRear = -hold(slipRear, car.bite) * grip * share * front * loose * 1.06 * back;

  if (ride) {
    sway(ride, drive, road, { soft: feelOf(drive.car)[2], push: shoved, pull: (holdFront + holdRear) / weight, gravity }, dt);
    // How near the tyres are to letting go. You hear and feel it before they do.
    const asked = Math.max(Math.abs(hold(slipFront, car.bite)), Math.abs(hold(slipRear, car.bite)));
    ride.near += (clamp((asked - 0.7) / 0.25, 0, 1) * Math.min(1, speed / 9) - ride.near) * Math.min(1, dt * 12);
  }

  const spin = (front * holdFront - rear * holdRear - drive.turning * weight * 0.55 - (Math.abs(drift) > 0.85 ? -Math.sign(drift) * 9000 : 0)) / car.swing;
  drive.ahead += (force / weight + drive.turning * drive.side) * dt;
  drive.side += ((holdFront + holdRear) / weight - drive.turning * drive.ahead) * dt;
  drive.turning += spin * dt;
  // Nearly still, a car simply rolls where its wheels point.
  const slow = clamp(1 - speed / 4, 0, 1);
  drive.turning += ((drive.ahead * Math.tan(drive.wheel)) / (front + rear) - drive.turning) * slow;
  drive.side *= 1 - slow;
  if (speed < 0.25 && !gas && !brake) drive.ahead = 0;
  drive.slide = clamp((Math.abs(slipRear) - 0.12) * 4, 0, 1) * Math.min(1, speed / 8);

  if (open) { roam(drive, road, car, dt); return; }
  const forward = drive.ahead * Math.cos(drive.facing) - drive.side * Math.sin(drive.facing);
  const out = drive.ahead * Math.sin(drive.facing) + drive.side * Math.cos(drive.facing);
  const bend = along(road, road.bend, drive.at);
  const on = (forward / Math.max(0.3, 1 - drive.across * bend)) * dt;
  drive.at += on;
  if (drive.ahead > 0) drive.travelled += Math.abs(on);
  drive.across += out * dt;
  drive.facing += drive.turning * dt - bend * on;
  meetPost(drive, road, car.half);
  if (road.solid) for (const thing of road.solid) meetThing(drive, thing, road, car.half);
  const wood = Boolean(ride) && hasWoods(road);
  if (wood) {
    if (ride.swung) {
      drive.facing += ride.swung * dt;
      ride.swung = Math.abs(ride.swung) < 0.05 ? 0 : ride.swung * (1 - dt * 4.5);
    }
    meetTree(drive, road, car);
  }
  const edge = edgeAt(road, drive.at, drive.across) + (wood ? deepAt(road, drive.at, drive.across) : 0) - (ride ? reachOf(car.half, drive.facing) : car.half);
  // Still leaning on it from the last moment, it hasn't let go until there's a gap you could see.
  const leaning = ride?.leaning && drive.ahead > 0 && drive.ahead < 5 ? 0.12 : 0;
  if (ride) ride.leaning = Math.abs(drive.across) > edge - leaning;
  if (Math.abs(drive.across) <= edge - leaning) return;
  meetEdge(drive, road, edge, forward, out);
}

/** One sixtieth of a second. `input`: { steer from -1 to 1, gas and brake from 0 to 1, hand }. Returns true when the line is crossed. */
export function step(drive, input) {
  const car = carOf(drive.car);
  const road = findRoad(drive.road);
  drive.ticks += 1;
  drive.knock = 0;
  drive.hit = drive.rubbing = null;
  if (!drive.moved) {
    if (!input.gas && !input.brake) return false;
    drive.moved = true;
  }
  // Hands take a moment to turn a wheel, and less to let it come back.
  const back = Math.sign(input.steer) !== Math.sign(drive.steer) || Math.abs(input.steer) < Math.abs(drive.steer);
  drive.steer = toward(drive.steer, input.steer, STEP * (back ? 18 : 2 + feelOf(drive.car)[1] * 0.38));
  drive.reversing = input.brake && drive.ahead < 0.4 ? drive.reversing + STEP : 0;
  drive.thrown = input.hand ? 1.2 : Math.max(0, drive.thrown - STEP);
  drive.braking = input.brake > 0 || Boolean(input.hand);
  const lap = Math.floor(drive.at / road.length);
  for (let half = 0; half < HALVES; half += 1) move(drive, car, road, input, STEP / HALVES);
  if (Math.abs(drive.facing) > Math.PI) drive.facing -= Math.sign(drive.facing) * Math.PI * 2; // right round, as often as you like
  shift(drive, car, input.gas);
  drive.spray = clamp(speedOf(drive) / 30, 0, 1) * (drive.surface === "puddle" ? 1.6 : 1);
  drive.time += STEP;
  const now = Math.floor(drive.at / road.length);
  // Only ground not covered before counts, so backing over the line gains nothing.
  if (now <= lap || now <= drive.laps) return false;
  drive.laps = now;
  drive.last = Math.round(drive.time * 1000);
  drive.time = 0;
  drive.lamps = [true, true]; // somebody at the last houses mends them
  return true;
}
