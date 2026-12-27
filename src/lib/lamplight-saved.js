// What Lamplight keeps on this device: the lamps and marks in each house, and which are lit.
import { HOUSES, findHouse } from "./lamplight-houses.js";
import { emptyHouse, isMarks } from "./lamplight.js";

export const LAMPLIGHT_KEY = "sparetime.lamplight";

/** { at, houses }: `at` is the house last opened, `houses` holds { marks, lit } for each one begun. */
export const emptyValley = () => ({ at: null, houses: {} });

export function parseValley(raw) {
  let value = null;
  try {
    value = JSON.parse(raw);
  } catch {
    // Starts in the dark.
  }
  const houses = {};
  for (const house of HOUSES) {
    const saved = value?.houses?.[house.id];
    if (!saved || !isMarks(house, saved.marks)) continue;
    if (saved.lit === true || saved.marks !== emptyHouse(house)) houses[house.id] = { marks: saved.marks, lit: saved.lit === true };
  }
  return { at: findHouse(value?.at)?.id ?? null, houses };
}

export const isLit = (valley, id) => valley.houses[id]?.lit === true;
export const marksOf = (valley, house) => valley.houses[house.id]?.marks ?? emptyHouse(house);
/** Once a house has been lit it stays lit in the valley, even while it's being done again. */
export function keepMarks(valley, house, marks, solved) {
  return { at: house.id, houses: { ...valley.houses, [house.id]: { marks, lit: solved || isLit(valley, house.id) } } };
}
export const litCount = (valley) => HOUSES.filter(({ id }) => isLit(valley, id)).length;
export const isBegun = (valley, house) => marksOf(valley, house) !== emptyHouse(house) && !isLit(valley, house.id);
/** The house to go to next: the first one after this still in the dark, going round. */
export function nextDark(valley, from) {
  const start = HOUSES.findIndex(({ id }) => id === from) + 1;
  return [...HOUSES.slice(start), ...HOUSES.slice(0, start)].find(({ id }) => !isLit(valley, id)) ?? null;
}
