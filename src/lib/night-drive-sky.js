// The time and the weather in Night Drive: what they let you see, and how the road holds. No React.

// top and low: how light the sky is overhead and at the horizon. eyes: how much more you make out on the
// road once you're used to it. dark: what can be seen with no lamp.
// haze: what the distance turns into. lit: how many windows still have somebody up.
const TIME = {
  dusk: { name: "Dusk", about: "The last of the light", top: 0.2, low: 0.74, eyes: 0.3, dark: 0.33, haze: 0.32, stars: 0.12, moon: 0, sun: 0.34, sunAt: 4.1, lit: 0.85 },
  night: { name: "Night", about: "Your headlights and the lamps", top: 0.05, low: 0.19, eyes: 0.42, dark: 0.115, haze: 0.11, stars: 1, moon: 1, sun: 0, sunAt: 4.1, lit: 0.6 },
  late: { name: "The small hours", about: "Dark, and nobody up", top: 0.03, low: 0.115, eyes: 0.36, dark: 0.078, haze: 0.07, stars: 1, moon: 0, sun: 0, sunAt: 0.9, lit: 0.14 },
  dawn: { name: "First light", about: "Gray, and getting lighter", top: 0.3, low: 0.78, eyes: 0.22, dark: 0.46, haze: 0.45, stars: 0.05, moon: 0, sun: 0.32, sunAt: 0.9, lit: 0.3 },
};
// The same nights on a road drawn the newer way (`fresh`, in the roads): a lighter sky, so the hills stand against it.
const FRESH = {
  ...TIME,
  dusk: { ...TIME.dusk, top: 0.36, eyes: 0.28, haze: 0.42 },
  night: { ...TIME.night, top: 0.11, low: 0.36, eyes: 0.4, dark: 0.135, haze: 0.2 },
};
// clear: metres before the air hides most of it. cover: how much of the light in the sky gets through.
const WEATHER = {
  clear: { name: "Clear", about: "Dry road, and you can see for miles", clear: 420, cover: 1, thick: 0, wet: 0, rain: 0, snow: 0, flash: 0, open: 1, grip: 1.1, puddles: false },
  rain: { name: "Rain", about: "Wet, with water lying in places", clear: 185, cover: 0.62, thick: 0, wet: 1, rain: 1, snow: 0, flash: 0, open: 0, grip: 1, puddles: true },
  storm: { name: "Storm", about: "Heavy rain, and lightning", clear: 115, cover: 0.34, thick: 0, wet: 1.4, rain: 2.3, snow: 0, flash: 1, open: 0, grip: 0.9, puddles: true },
  fog: { name: "Fog", about: "You see one bend at a time", clear: 34, cover: 0.7, thick: 0.34, wet: 0.35, rain: 0, snow: 0, flash: 0, open: 0, grip: 1.03, puddles: false },
  snow: { name: "Snow", about: "Bright, quiet and very slippery", clear: 125, cover: 0.8, thick: 0.05, wet: 0, rain: 0, snow: 1, flash: 0, open: 0, grip: 0.64, puddles: false },
};
const listOf = (all) => Object.freeze(Object.entries(all).map(([id, { name, about }]) => Object.freeze({ id, name, about })));
export const TIMES = listOf(TIME);
export const WEATHERS = listOf(WEATHER);
export const isTime = (id) => typeof id === "string" && Object.hasOwn(TIME, id);
export const isWeather = (id) => typeof id === "string" && Object.hasOwn(WEATHER, id);
export const skyName = (time, weather) => `${TIME[time].name}, ${WEATHER[weather].name.toLowerCase()}`;
/** The night as a number: 0 is dusk, then night, the small hours, and 3 is first light. In between is in between. */
export const hourOf = (id) => TIMES.findIndex((time) => time.id === id);
export const LAST_HOUR = TIMES.length - 1;
/** Which of the four it's nearest to. */
export const timeAt = (hour) => TIMES[Math.round(hour)].id;
const AN_HOUR = 60 * 60 * 4; // steps from one to the next, so about twelve minutes from dusk to first light
/** The night a sixtieth of a second later. Once it's first light it stays. */
export const later = (hour) => Math.min(LAST_HOUR, hour + 1 / AN_HOUR);
/** How the sky is at an hour, lingering at each of the four on the way past. */
function skyAt(hour, times = TIME) {
  const from = Math.floor(hour);
  const [a, b] = [times[TIMES[from].id], times[TIMES[Math.min(LAST_HOUR, from + 1)].id]];
  const share = (hour - from) ** 2 * (3 - 2 * (hour - from));
  const sky = Object.fromEntries(["top", "low", "eyes", "dark", "haze", "stars", "moon", "sun", "lit"].map((key) => [key, a[key] + (b[key] - a[key]) * share]));
  return { ...sky, sunAt: (share < 0.5 ? a : b).sunAt, sunUp: Number(a.sun > 0) * (1 - share) + Number(b.sun > 0) * share };
}

/** Everything the picture needs to know about the air, as plain numbers. `time` is one of the four, or an hour between them. */
export function airOf(time = "night", weather = "rain") {
  const hour = typeof time === "number" ? time : hourOf(time);
  const [at, sky] = [skyAt(hour), WEATHER[weather]];
  const through = (light, night) => (light > night ? night + (light - night) * sky.cover : light);
  const lights = (seen, { night }) => ({
    top: through(seen.top, night.top) + sky.thick * 0.3, low: through(seen.low, night.low) + sky.thick * 0.55,
    dark: through(seen.dark, night.dark) + sky.snow * 0.09, haze: through(seen.haze, night.haze) + sky.thick * (0.6 + seen.low),
    eyes: seen.eyes * (sky.clear < 90 ? 0.8 : 1),
  });
  const fresh = lights(skyAt(hour, FRESH), FRESH);
  return {
    ...lights(at, TIME), freshTop: fresh.top, freshLow: fresh.low, freshDark: fresh.dark, freshHaze: fresh.haze, freshEyes: fresh.eyes, stars: at.stars * sky.open, moon: at.moon * sky.open, sun: at.sun * sky.cover, sunAt: at.sunAt, sunUp: at.sunUp, lit: at.lit,
    clear: sky.clear, wet: sky.wet, rain: sky.rain, snow: sky.snow, flash: sky.flash,
  };
}
/** The air as it looks over a `fresh` road. */
export const freshAir = (air) => ({ ...air, top: air.freshTop, low: air.freshLow, dark: air.freshDark, haze: air.freshHaze, eyes: air.freshEyes });
/** Moves one air a sixtieth of a second toward another, so the weather comes in and not on. */
export function easeAir(air, goal) {
  for (const key of Object.keys(goal)) air[key] += (goal[key] - air[key]) * 0.02;
  air.sunAt = air.sun < 0.05 ? goal.sunAt : air.sunAt;
}

// What Just Drive lets you change about the road itself.
export const GRIPS = Object.freeze([["ice", "Ice", 0.42], ["less", "Slippery", 0.75], ["usual", "As it is", 1], ["more", "Sticky", 1.45]]);
export const GRAVITIES = Object.freeze([["moon", "Light", 0.5], ["usual", "As it is", 1], ["heavy", "Heavy", 1.6]]);
export const TRAFFIC = Object.freeze([["none", "Empty", 0], ["some", "A few cars", 5], ["busy", "Busy", 14]]);
const valueOf = (list, id) => list.find(([each]) => each === id)?.[2] ?? null;
export const isRule = (list, id) => valueOf(list, id) !== null;
export const trafficOf = (id) => valueOf(TRAFFIC, id) ?? 0;

/** How the road holds: { grip, puddles, gravity }. */
export function worldOf(weather = "rain", { grip = "usual", gravity = "usual" } = {}) {
  const sky = WEATHER[weather];
  return { grip: sky.grip * (valueOf(GRIPS, grip) ?? 1), puddles: sky.puddles, gravity: valueOf(GRAVITIES, gravity) ?? 1 };
}

const chance = (n) => {
  let h = Math.imul(n + 1, 374761393);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** In a storm: { since, place } for the few steps lightning lasts, or null. */
export function lightningAt(ticks) {
  const strike = Math.floor(ticks / 260);
  const since = (ticks % 260) - Math.floor(chance(strike * 3) * 180);
  return since >= 0 && since < 14 && chance(strike * 3 + 1) > 0.35 ? { since, place: chance(strike * 3 + 2) } : null;
}
