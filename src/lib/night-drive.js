// How a car drives in Night Drive: weight, tyres, slides and walls, sixty steps a second.
// Everything is measured along the road: `at` metres on, `across` metres right of the middle,
// and `facing`, how far the car is turned from the way the road goes. No React.
import { worldOf } from "./night-drive-sky.js";
import { holdOn, rollOn } from "./night-drive-laid.js";
import { HALF_ROAD, LANE, SEG, along, bowAt, edgeAt, findRoad, inBay, inPuddle, markerAt, postOf, slopeAt } from "./night-drive-roads.js";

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
// Hands on the wheel, car by car: how far a key leans it across the road, how soon it answers, and how much its body moves on its springs.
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
const HARD = 6.5; // metres a second into a wall that breaks a lamp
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
  if (Math.abs(drive.across) < edgeAt(road, drive.at, side) - 0.45 - half || speedOf(drive) < 2) return;
  const i = Math.floor((((drive.at % road.length) + road.length) % road.length) / SEG) % road.count;
  const post = postOf(road, i, side);
  if (markerAt(road, i, side) !== "post" || drive.fallen.includes(post)) return;
  drive.fallen.push(post);
  drive.ahead *= 0.96;
  drive.knock = Math.max(drive.knock, 1.6);
  drive.hit = "post";
}

/** Something standing in a lay-by. It doesn't move, so you do. */
function meetThing(drive, { at, out, round }, road, half) {
  const ahead = ((((at - drive.at) % road.length) + road.length * 1.5) % road.length) - road.length / 2;
  const aside = out - drive.across;
  const [long, wide] = [2 + round * 0.4 - Math.abs(ahead), half + round - Math.abs(aside)];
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

/** Coming up against the edge. A steel rail gives, and lets you slide along it; stone doesn't. The end of a lay-by comes in at an angle. */
function meetEdge(drive, road, edge, forward, out) {
  const side = Math.sign(drive.across);
  const which = side > 0 ? 1 : 0;
  drive.across = side * edge;
  const lean = road.wide ? (along(road, road.wide[which], drive.at + 1) - along(road, road.wide[which], drive.at - 1)) / 2 : 0;
  const into = out * side - forward * lean;
  if (into <= 0) return;
  const rail = along(road, road.land[which], drive.at) < -0.35;
  drive.knock = Math.max(drive.knock, into);
  drive.hit = rail ? "rail" : "stone";
  drive.rubbing = drive.hit;
  if (into > HARD * carOf(drive.car).guard * (rail ? 1.5 : 1)) drive.lamps[which] = false;
  const kept = forward * (1 - clamp(into * (rail ? 0.025 : 0.06), rail ? 0.004 : 0.011, 0.6));
  const back = side * (kept * lean - into * 0.3);
  const wall = side * Math.atan(lean);
  drive.facing = wall + (drive.facing - wall) * (into > KNOCK ? 0.72 : 0.96);
  if (drive.turning * side > 0) drive.turning *= 0.4; // only what turns it further in: steering away is never held back
  drive.ahead = kept * Math.cos(drive.facing) + back * Math.sin(drive.facing);
  drive.side = -kept * Math.sin(drive.facing) + back * Math.cos(drive.facing);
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

// A steady pair of hands. A key is all or nothing, so on its own it throws a car about. With this, holding a key
// keeps the car turning, round in a curve, for as long as it's held; letting go unwinds the wheel and it comes straight
// again in its own time; and part of a bend is felt for you. It asks no more of the tyres than they have: too fast is still too fast.
const STEADY = 0.92; // how much of the steering is steadied
const FEEL = 0.55; // how much of a bend the car finds by itself: the rest is yours
const [TURNED, PULL, UNWIND] = [1.7, 8.5, 1.15]; // how far a held key turns it, how hard, and how soon it straightens
const PROMPT = 16; // how soon it goes from turning as it is to turning as it should
const SAVING = 1.4; // how much more the tyres hold, at most, just before the edge
const mixed = (by, hands, share) => by + (hands - by) * share;
/** None of it going backwards or crawling, and less once the tail is out or the handbrake's on, so slides are yours. */
function steadyAt(drive, hand, speed) {
  if (hand || drive.ahead < 2) return 0; // `thrown` is seconds left of a slide you asked for
  const out = Math.abs(Math.atan2(drive.side, Math.max(speed, 3)));
  return STEADY * (1 - Math.min(1, drive.thrown)) * clamp((speed - 2) / 5, 0, 1) * clamp(2 - out * 3.4, 0, 1) * clamp(2 - Math.abs(drive.facing) * 2.2, 0, 1);
}
function handsOn(drive, car, road, speed) {
  const goes = drive.facing + Math.atan2(drive.side, Math.max(speed, 3)); // which way it's really going, next to the road
  const [far, soon] = feelOf(drive.car);
  const held = Math.abs(drive.steer);
  const most = clamp((far * TURNED) / Math.max(speed, 8), 0.2, 0.85); // as far round from the way the road goes as it will turn
  const quick = Math.min(1.05, (PULL * far) / 4.4 / Math.max(speed, 6)); // radians a second: tight when it's slow, wide when it's fast
  const into = clamp((goes * Math.sign(drive.steer)) / most, -1, 1); // how much of that it has turned already
  const carve = drive.steer * quick * (into > 0 ? 1 - into ** 3 : 1);
  // The wheel unwinding, when it's let go or turned the other way.
  const unwind = -clamp(goes * soon * UNWIND, -quick * 2.2, quick * 2.2) * (into > 0 ? 1 - held : 1);
  const round = along(road, road.bend, drive.at + speed * 0.12);
  // Let go and nearly half of a bend is yours to find. Turn into it and the car turns with you, all the way round.
  const feel = mixed(FEEL, 1.1, clamp(drive.steer * Math.sign(round) * 1.6, 0, 1));
  const bend = round * feel + drive.steer * 0.004;
  const turn = bend * speed + carve + unwind; // radians a second it should be turning
  const holds = (car.grip * drive.world.grip * GRAVITY * 0.95 * holdOn(laidAt(road, drive.at), car, drive.world)) / Math.max(speed, 3);
  const wanted = clamp(turn, -holds, holds);
  // The front wheels turn as far as that takes: past the way the car's going, by as much as the tyres have to slip to pull it round.
  // Never past where they'd let go.
  const base = Math.max(speed, 3);
  const grip = car.grip * holdOf(car, drive.world) * GRAVITY * drive.world.gravity * holdOn(laidAt(road, drive.at), car, drive.world);
  const pull = wanted * base + ((wanted - drive.turning) * PROMPT * car.swing) / (car.weight * car.front);
  return Math.atan2(drive.side + car.front * drive.turning, base) + slipFor(clamp(pull / grip, -0.97, 0.97), car.bite);
}

/** What the road's made of here. Only roads from the Road Maker are ever anything but tar. */
export const laidAt = (road, at) => road.laid?.[Math.floor((((at % road.length) + road.length) % road.length) / 4)] ?? "tar";

/** How the road holds this car. Tyres made for it get some of their hold back on snow and ice. */
export const holdOf = (car, { grip }) => (grip < 1 ? grip + (1 - grip) * car.sure : grip);

function move(drive, car, road, { gas, brake, hand }, dt) {
  const { world } = drive;
  const gravity = GRAVITY * world.gravity;
  const { weight, front, rear } = car;
  const speed = Math.abs(drive.ahead);
  const bay = inBay(road, drive.at, drive.across);
  const rough = !bay && Math.abs(drive.across) > HALF_ROAD + 0.2;
  drive.surface = rough ? "grass" : world.puddles && inPuddle(road, drive.at, drive.across) ? "puddle" : "road";
  const laid = rough ? "tar" : bay ? "gravel" : laidAt(road, drive.at);
  if (laid !== "tar" && drive.surface === "road") drive.surface = laid;
  drive.weight = clamp(1 + (drive.ahead ** 2 * bowAt(road, drive.at)) / gravity, 0.4, 1.5);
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

  // How much it's going out towards the edge while you steer away from it, from 0 to 1. The engine eases off, to let the tyres turn it.
  const saving = !hand && drive.steer * drive.across < 0 && (drive.facing + drift) * drive.across > 0 ? clamp(Math.abs(drive.steer * (drive.facing + drift)) * 9, 0, 1) * steady : 0;
  const push = (drive.shifting > 0 ? 0.25 : 1) * (1 - saving);
  let force = gas * push * Math.min(car.pull * Math.min(1, bite + 0.12) * weight, car.power / Math.max(speed, 4));
  const stopping = Math.min(1, brake + (hand ? 0.35 : 0)) * car.brakes * bite * weight * Math.min(1, kept + 0.25);
  if (drive.ahead > 0.3) force -= stopping;
  else if (brake) force -= Math.min(car.pull * 0.5 * weight, 3000) * (drive.reversing > 0.25 && drive.ahead > -5 ? 1 : 0);
  const rolling = (rough ? 3750 * (1 - car.rough) : 150 + rollOn(laid)) * Math.min(1, speed) * Math.sign(drive.ahead);
  force -= rolling + car.drag * drive.ahead * speed;
  // Turned into a bend and still running wide, the front tyres scrub: a car that's a bit too quick slows into it and comes round. Much too quick, and only the brakes will do.
  const round = along(road, road.bend, drive.at);
  const asked = (Math.abs(round) * speed * speed) / (car.grip * holds * gravity); // what the bend asks of the tyres: at 1, all they have
  if (asked > 0.6 && drive.steer * round > 0) {
    const wide = clamp((2 - drive.across * Math.sign(round)) / 2, 0, 1);
    force -= weight * (1 - 0.85 * clamp((asked - 1) / 0.4, 0, 1)) * Math.min(9, (asked - 0.6) * car.grip * holds * gravity * 3) * Math.abs(drive.steer) * wide;
  }
  force -= weight * gravity * slopeAt(road, drive.at) * Math.cos(drive.facing) * (speed < 0.4 && !gas ? 0 : 1);

  // The weight goes forward when you brake and back when you pull away, a moment after you do it.
  drive.load += (clamp(-force / weight / 9, -0.6, 1) - drive.load) * Math.min(1, dt * 7);
  const [nose, back] = [1 + 0.12 * drive.load, 1 - 0.12 * drive.load];
  // Sideways: what each pair of tyres holds. Braking and the handbrake loosen the back, and so does a boot of power.
  const base = Math.max(speed, 3);
  // In the last few metres a car that's trying to come back is held a little better than it would be, unless it came in much too fast.
  const room = edgeAt(road, drive.at, drive.across) - car.half - Math.abs(drive.across);
  const saved = 1 + SAVING * saving * clamp((1.1 - asked) / 0.25, 0, 1) * clamp(1.25 - room / 4, 0, 1);
  const slipFront = Math.atan2(drive.side + front * drive.turning, base) - drive.wheel * Math.sign(drive.ahead || 1);
  const slipRear = Math.atan2(drive.side - rear * drive.turning, base);
  const share = weight / (front + rear);
  const loose = (1 - 0.12 * brake * Math.min(1, speed / 12)) * (1 - car.tail * gas * Math.min(1, 14 / base) * (1 - 0.7 * steady)) * (hand && speed > 4 ? 0.42 : 1);
  const holdFront = -hold(slipFront, car.bite) * grip * saved * share * rear * nose;
  const holdRear = -hold(slipRear, car.bite) * grip * saved * share * front * loose * 1.06 * back;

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

  const forward = drive.ahead * Math.cos(drive.facing) - drive.side * Math.sin(drive.facing);
  const out = drive.ahead * Math.sin(drive.facing) + drive.side * Math.cos(drive.facing);
  const bend = along(road, road.bend, drive.at);
  const on = (forward / Math.max(0.3, 1 - drive.across * bend)) * dt;
  drive.at += on;
  drive.travelled += Math.max(0, on);
  drive.across += out * dt;
  drive.facing += drive.turning * dt - bend * on;
  if (Math.abs(drive.facing) > 1.25) {
    drive.facing = Math.sign(drive.facing) * 1.25;
    drive.turning *= 0.5;
  }
  meetPost(drive, road, car.half);
  if (road.solid) for (const thing of road.solid) meetThing(drive, thing, road, car.half);
  const edge = edgeAt(road, drive.at, drive.across) - car.half;
  if (Math.abs(drive.across) <= edge) return;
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
  drive.steer = toward(drive.steer, input.steer, STEP * (back ? 6.5 : 3.6));
  drive.reversing = input.brake && drive.ahead < 0.4 ? drive.reversing + STEP : 0;
  drive.thrown = input.hand ? 1.2 : Math.max(0, drive.thrown - STEP);
  drive.braking = input.brake > 0 || Boolean(input.hand);
  const lap = Math.floor(drive.at / road.length);
  for (let half = 0; half < HALVES; half += 1) move(drive, car, road, input, STEP / HALVES);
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
