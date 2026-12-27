// The Garage in Just Drive: a car made from parts. Every part shows on the car and changes how it
// drives, all of them are there from the start, and what's made here exists only in Just Drive. No React.
import { createDrive, step } from "./night-drive.js";
import { worldOf } from "./night-drive-sky.js";

export const NIGHT_DRIVE_GARAGE_KEY = "sparetime.night-drive.garage";
export const [MOST_CARS, LONGEST_CAR_NAME] = [12, 16];
export const MOST_EARLIER = 6; // versions kept of each car
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Outlines are [forward, up] in metres, as in night-drive-body.js, before the springs lift them.
const SHAPES = {
  small: {
    name: "Small", weight: 640, front: 1.0, rear: 1.05, drag: 0.58, lock: 0.62, grip: 0, half: 0.74, foot: 0.68, roof: 0.56, axles: [-1.05, 1.0], sits: 0.25,
    lower: [[-1.5, 0.3], [-1.56, 0.52], [-1.52, 0.86], [0.74, 0.88], [1.3, 0.76], [1.5, 0.58], [1.5, 0.3]],
    cabin: [[-1.48, 0.86], [-1.3, 1.4], [0, 1.42], [0.72, 0.88]],
    glass: [[[-1.28, 0.93], [-1.17, 1.33], [-0.48, 1.35], [-0.48, 0.93]], [[-0.36, 0.93], [-0.36, 1.35], [-0.04, 1.35], [0.52, 0.93]]],
    doors: [0.6, -0.42], back: { low: 0.56, high: 0.78, out: 0.18, wide: 0.13 }, lamp: { up: 0.6, out: 0.22 },
  },
  saloon: {
    name: "Saloon", weight: 1060, front: 1.22, rear: 1.3, drag: 0.66, lock: 0.57, grip: 0, half: 0.86, foot: 0.76, roof: 0.6, axles: [-1.3, 1.32], sits: 0.25,
    lower: [[-2.1, 0.3], [-2.16, 0.54], [-2.1, 0.86], [-1.3, 0.9], [0.82, 0.92], [1.95, 0.82], [2.1, 0.6], [2.1, 0.3]],
    cabin: [[-1.5, 0.89], [-1.02, 1.38], [0.1, 1.42], [0.76, 0.91]],
    glass: [[[-1.22, 0.96], [-0.92, 1.32], [-0.4, 1.35], [-0.4, 0.96]], [[-0.3, 0.96], [-0.3, 1.35], [0.04, 1.35], [0.56, 0.96]]],
    doors: [0.68, -0.36, -1.14], back: { low: 0.56, high: 0.8, out: 0.2, wide: 0.15 }, lamp: { up: 0.64, out: 0.24 },
  },
  coupe: {
    name: "Coupe", weight: 900, front: 1.2, rear: 1.22, drag: 0.54, lock: 0.56, grip: 0.02, half: 0.88, foot: 0.74, roof: 0.52, axles: [-1.22, 1.28], sits: 0.19,
    lower: [[-1.95, 0.26], [-2.02, 0.5], [-1.95, 0.82], [-1.1, 0.84], [0.5, 0.8], [1.85, 0.66], [2.02, 0.5], [2.02, 0.26]],
    cabin: [[-1.6, 0.83], [-0.7, 1.2], [-0.1, 1.22], [0.66, 0.79]],
    glass: [[[-0.92, 0.88], [-0.6, 1.14], [-0.14, 1.15], [0.38, 0.88]]],
    doors: [0.46, -0.72], back: { low: 0.56, high: 0.7, out: 0.3, wide: 0.24 }, lamp: { up: 0.54, out: 0.25 },
  },
  estate: {
    name: "Estate", weight: 1140, front: 1.24, rear: 1.36, drag: 0.7, lock: 0.57, grip: -0.01, half: 0.86, foot: 0.77, roof: 0.64, axles: [-1.34, 1.32], sits: 0.25, hatch: true,
    lower: [[-2.2, 0.3], [-2.26, 0.54], [-2.2, 0.9], [0.84, 0.92], [1.95, 0.82], [2.1, 0.6], [2.1, 0.3]],
    cabin: [[-2.16, 0.9], [-1.94, 1.42], [0.1, 1.45], [0.78, 0.91]],
    glass: [[[-2.0, 0.97], [-1.84, 1.35], [-1.3, 1.36], [-1.3, 0.97]], [[-1.2, 0.97], [-1.2, 1.36], [-0.44, 1.38], [-0.44, 0.97]], [[-0.34, 0.97], [-0.34, 1.38], [0.04, 1.38], [0.58, 0.97]]],
    doors: [0.68, -0.39, -1.25], back: { low: 0.58, high: 0.86, out: 0.14, wide: 0.09 }, lamp: { up: 0.64, out: 0.24 },
  },
  van: {
    name: "Van", weight: 1240, front: 1.25, rear: 1.35, drag: 0.98, lock: 0.62, grip: -0.07, half: 0.88, foot: 0.86, roof: 0.78, axles: [-1.35, 1.3], sits: 0.5, hatch: true, blank: true, snub: true,
    lower: [[-2.1, 0.34], [-2.14, 0.6], [-2.1, 1.0], [1.24, 1.0], [1.86, 0.9], [2.0, 0.66], [2.0, 0.34]],
    cabin: [[-2.08, 1.0], [-2.02, 2.04], [0.6, 2.08], [1.26, 1.0]],
    glass: [[[-0.02, 1.08], [-0.02, 1.7], [0.7, 1.7], [1.06, 1.08]]],
    doors: [1.0, -0.1], back: { low: 0.62, high: 0.94, out: 0.1, wide: 0.08 }, lamp: { up: 0.74, out: 0.22 },
  },
  pickup: {
    name: "Pickup", weight: 1220, front: 1.38, rear: 1.45, drag: 0.82, lock: 0.56, grip: -0.03, half: 0.9, foot: 0.82, roof: 0.68, axles: [-1.45, 1.5], sits: 0.28, bed: [-2.18, -0.6],
    lower: [[-2.3, 0.36], [-2.34, 0.6], [-2.3, 1.0], [0.9, 1.0], [2.1, 0.94], [2.3, 0.7], [2.3, 0.36]],
    cabin: [[-0.52, 0.99], [-0.42, 1.58], [0.42, 1.6], [0.98, 0.99]],
    glass: [[[-0.34, 1.07], [-0.32, 1.51], [0.36, 1.52], [0.76, 1.07]]],
    doors: [0.86, -0.4], back: { low: 0.62, high: 0.9, out: 0.12, wide: 0.09 }, lamp: { up: 0.76, out: 0.22 },
  },
};
const ENGINES = {
  small: { name: "Small", power: 48_000, weight: 70, voice: 1.28 },
  middling: { name: "Middling", power: 98_000, weight: 120, voice: 1 },
  big: { name: "Big", power: 175_000, weight: 190, voice: 0.76 },
  enormous: { name: "Enormous", power: 310_000, weight: 320, voice: 0.55 },
  electric: { name: "Electric", power: 150_000, weight: 330, voice: 2.3, pull: 1.2, loud: 0.4 },
};
const DRIVEN = {
  front: { name: "The front", traction: 6.2, tail: 0.03, weight: 0 },
  back: { name: "The back", traction: 8.6, tail: 0.1, weight: 20 },
  all: { name: "All four", traction: 10.6, tail: 0.05, weight: 70, sure: 0.12, rough: 0.05 },
};
// `sure` is how little ice and snow bother it.
const TYRES = {
  road: { name: "Road", size: 0.31, tread: 0.09, grip: 1.24, bite: 8.5, rough: 0.6, wet: 0.5, sure: 0, brakes: 0, drag: 0, weight: 0 },
  wire: { name: "Wire", size: 0.34, tread: 0.06, grip: 1.17, bite: 7.9, rough: 0.55, wet: 0.66, sure: 0.08, brakes: -0.5, drag: -0.04, weight: -15 },
  wide: { name: "Wide", size: 0.32, tread: 0.14, grip: 1.36, bite: 9.6, rough: 0.42, wet: 0.32, sure: -0.12, brakes: 0.9, drag: 0.05, weight: 20 },
  rally: { name: "Rally", size: 0.34, tread: 0.11, grip: 1.19, bite: 8, rough: 0.9, wet: 0.8, sure: 0.38, brakes: 0, drag: 0.03, weight: 15 },
  truck: { name: "Truck", size: 0.5, tread: 0.17, grip: 1.09, bite: 6.8, rough: 0.94, wet: 0.88, sure: 0.42, brakes: -0.9, drag: 0.14, weight: 110, lift: 0.16 },
};
const HEIGHTS = {
  low: { name: "Low", lift: -0.1, grip: 0.05, rough: -0.14, drag: -0.04 },
  usual: { name: "Usual", lift: 0, grip: 0, rough: 0, drag: 0 },
  high: { name: "High", lift: 0.18, grip: -0.06, rough: 0.03, drag: 0.06 },
  stilts: { name: "Very high", lift: 0.42, grip: -0.13, rough: 0.05, drag: 0.14 },
};
// `beam` is how bright they are, `spread` how wide, and `row` lights that reach a long way.
const LIGHTS = {
  round: { name: "Round", beam: 1, spread: 1 },
  square: { name: "Square", beam: 1, spread: 1.35 },
  four: { name: "Four", beam: 1.35, spread: 1.05 },
  row: { name: "A row on top", beam: 0.95, spread: 1, row: 0.85, drag: 0.03 },
};
const BUMPERS = {
  plain: { name: "Plain", weight: 0, guard: 1 },
  chrome: { name: "Chrome", weight: 20, guard: 1.25 },
  bars: { name: "Bars", weight: 45, guard: 2.4 },
};
const PIPES = {
  quiet: { name: "Quiet", power: 0.97, loud: 0.62, voice: 1 },
  twin: { name: "Twin", power: 1.03, loud: 1, voice: 0.96 },
  stacks: { name: "Stacks", power: 1.06, loud: 1.45, voice: 0.88, weight: 25 },
};
const TOPS = {
  nothing: { name: "Nothing", weight: 0, drag: 0 },
  wing: { name: "A wing", weight: 15, drag: 0.1, wing: 0.24 },
  luggage: { name: "Luggage", weight: 130, drag: 0.16, grip: -0.03 },
  canoe: { name: "A canoe", weight: 40, drag: 0.11, grip: -0.01 },
};
const SHADES = { black: { name: "Black", tone: 0.13 }, coal: { name: "Coal", tone: 0.21 }, slate: { name: "Slate", tone: 0.35 }, silver: { name: "Silver", tone: 0.52 }, white: { name: "White", tone: 0.72 } };
const ROOFS = { same: { name: "The same" }, black: { name: "Black", tone: 0.08 }, white: { name: "White", tone: 0.74 } };
const MARKS = { plain: { name: "Plain" }, stripe: { name: "Stripe" }, checks: { name: "Checks" }, number: { name: "A number" } };

const TABLES = { shape: SHAPES, height: HEIGHTS, bumper: BUMPERS, top: TOPS, engine: ENGINES, driven: DRIVEN, pipes: PIPES, tyres: TYRES, lights: LIGHTS, shade: SHADES, roof: ROOFS, mark: MARKS };
const LABELS = { shape: "Body", height: "Height", bumper: "Bumper", top: "On top", engine: "Engine", driven: "It pushes with", pipes: "Exhaust", tyres: "Tyres", lights: "Lights", shade: "Shade", roof: "Roof", mark: "Mark" };
/** The bench: which parts are chosen together. */
export const BENCH = Object.freeze([["body", "Body", ["shape", "height", "bumper", "top"]], ["engine", "Engine", ["engine", "driven", "pipes"]], ["wheels", "Wheels and lights", ["tyres", "lights"]], ["paint", "Paint", ["shade", "roof", "mark"]]]);
/** A part's name and its options, for a row of buttons. */
export const partOf = (part) => ({ label: LABELS[part], options: Object.entries(TABLES[part]).map(([id, { name }]) => [id, name]) });
export const partName = (part, id) => TABLES[part][id].name;

const FIRST = Object.freeze({ shape: "saloon", height: "usual", bumper: "plain", top: "nothing", engine: "middling", driven: "back", pipes: "quiet", tyres: "road", lights: "round", shade: "slate", roof: "same", mark: "plain", number: 7 });
const isNumber = (value) => Number.isInteger(value) && value >= 1 && value <= 99;
/** A plan with anything missing or damaged put right. */
export const parsePlan = (saved) => Object.fromEntries(Object.entries(FIRST).map(([part, usual]) => {
  const id = saved?.[part];
  if (part === "number") return [part, isNumber(id) ? id : usual];
  return [part, typeof id === "string" && Object.hasOwn(TABLES[part], id) ? id : usual];
}));
/** One of each, by chance. */
export const anyPlan = (chance = Math.random) => ({
  ...Object.fromEntries(Object.entries(TABLES).map(([part, table]) => [part, Object.keys(table)[Math.floor(chance() * Object.keys(table).length)]])),
  number: 1 + Math.floor(chance() * 99),
});

/** The car a plan makes, in the same numbers as the six: see CARS in night-drive.js and BODIES in night-drive-body.js. */
export function buildCar({ id, name, plan }) {
  const [shape, height, bumper, top] = [SHAPES[plan.shape], HEIGHTS[plan.height], BUMPERS[plan.bumper], TOPS[plan.top]];
  const [engine, driven, pipes, tyres, lights] = [ENGINES[plan.engine], DRIVEN[plan.driven], PIPES[plan.pipes], TYRES[plan.tyres], LIGHTS[plan.lights]];
  const electric = plan.engine === "electric";
  const parts = [shape, engine, driven, tyres, bumper, top, electric ? {} : pipes];
  const weight = parts.reduce((sum, { weight: part = 0 }) => sum + part, 0);
  const power = engine.power * (electric ? 1 : pipes.power);
  const push = power / weight;
  const drag = [shape, tyres, height, top, lights].reduce((sum, { drag: part = 0 }) => sum + part, 0);
  const fastest = Math.cbrt(power / drag);
  const lift = height.lift + (tyres.lift ?? 0);
  const { front, rear, foot, roof, half } = shape;
  const raise = (points) => points.map(([forward, up]) => [forward, up + lift]);
  const tallest = Math.max(...shape.cabin.map(([, up]) => up)) + lift;
  return {
    id, name, plan, built: true, kind: `${shape.name}, ${engine.name.toLowerCase()} engine`,
    weight, front, rear, swing: weight * front * rear * (plan.top === "luggage" ? 1.12 : 1), power, drag,
    pull: clamp(3.4 + push * 0.031 + (engine.pull ?? 0), 3, driven.traction * (tyres.grip / 1.24)),
    brakes: clamp(11.7 - weight * 0.0018 + tyres.brakes, 6.5, 12.4),
    grip: tyres.grip + shape.grip + height.grip + (top.grip ?? 0), bite: tyres.bite, lock: shape.lock,
    gears: electric ? [fastest * 1.1] : [0.24, 0.39, 0.56, 0.77, 1.08].map((share) => share * fastest),
    tail: clamp(driven.tail + (plan.driven === "front" ? 0 : push * 0.0011), 0, 0.46),
    rough: clamp(tyres.rough + height.rough + (driven.rough ?? 0), 0.25, 0.97), wet: tyres.wet, sure: tyres.sure + (driven.sure ?? 0), wing: top.wing ?? 0,
    half: half + (tyres.tread > 0.15 ? 0.1 : 0), eye: tallest - shape.sits - (shape.snub ? 0.06 : 0), tall: tallest + (plan.top === "luggage" ? 0.45 : plan.top === "canoe" ? 0.4 : 0),
    voice: engine.voice * (electric ? 1 : pipes.voice), loud: engine.loud ?? pipes.loud,
    beam: lights.beam, spread: lights.spread, row: lights.row ?? 0, guard: bumper.guard, snub: Boolean(shape.snub), block: plan.engine === "enormous",
    body: {
      half, foot, roof, axles: shape.axles, doors: shape.doors, blank: shape.blank, hatch: shape.hatch, bed: shape.bed,
      lower: raise(shape.lower), cabin: raise(shape.cabin), glass: shape.glass.map(raise),
      back: { ...shape.back, low: shape.back.low + lift, high: shape.back.high + lift },
      lamp: { ...shape.lamp, up: shape.lamp.up + lift, size: plan.lights === "square" ? 0.12 : 0.13, square: plan.lights === "square", twin: plan.lights === "four" ? 0.29 : 0 },
      tyre: tyres.size, tread: tyres.tread, rim: plan.tyres, driven: plan.driven,
      paint: SHADES[plan.shade].tone, roofPaint: ROOFS[plan.roof].tone, chrome: plan.bumper === "chrome" ? 0.7 : 0,
      number: plan.mark === "number" ? String(plan.number) : null,
      fitted: { engine: plan.engine, pipes: electric ? "none" : plan.pipes, top: plan.top, bars: plan.bumper === "bars", row: plan.lights === "row", stripe: plan.mark === "stripe", checks: plan.mark === "checks", lift },
    },
  };
}

/** What it's like, in a sentence or two. The last is what tryOut found. */
export function carWords(car, plan, { sixty }) {
  const straight = sixty === null ? "Slow, and happy about it" : sixty < 4 ? "Ferocious in a straight line" : sixty < 5.4 ? "Quick" : sixty < 7.2 ? "Unhurried" : "Slow, and happy about it";
  const bends = plan.tyres === "truck" ? "climbs over anything, and corners like a boat" : plan.height === "stilts" ? "leans a long way, and you see for miles" : plan.height === "low" ? "flat and sharp in the bends, and hates the grass" : plan.shape === "van" ? "tall in the bends" : car.grip > 1.3 ? "holds on hard, as long as it’s dry" : "easy to place on the road";
  const last = car.tail > 0.32 ? "The back will try to pass the front, so be gentle." : plan.top === "wing" ? "The faster it goes, the harder the wing holds it down."
    : plan.top === "luggage" ? "You’ll feel the luggage." : car.sure > 0.35 ? "Snow hardly bothers it." : plan.engine === "electric" ? "All you’ll hear is the tyres." : plan.lights === "row" ? "You’ll see the next bend before it comes." : "";
  return `${straight}, ${bends}.${last ? ` ${last}` : ""}`;
}

const LONGEST_TEST = 60 * 60; // steps
/** Tried out on the old runway, in the dry: { sixty in seconds or null, top in miles an hour, stops in metres from sixty }. */
export function tryOut(car) {
  const drive = createDrive("airfield", car, 0, worldOf("clear"));
  const straight = (input) => {
    Object.assign(drive, { at: 200, across: 0, facing: 0, side: 0, turning: 0 });
    step(drive, { steer: 0, hand: false, gas: 0, brake: 0, ...input });
  };
  const SIXTY = 60 / 2.237;
  let [sixty, before] = [null, 0];
  for (let i = 0; i < LONGEST_TEST; i += 1) {
    straight({ gas: 1 });
    if (sixty === null && drive.ahead >= SIXTY) sixty = i / 60;
    if (i % 120 === 119) {
      if (drive.ahead - before < 0.05) break;
      before = drive.ahead;
    }
  }
  const top = Math.round(drive.ahead * 2.237);
  const from = Math.min(SIXTY, drive.ahead);
  drive.ahead = from;
  let stops = 0;
  for (let i = 0; i < 1200 && drive.ahead > 0.3; i += 1) {
    straight({ brake: 1 });
    stops += Math.max(0, drive.ahead) / 60;
  }
  return { sixty, top, stops: Math.round(stops) };
}

// The cars you've made.
const NAMES = ["Heron", "Lantern", "Kettle", "Comet", "Thistle", "Otter", "Biscuit", "Anvil", "Plum", "Tinker", "Lark", "Bramble"].map((name) => `The ${name}`);
export const tidyCarName = (name) => String(name ?? "").replace(/\s+/g, " ").trim().slice(0, LONGEST_CAR_NAME).trim();
const isId = (id) => Number.isSafeInteger(id) && id > 0;

const isWhen = (at) => Number.isSafeInteger(at) && at > 0;
const samePlan = (one, other) => Object.keys(FIRST).every((part) => one[part] === other[part]);

/** The Garage as it was left: [{ id, name, plan, earlier }], with anything damaged put right or left out. */
export function parseGarage(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    return []; // unreadable: an empty garage
  }
  const seen = new Set();
  return (saved?.version === 1 && Array.isArray(saved.cars) ? saved.cars : []).flatMap((car) => {
    if (!isId(car?.id) || seen.has(car.id) || !car.plan || typeof car.plan !== "object") return [];
    seen.add(car.id);
    const earlier = (Array.isArray(car.earlier) ? car.earlier : []).filter((one) => one?.plan && typeof one.plan === "object" && isWhen(one.at)).slice(-MOST_EARLIER).map(({ at, plan }) => ({ at, plan: parsePlan(plan) }));
    return [{ id: car.id, name: tidyCarName(typeof car.name === "string" ? car.name : "") || nameFor([]), plan: parsePlan(car.plan), ...(earlier.length ? { earlier } : {}) }];
  }).slice(0, MOST_CARS);
}
export const garageText = (cars) => JSON.stringify({ version: 1, cars });
/** A name nobody in the garage has. */
export function nameFor(cars) {
  const free = NAMES.find((name) => !cars.some((car) => car.name === name));
  return free ?? `Car ${cars.length + 1}`;
}
/** Adds a car, new or like `plan`. Returns the same garage when it's full. */
export function addCar(cars, plan = FIRST) {
  if (cars.length >= MOST_CARS) return cars;
  return [...cars, { id: Math.max(0, ...cars.map(({ id }) => id)) + 1, name: nameFor(cars), plan: parsePlan(plan) }];
}
/**
 * Remembers a car as it is now, `at` this moment, because it's being taken out. One that's the same as an earlier
 * version moves to the end of them. Returns the same garage when nothing's new.
 */
export function rememberCar(cars, id, at) {
  const car = cars.find((one) => one.id === id);
  if (!car || (car.earlier?.length && samePlan(car.earlier.at(-1).plan, car.plan))) return cars;
  return changeCar(cars, id, { earlier: [...(car.earlier ?? []).filter(({ plan }) => !samePlan(plan, car.plan)), { at, plan: car.plan }].slice(-MOST_EARLIER) });
}
/** The versions a car could go back to, the latest first: every one that isn't how it is now. */
export const earlierOf = (car) => (car.earlier ?? []).filter(({ plan }) => !samePlan(plan, car.plan)).reverse();
export const changeCar = (cars, id, part) => cars.map((car) => (car.id === id ? { ...car, ...part } : car));
