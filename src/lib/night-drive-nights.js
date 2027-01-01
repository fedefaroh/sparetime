// Just Drive's nights: ones you keep to go back to, a road, a sky and a car together; and the drive you left
// part of the way round, which waits for you even after Sparetime is closed. No React.
import { CARS } from "./night-drive.js";
import { buildCar, parsePlan, tidyCarName } from "./night-drive-garage.js";
import { packOwn, parseOwn, sameOwn, wayId } from "./night-drive-table.js";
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

/** Only the parts of a drive that make a night. `built` is a car from the Garage, by its number there, and `own` a road from the Road Maker as it is that night, or null. */
const nightOf = ({ road, own = null, back, start, time, weather, car, built, rules }) => ({ road, own, back, start, time, weather, car, built, rules });
const parseNight = (saved) => (ROADS.some(({ id }) => id === saved?.road) && isTime(saved.time) && isWeather(saved.weather) && typeof saved.car === "string" && Object.hasOwn(CARS, saved.car) ? {
  road: saved.road, own: parseOwn(saved.own), back: saved.back === true, start: [1, 2, 3].includes(saved.start) ? saved.start : 0, time: saved.time, weather: saved.weather,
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
export const nightsText = (nights) => JSON.stringify({ version: 1, nights: nights.map(({ own, ...night }) => (own ? { ...night, own: packOwn(own) } : night)) });

const WHEN = { dusk: "at dusk", night: "at night", late: "in the small hours", dawn: "at first light" };
const UNDER = { rain: ", in rain", storm: ", in a storm", fog: ", in fog", snow: ", in snow" };
/** A name for a night until you give it one: "The harbour at dusk, in rain". */
export function nightName({ road, back, start, time, weather, own = null }) {
  const way = findRoad(wayId({ road, back, own }));
  return `${nameAt(way, way.starts[start])} ${WHEN[time]}${UNDER[weather] ?? ""}`;
}
/** Keeps this one. Returns the same nights when there's no room. */
export function keepNight(nights, drives) {
  if (nights.length >= MOST_NIGHTS) return nights;
  return [{ id: Math.max(0, ...nights.map(({ id }) => id)) + 1, name: nightName(drives), ...nightOf(drives) }, ...nights];
}
/** The kept night that's just how everything is set now, or null. */
export function sameNight(nights, drives) {
  const rest = (night) => JSON.stringify({ ...nightOf(night), own: null });
  return nights.find((night) => rest(night) === rest(drives) && sameOwn(night.own, drives.own)) ?? null;
}
export const changeNight = (nights, id, part) => nights.map((night) => (night.id === id ? { ...night, ...part } : night));

const pick = (list, chance) => list[Math.min(list.length - 1, Math.floor(chance() * list.length))];
/** Another road, another way and another sky. Your car and your rules stay as they are. */
export const elsewhere = ({ road }, chance = Math.random) => ({
  own: null, road: pick(ROADS.filter(({ id }) => id !== road), chance).id, back: chance() < 0.5, start: Math.floor(chance() * 4) % 4, time: pick(TIMES, chance).id, weather: pick(WEATHERS, chance).id,
});

/** A drive as it is now, to go on with another day: where you are, not how fast. A car from the Garage and a road of your own are kept as they were that night. */
export function leftText({ drive, hour }, { time, weather, rules, own = null }) {
  const { road, car, at, across, travelled, lamps } = drive;
  return JSON.stringify({
    version: 1, road: own ? "hill" : road.replace(/-back$/, ""), ...(own ? { own: packOwn(own) } : {}), back: road.endsWith("-back"), at: (at % findRoad(road).length) + (at < 0 ? findRoad(road).length : 0), across, travelled, lamps, time, hour, weather, rules,
    ...(typeof car === "string" ? { car } : { car: "wren", garage: { id: car.id, name: car.name, plan: car.plan } }),
  });
}
/** The drive you left, or null: { ...the night it was, car: one of the six or one from the Garage, at, across, travelled, lamps, hour }. */
export function parseLeft(raw) {
  const saved = readJson(raw);
  const night = saved?.version === 1 ? parseNight(saved) : null;
  if (night && saved.own && !night.own) return null; // the road it was on can't be made out
  const long = night && findRoad(wayId(night)).length;
  if (!night || ![saved.at, saved.across, saved.travelled].every(Number.isFinite) || saved.at < 0 || saved.at >= long || Math.abs(saved.across) > (/^airfield/.test(saved.road) ? 500 : 30) || saved.travelled < 0) return null;
  const { garage } = saved;
  const built = isId(garage?.id) && garage.plan && typeof garage.plan === "object" ? { id: garage.id, name: tidyCarName(garage.name) || "Your car", plan: parsePlan(garage.plan) } : null;
  const hour = Number.isFinite(saved.hour) && saved.hour >= 0 && saved.hour <= LAST_HOUR ? saved.hour : hourOf(night.time);
  return { ...night, built, hour, at: saved.at, across: saved.across, travelled: saved.travelled, lamps: [saved.lamps?.[0] !== false, saved.lamps?.[1] !== false] };
}
const PLACED = /^(Above|By|Down|Into|Over|Under) /; // places whose names already say where they are
/** The drive you left, in words: "You left the Heron on the coast road, at the cove." `short` leaves the road out. */
export function leftWords(left, short = false) {
  const way = findRoad(wayId(left));
  const [car, road] = [left.built?.name ?? CARS[left.car].name, way.name].map((name) => name.replace(/^The /, "the "));
  const place = nameAt(way, left.at);
  return `You left ${car}${short ? "" : ` ${road === "the town" ? "in" : "on"} ${road},`} ${PLACED.test(place) ? place[0].toLowerCase() + place.slice(1) : `at ${place.replace(/^The /, "the ")}`}.`;
}
/** Back out where you were, standing still. */
export function carryOn({ road, own, back, car, built, at, across, travelled, lamps, time, hour, weather, rules }) {
  const trip = createTrip({ mode: "free", road: wayId({ road, back, own }), car: built ? buildCar(built) : car, at, time, weather, rules });
  trip.hour = hour;
  Object.assign(trip.drive, { across, travelled, lamps: [...lamps] });
  return trip;
}
