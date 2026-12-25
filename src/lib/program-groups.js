// The groups of the Program Library. A person's own order arranges programs inside
// their group; the groups keep their places, with System last. No React.
import { CATEGORIES } from "./machine.js";

export const GROUP_IDS = Object.keys(CATEGORIES);
export const FOLDED_KEY = "sparetime.library-folded";
/** Play starts folded: it is by far the longest group. */
export const DEFAULT_FOLDED = ["play"];

/** [{ id, label, programs }] for the groups that have programs, each in the given order. */
export const groupPrograms = (programs) =>
  GROUP_IDS.map((id) => ({ id, label: CATEGORIES[id].label, programs: programs.filter((program) => program.category === id) })).filter((group) => group.programs.length);

/** The same programs, group by group. */
export const inGroups = (programs) => groupPrograms(programs).flatMap((group) => group.programs);

/** Saved text → the folded group ids; missing or damaged gives the default. */
export function parseFolded(raw) {
  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) return GROUP_IDS.filter((id) => id !== "system" && saved.includes(id));
  } catch {
    // Unreadable: the default below.
  }
  return DEFAULT_FOLDED;
}
