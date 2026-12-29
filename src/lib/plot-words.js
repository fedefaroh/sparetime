// Everything Plot says: what a thing is called, the time, what you've found, and how it's played. No drawing, no React.
import { M, MATS, SHAPES, matOf } from "./plot-land.js";
import { weatherWord } from "./plot-living.js";
import { inHand, weather } from "./plot-rules.js";

export const nameOf = (id) => MATS[M[id]].name;
/** Said one after another the first time, and each goes once it's been done. */
export const LESSONS = [
  { keys: "W A S D to walk, and the mouse to look round. Space jumps.", thumbs: "Walk with your left thumb, and drag the picture to look round.", done: (w) => w.stride > 5 },
  { keys: "Hold click to dig. Whatever you dig is yours.", thumbs: "Hold Dig. Whatever you dig is yours.", done: (w) => w.count.dug > 1 },
  { keys: "Right-click lays what’s in your hand. 1 to 9 picks it.", thumbs: "Lay puts down what’s in your hand. Press something in the row to pick it.", done: (w) => w.count.laid > 1 },
  { keys: "Q changes its shape: half, step, slope, post or thin wall. R turns it.", thumbs: "Shape changes it: half, step, slope, post or thin wall. Turn turns it.", done: (w, did) => did.has("shape") },
  { keys: "Z takes back the last thing you did.", thumbs: "Undo takes back the last thing you did.", done: (w, did) => did.has("undo") },
  { keys: "E opens your pockets, where you can make things.", thumbs: "Pockets is where you can make things.", done: (w, did) => did.has("pockets") },
  { keys: "The cottage has no roof. Finish it, take it down or leave it. It’s yours.", thumbs: "The cottage has no roof. Finish it, take it down or leave it. It’s yours.", done: (w) => w.count.laid > 14 },
];
// Said once each, when there's a reason to, and then never again.
const HINTS = [
  ["plant", "Acorns, cones, seed and bulbs all grow. Lay them on turf or earth.", (w) => ["acorn", "cone", "barley", "bulbs"].some((id) => w.have[id] > 0)],
  ["robin", "When the robin keeps pecking at one place, there’s something under it.", (w, robin) => robin],
  ["rain", "Whatever’s planted grows quicker in the rain.", (w) => w.growing.size > 0 && weather(w).rain > 0.4],
];
/** The next thing worth saying, once, or "". `robin` is whether it's near you and sure of something. */
export function hintFor(w, robin) {
  const one = HINTS.find(([id, , when]) => !w.told.includes(id) && when(w, robin));
  if (!one) return "";
  w.told.push(one[0]);
  return one[1];
}

export function clockOf(w) {
  const t = Math.floor((w.hour * 60) / 10) * 10;
  const h = Math.floor(t / 60) % 24;
  return [`${h % 12 || 12}:${String(t % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`, weatherWord(weather(w))].filter(Boolean).join(" · ");
}
export function handOf(w) {
  const id = inHand(w);
  const holding = id && w.have[id] > 0 ? `${nameOf(id)}${MATS[M[id]].shapes ? `: ${SHAPES[w.shape].toLowerCase()}` : ""}` : "";
  return [holding, w.careful ? (holding ? "treading carefully" : "Treading carefully") : ""].filter(Boolean).join(" · ");
}
/** What's said about whatever you're looking at. */
export function lookedAt(w, touching) {
  const m = w.look && MATS[matOf(w.look.c)];
  if (m?.id === "door") return touching ? "Lay opens and shuts the door" : "Right-click, or F, for the door";
  return m?.thing ? `${m.name}. ${m.about}` : "";
}
export function foundWords(w, id) {
  const m = MATS[M[id]];
  const line = id === "bulbs" ? "Three bulbs. Somebody had a garden here." : m?.about ? `${m.name}. ${m.about}` : "";
  return line && !w.row.includes(id) ? `${line} It’s in your pockets.` : line;
}
/** What a thing's made from, in words: "2 rough stone", "glass and log". */
export const madeFrom = (one) => Object.entries(one.of).map(([id, n]) => `${n > 1 ? `${n} ` : ""}${nameOf(id).toLowerCase()}`).join(" and ");

export const KEYS = [["W A S D", "Walk. Shift runs, Space jumps."], ["Mouse", "Look round"], ["Click", "Hold to dig"], ["Right-click", "Lay what’s in your hand"], ["1 to 9, or the wheel", "Pick something else"], ["Q and R", "Change its shape, and turn it"], ["Z", "Take back the last thing you did"], ["E", "Pockets, and making things"], ["C", "Tread carefully: you can’t walk off an edge"], ["P or Escape", "Stop"]];
export const NO_MOUSE = [["Arrows", "Look round"], ["Enter", "Hold to dig"], ["V", "Lay what’s in your hand"], ["F", "Open and shut a door"]];
export const THUMBS = [["Left thumb", "Walk. Push further to run."], ["The picture", "Drag to look round"], ["Dig", "Hold it. Slide off it to look round while you dig."], ["Lay", "Put down what’s in your hand, or open a door"], ["The row", "Press something to hold it"]];
export const KNOW = ["Everything stays as you leave it. Things go on growing while you wait for morning or evening, and nothing dies.", "Cut a tree at the bottom and it all comes down. Plant an acorn or a cone and there’ll be another.", "Lamps light up what’s round them. Rain stops at a roof.", "There are things in the ground from before you came. The robin knows where."];
