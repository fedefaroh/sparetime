// The bench in the Garage: the cars you're working on, before they're saved. Each has its own draft, with what
// was changed and in what order, and it waits for you even after Sparetime is closed. No React.
import { BENCH, FIRST, MOST_CARS, changeCar, nameFor, parsePlan, samePlan, tidyCarName } from "./night-drive-garage.js";

export const NIGHT_DRIVE_BENCH_KEY = "sparetime.night-drive.bench";
export const MOST_STEPS = 30; // changes each car can go back over
const isId = (id) => Number.isSafeInteger(id) && id > 0;
const TABS = BENCH.map(([id]) => id);
const looks = ({ name, plan }) => ({ name, plan });
const same = (one, other) => one.name === other.name && samePlan(one.plan, other.plan);

/** { on: the car on the bench or null, tab, works: [{ id, name, plan, past, next }] }. A car nobody's touched has no work. */
export const emptyBench = () => ({ on: null, tab: TABS[0], works: [] });
export function parseBench(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: the saved cars are still there.
  }
  if (saved?.version !== 1) return emptyBench();
  const seen = new Set();
  const look = (one) => (one?.plan && typeof one.plan === "object" && tidyCarName(typeof one.name === "string" ? one.name : "") ? [{ name: tidyCarName(one.name), plan: parsePlan(one.plan) }] : []);
  const steps = (list) => (Array.isArray(list) ? list : []).flatMap(look).slice(-MOST_STEPS);
  const works = (Array.isArray(saved.works) ? saved.works : []).flatMap((work) => {
    const [now] = look(work);
    if (!now || !isId(work.id) || seen.has(work.id)) return [];
    seen.add(work.id);
    return [{ id: work.id, ...now, past: steps(work.past), next: steps(work.next) }];
  }).slice(0, MOST_CARS);
  return { on: isId(saved.on) ? saved.on : null, tab: TABS.includes(saved.tab) ? saved.tab : TABS[0], works };
}
/** Only the car on the bench keeps its steps once it's saved; the others keep what isn't saved yet. */
export const benchText = ({ on, tab, works }, cars) => JSON.stringify({ version: 1, on, tab, works: works.filter((work) => work.id === on || !isSaved(work, cars)) });

export const isSaved = (work, cars) => cars.some((car) => car.id === work.id && same(car, work));
/** Every car as it is on the bench, saved ones first: [{ id, name, plan, past, next, saved }]. `saved` is false with something unsaved. */
export function onBench({ works }, cars) {
  const fresh = works.filter(({ id }) => !cars.some((car) => car.id === id));
  return [...cars.map((car) => works.find(({ id }) => id === car.id) ?? { id: car.id, ...looks(car), past: [], next: [] }), ...fresh].map((work) => ({ ...work, saved: isSaved(work, cars) }));
}
const put = (bench, { id, name, plan, past, next }) => {
  const work = { id, name, plan, past: past.slice(-MOST_STEPS), next: next.slice(-MOST_STEPS) };
  return { ...bench, on: id, works: bench.works.some((one) => one.id === id) ? bench.works.map((one) => (one.id === id ? work : one)) : [...bench.works, work] };
};

/** What's different between two looks at a car: the parts, or "name". */
export const differs = (one, other) => [...(one.name === other.name ? [] : ["name"]), ...Object.keys(FIRST).filter((part) => one.plan[part] !== other.plan[part])];
const TYPED = ["number", "plate"]; // one step however many times it's nudged or typed at
/** Fits something, or gives it a name. Fitting what's already there changes nothing. */
export function fit(bench, work, { name = work.name, plan = {} }) {
  const now = { name, plan: { ...work.plan, ...plan } };
  const [part, ...more] = differs(work, now);
  if (!part) return bench;
  const before = work.past.at(-1);
  const on = !more.length && TYPED.includes(part) && before && !work.next.length && differs(before, work).join() === part;
  return put(bench, { ...work, ...now, past: on ? work.past : [...work.past, looks(work)], next: [] });
}
export const undo = (bench, work) => (work.past.length ? put(bench, { ...work, ...work.past.at(-1), past: work.past.slice(0, -1), next: [...work.next, looks(work)] }) : bench);
export const redo = (bench, work) => (work.next.length ? put(bench, { ...work, ...work.next.at(-1), past: [...work.past, looks(work)], next: work.next.slice(0, -1) }) : bench);

/** Every car there is, saved or not, so there's never more than the Garage can hold. */
export const isFull = (bench, cars) => onBench(bench, cars).length >= MOST_CARS;
/** A new car on the bench, like `plan`. It isn't in the Garage until it's saved. */
export function startCar(bench, cars, plan = FIRST) {
  const all = onBench(bench, cars);
  if (all.length >= MOST_CARS) return bench;
  return put(bench, { id: Math.max(0, ...all.map(({ id }) => id)) + 1, name: nameFor(all), plan: parsePlan(plan), past: [], next: [] });
}
/** Saves a car as it is on the bench, `at` this moment. How it was saved before is kept with it, to go back to. */
export function saveCar(cars, { id, name, plan }, at) {
  const before = cars.find((car) => car.id === id);
  if (!before) return cars.length >= MOST_CARS ? cars : [...cars, { id, name, plan, at }];
  if (same(before, { name, plan })) return cars;
  if (samePlan(before.plan, plan)) return changeCar(cars, id, { name });
  const kept = before.earlier ?? [];
  // Cars from before there was a Save button were remembered when they were taken out.
  const since = before.at ?? kept.find((one) => samePlan(one.plan, before.plan))?.at ?? at;
  return changeCar(cars, id, { name, plan, at, earlier: [...kept.filter((one) => !samePlan(one.plan, before.plan)), { at: since, plan: before.plan }] });
}
/** Takes a car off the bench and leaves the one beside it on. `cars` are the saved ones with it still there. */
export function clearCar(bench, cars, id) {
  const place = onBench(bench, cars).findIndex((one) => one.id === id);
  const next = { ...bench, works: bench.works.filter((work) => work.id !== id) };
  const left = onBench(next, cars.filter((car) => car.id !== id));
  return { ...next, on: (left[place] ?? left.at(-1))?.id ?? null };
}
