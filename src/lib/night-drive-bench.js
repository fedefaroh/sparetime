// The bench in the Garage: the cars you're working on, before they're saved. See night-drive-drafts.js. No React.
import { draftsOf } from "./night-drive-drafts.js";
import { BENCH, FIRST, MOST_CARS, MOST_EARLIER, nameFor, parsePlan, samePlan, tidyCarName } from "./night-drive-garage.js";

export const NIGHT_DRIVE_BENCH_KEY = "sparetime.night-drive.bench";
export const MOST_STEPS = 30; // changes each car can go back over
const drafts = draftsOf({ tabs: BENCH.map(([id]) => id), most: MOST_CARS, steps: MOST_STEPS, earlier: MOST_EARLIER, tidyName: tidyCarName, parsePlan, samePlan, nameFor, first: FIRST });
export const { empty: emptyBench, parse: parseBench, text: benchText, isSaved, all: onBench, undo, redo, isFull, start: startCar, save: saveCar, clear: clearCar, earlierOf } = drafts;
export const parseGarage = (raw) => drafts.parseSaved(raw, "cars");
export const garageText = (cars) => drafts.savedText(cars, "cars");

/** What's different between two looks at a car: the parts, or "name". */
export const differs = (one, other) => [...(one.name === other.name ? [] : ["name"]), ...Object.keys(FIRST).filter((part) => one.plan[part] !== other.plan[part])];
const TYPED = ["number", "plate"]; // one step however many times it's nudged or typed at
/** Fits something, or gives it a name. Fitting what's already there changes nothing. */
export function fit(bench, work, { name = work.name, plan = {} }) {
  const now = { name, plan: { ...work.plan, ...plan } };
  const [part, ...more] = differs(work, now);
  const before = work.past.at(-1);
  return drafts.change(bench, work, now, !more.length && TYPED.includes(part) && Boolean(before) && differs(before, work).join() === part);
}
