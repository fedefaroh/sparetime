// Everything Plot says: what a thing is called, the time, what you've found, and how it's played. No drawing, no React.
import { BEASTS } from "./plot-beasts.js";
import { ITEMS, kindOf } from "./plot-items.js";
import { M, MATS, SHAPES, matOf, shapeOf } from "./plot-land.js";
import { weatherWord } from "./plot-living.js";
import { has, inHand, weather } from "./plot-rules.js";

export const nameOf = (id) => kindOf(id).name;
const ABOUT = { stick: "For handles, arrows and torches.", iron: "Smelted out of ore. For tools and armor.", feather: "Hens drop them. For arrows.", hide: "Off a cow. For something to wear.", arrow: "For the bow." };
export const aboutOf = (id) => kindOf(id).about || ABOUT[id] || (kindOf(id).food ? `Worth ${kindOf(id).food / 2} of ten when you’re hungry.` : "");
/** What it says when something won't do, or has just happened. */
export const TOLD = { day: "It isn’t dark yet. You’ll wake up here from now on.", near: "Not with one of them so close.", arrows: "You haven’t any arrows.", water: "Cast it at some water." };
const GRADE = ["", "wooden", "stone", "iron"];
export function toldBy(e) {
  if (e.type === "told") return TOLD[e.what];
  if (e.type === "wasted") return `It’s broken up. That takes ${e.needs === 3 ? "an" : "a"} ${GRADE[e.needs]} pick.`;
  if (e.type === "broke") return `Your ${nameOf(e.id).toLowerCase()} ${/boots$/.test(e.id) || e.id === "shears" || e.id.endsWith("feet") ? "have" : "has"} worn out.`;
  if (e.type === "wore") return `${nameOf(e.id)}, on.`;
  if (e.type === "caught") return `${e.id === "fish" ? "A fish" : nameOf(e.id)}.`;
  if (e.type === "bites") return "Now!";
  if (e.type === "slept") return "Morning.";
  if (e.type === "born") return `There’s a young ${BEASTS[e.id].name.toLowerCase()}.`;
  if (e.type === "wakes") return "It was only asleep.";
  if (e.type === "picked" && e.pack) return "You’ve got your things back.";
  return "";
}
const BY = { straw: "A strawman got you.", crawler: "A crawler got you.", slinger: "A slinger got you.", puff: "A puffball went off.", burst: "You were too close when it went off.", stoneman: "The Stoneman got you.", water: "You ran out of air.", heat: "The hot rock was too much.", hunger: "You hadn’t eaten.", fall: "It was a long way down." };
export const endedBy = (by) => BY[by] ?? "You went down.";
/** One line for each way in: what it is, or how you left it. */
export const waysIn = (saved) => [
  { id: "quiet", name: "Quiet", says: saved.plot ? "Your plot, as you left it" : "Dig, plant and build. Nothing hurts you." },
  { id: "survive", name: "Survival", says: saved.survive ? `Day ${saved.survive.day + 1}, as you left it` : "Start with nothing. Be in by dark." },
  { id: "create", name: "Creative", says: saved.create ? "Your land, as you left it" : "Everything there is, and you can fly." },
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
  return [w.mode === "survive" ? `Day ${w.day + 1}` : "", `${h % 12 || 12}:${String(t % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`, weatherWord(weather(w))].filter(Boolean).join(" · ");
}
export function handOf(w) {
  const id = inHand(w);
  const holding = id && has(w, id) ? `${nameOf(id)}${MATS[M[id]]?.shapes ? `: ${SHAPES[w.shape].toLowerCase()}` : ""}` : "";
  if (w.fly) return [holding, holding ? "flying" : "Flying"].filter(Boolean).join(" · ");
  return [holding, w.careful ? (holding ? "treading carefully" : "Treading carefully") : ""].filter(Boolean).join(" · ");
}
/** What's said about whatever you're looking at. */
export function lookedAt(w, touching) {
  if (w.facing) { const { id, small, shorn } = w.facing.b, name = BEASTS[id].name; return small > 0 ? `Young ${name.toLowerCase()}` : id === "sheep" && shorn ? `${name}, shorn` : name; }
  const m = w.look && MATS[matOf(w.look.c)], press = touching ? "Use" : "Right-click";
  if (w.mode !== "quiet" && m) {
    if (m.id === "bench") return `${press} to make things`;
    if (m.id === "furnace") return `${press} to cook and smelt`;
    if (m.id === "chest") return `${press} to open it`;
    if (m.id === "bed") return `${press} to sleep`;
    if (m.id === "keg") return `${press} to light it, and get back`;
    if (m.id === "bush" && shapeOf(w.look.c) === 2) return `${press} to pick them`;
    if (m.id === "door") return `${touching ? "Use" : "Right-click, or F,"} for the door`;
  }
  if (m?.id === "door") return touching ? "Lay opens and shuts the door" : "Right-click, or F, for the door";
  return m?.thing ? `${m.name}. ${m.about}` : "";
}
export function foundWords(w, id) {
  const m = kindOf(id);
  const line = id === "bulbs" ? "Three bulbs. Somebody had a garden here." : m?.about ? `${m.name}. ${m.about}` : "";
  return line && !w.row.includes(id) ? `${line} It’s in your pockets.` : line;
}
/** What a thing's made from, in words: "2 rough stone", "glass and log". */
export const madeFrom = (one) => Object.entries(one.of).map(([id, n]) => `${n > 1 ? `${n} ` : ""}${nameOf(id).toLowerCase()}`).join(" and ");
