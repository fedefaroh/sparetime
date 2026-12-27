// The Road Maker's table: the roads you're working on and the ones you've saved. See night-drive-drafts.js. No React.
import { roadId } from "./night-drive-roads.js";
import { draftsOf } from "./night-drive-drafts.js";
import { LONGEST_ROAD_NAME, MOST_ROADS, canDrive, packPlan, parsePlan, roadOf, samePlan, tidyWords } from "./night-drive-maker.js";

export const NIGHT_DRIVE_ROADS_KEY = "sparetime.night-drive.roads";
export const NIGHT_DRIVE_TABLE_KEY = "sparetime.night-drive.table";
export const TABLE = Object.freeze([["add", "Add"], ["shape", "Shape"], ["beside", "Beside it"], ["laid", "Laid with"], ["things", "Things"]]);
export const tidyRoadName = (name) => tidyWords(name, LONGEST_ROAD_NAME);
const NAMES = ["The long way home", "Lantern road", "The back lane", "Heron road", "The old road", "Thistle lane", "The quiet road", "Kettle hill", "The night road", "Plum lane", "The far road", "Otter road"];
export const roadNameFor = (roads) => NAMES.find((name) => !roads.some((road) => road.name === name)) ?? `Road ${roads.length + 1}`;
// Roads are much bigger than cars, so only the last few steps outlive the window.
export const roads = draftsOf({ tabs: TABLE.map(([id]) => id), most: MOST_ROADS, steps: 30, kept: 8, earlier: 3, tidyName: tidyRoadName, parsePlan, samePlan, nameFor: roadNameFor, first: { pieces: [{ long: 200 }] }, pack: packPlan });
export const parseRoads = (raw) => roads.parseSaved(raw, "roads");

/** One of your roads as it goes with a drive or a night, whole, so changing it in the Road Maker never changes them: { id, name, plan }. */
export const ownOf = ({ id, name, plan }) => ({ id, name, plan });
export function parseOwn(saved) {
  if (!Number.isSafeInteger(saved?.id) || saved.id < 1 || !saved.plan || typeof saved.plan !== "object") return null;
  const plan = parsePlan(saved.plan);
  return canDrive(plan) ? { id: saved.id, name: tidyRoadName(typeof saved.name === "string" ? saved.name : "") || "Your road", plan } : null;
}
export const packOwn = ({ id, name, plan }) => ({ id, name, plan: packPlan(plan) });
export const sameOwn = (one, other) => (one && other ? one.id === other.id && one.name === other.name && samePlan(one.plan, other.plan) : !one && !other);
/** The road Just Drive goes to: `own` when there is one, or one of the six. "-back" on the end is the other way round. */
export const wayId = ({ road, back, own = null }) => roadId(own ? roadOf(own).id : road, back);

const PARTS = { shape: ["long", "turn", "climb"], laid: ["laid"], things: ["things"], beside: ["side", "kind", "left", "right", "lamps", "name"] };
/** What a step changed: { id, tab, text }, the piece and where on the table it's done, for undoing it to go there. */
export function stepOf(before, after) {
  if (before.name !== after.name) return { id: null, tab: null, text: "the name" };
  const [was, now] = [before.plan.pieces, after.plan.pieces];
  const own = (list) => list.filter(({ join }) => !join);
  if (own(was).length !== own(now).length || own(was).some(({ id }, i) => own(now)[i].id !== id)) {
    const fresh = now.find(({ id, join }) => !join && !was.some((one) => one.id === id));
    const place = was.findIndex(({ id }) => !now.some((one) => one.id === id));
    return { id: fresh?.id ?? now[Math.max(0, place - 1)]?.id ?? null, tab: "add", text: Math.abs(own(was).length - own(now).length) > 1 ? "a few pieces" : own(was).length === own(now).length ? "where a piece goes" : "a piece" };
  }
  const changed = now.flatMap((piece) => {
    const old = was.find(({ id }) => id === piece.id);
    const tab = old && Object.keys(PARTS).find((each) => PARTS[each].some((part) => JSON.stringify(old[part]) !== JSON.stringify(piece[part])));
    return tab ? [{ id: piece.id, tab, join: piece.join }] : [];
  });
  const one = changed.find(({ join }) => !join) ?? changed[0];
  const TEXT = { shape: "the shape", laid: "what it’s laid with", things: "what’s standing there", beside: "what’s beside it" };
  return one ? { id: one.id, tab: one.tab, text: TEXT[one.tab] } : { id: null, tab: null, text: "how it comes home" };
}
export const roadsText = (saved) => roads.savedText(saved, "roads");
