// Just Drive's nights: ones you keep to go back to, a road, a sky and a car together; and the drive you left
// part of the way round, which waits for you even after Sparetime is closed. No React.
import { CARS } from "./night-drive.js";
import { buildCar, parsePlan, tidyCarName } from "./night-drive-garage.js";
import { ROADS, findRoad, nameAt, roadId } from "./night-drive-roads.js";
import { parseRules } from "./night-drive-saved.js";
import { LAST_HOUR, TIMES, WEATHERS, hourOf, isTime, isWeather } from "./night-drive-sky.js";
import { createTrip } from "./night-drive-trip.js";

export const NIGHT_DRIVE_NIGHTS_KEY = "sparetime.night-drive.nights";
export const NIGHT_DRIVE_LEFT_KEY = "sparetime.night-drive.left";
export const [MOST_NIGHTS, LONGEST_NIGHT_NAME] = [12, 40];

const readJson = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};
const isId = (id) => Number.isSafeInteger(id) && id > 0;
export const tidyNightName = (name) => String(name ?? "").replace(/\s+/g, " ").trim().slice(0, LONGEST_NIGHT_NAME).trim();

/** Only the parts of a drive that make a night. `built` is a car from the Garage, by its number there. */
const nightOf = ({ road, back, start, time, weather, car, built, rules }) => ({ road, back, start, time, weather, car, built, rules });
const parseNight = (saved) => (ROADS.some(({ id }) => id === saved?.road) && isTime(saved.time) && isWeather(saved.weather) && typeof saved.car === "string" && Object.hasOwn(CARS, saved.car) ? {
  road: saved.road, back: saved.back === true, start: [1, 2, 3].includes(saved.start) ? saved.start : 0, time: saved.time, weather: saved.weather,
  car: saved.car, built: isId(saved.built) ? saved.built : null, rules: parseRules(saved.rules),
} : null);

/** The nights you kept, the latest first: [{ id, name, road, back, start, time, weather, car, built, rules }]. */
export function parseNights(raw) {
  const saved = readJson(raw);
  const seen = new Set();
  return (saved?.version === 1 && Array.isArray(saved.nights) ? saved.nights : []).flatMap((each) => {
    const night = parseNight(each);
    if (!night || !isId(each.id) || seen.has(each.id)) return [];
    seen.add(each.id);
    return [{ id: each.id, name: tidyNightName(typeof each.name === "string" ? each.name : "") || nightName(night), ...night }];
  }).slice(0, MOST_NIGHTS);
}
export const nightsText = (nights) => JSON.stringify({ version: 1, nights });

const WHEN = { dusk: "at dusk", night: "at night", late: "in the small hours", dawn: "at first light" };
const UNDER = { rain: ", in rain", storm: ", in a storm", fog: ", in fog", snow: ", in snow" };
/** A name for a night until you give it one: "The harbour at dusk, in rain". */
export function nightName({ road, back, start, time, weather }) {
  const way = findRoad(roadId(road, back));
  return `${nameAt(way, way.starts[start])} ${WHEN[time]}${UNDER[weather] ?? ""}`;
}
/** Keeps this one. Returns the same nights when there's no room. */
export function keepNight(nights, drives) {
  if (nights.length >= MOST_NIGHTS) return nights;
  return [{ id: Math.max(0, ...nights.map(({ id }) => id)) + 1, name: nightName(drives), ...nightOf(drives) }, ...nights];
}
/** The kept night that's just how everything is set now, or null. */
export function sameNight(nights, drives) {
  const now = JSON.stringify(nightOf(drives));
  return nights.find((night) => JSON.stringify(nightOf(night)) === now) ?? null;
}
export const changeNight = (nights, id, part) => nights.map((night) => (night.id === id ? { ...night, ...part } : night));

const pick = (list, chance) => list[Math.min(list.length - 1, Math.floor(chance() * list.length))];
/** Another road, another way and another sky. Your car and your rules stay as they are. */
export const elsewhere = ({ road }, chance = Math.random) => ({
  road: pick(ROADS.filter(({ id }) => id !== road), chance).id, back: chance() < 0.5, start: Math.floor(chance() * 4) % 4, time: pick(TIMES, chance).id, weather: pick(WEATHERS, chance).id,
});

/** A drive as it is now, to go on with another day: where you are, not how fast. A car from the Garage is kept as it was that night. */
export function leftText({ drive, hour }, { time, weather, rules }) {
  const { road, car, at, across, travelled, lamps } = drive;
  return JSON.stringify({
    version: 1, road: road.replace(/-back$/, ""), back: road.endsWith("-back"), at: at % findRoad(road).length, across, travelled, lamps, time, hour, weather, rules,
    ...(typeof car === "string" ? { car } : { car: "wren", garage: { id: car.id, name: car.name, plan: car.plan } }),
  });
}
/** The drive you left, or null: { ...the night it was, car: one of the six or one from the Garage, at, across, travelled, lamps, hour }. */
export function parseLeft(raw) {
  const saved = readJson(raw);
  const night = saved?.version === 1 ? parseNight(saved) : null;
  const long = night && findRoad(night.road).length;
  if (!night || ![saved.at, saved.across, saved.travelled].every(Number.isFinite) || saved.at < 0 || saved.at >= long || Math.abs(saved.across) > 7 || saved.travelled < 0) return null;
  const { garage } = saved;
  const built = isId(garage?.id) && garage.plan && typeof garage.plan === "object" ? { id: garage.id, name: tidyCarName(garage.name) || "Your car", plan: parsePlan(garage.plan) } : null;
  const hour = Number.isFinite(saved.hour) && saved.hour >= 0 && saved.hour <= LAST_HOUR ? saved.hour : hourOf(night.time);
  return { ...night, built, hour, at: saved.at, across: saved.across, travelled: saved.travelled, lamps: [saved.lamps?.[0] !== false, saved.lamps?.[1] !== false] };
}
/** Back out where you were, standing still. */
export function carryOn({ road, back, car, built, at, across, travelled, lamps, time, hour, weather, rules }) {
  const trip = createTrip({ mode: "free", road: roadId(road, back), car: built ? buildCar(built) : car, at, time, weather, rules });
  trip.hour = hour;
  Object.assign(trip.drive, { across, travelled, lamps: [...lamps] });
  return trip;
}
