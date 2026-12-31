// Everything in Plot you can carry that isn't a block: tools, food, what to wear and what things are made from. And how it's all made. No drawing, no React.
import { M, MATS } from "./plot-land.js";

export const FIRST_ITEM = 84; // where their pictures start on the sheet of patterns
const HANDLE = "/.......23..../......23...../.....23....../....23......./...23......../..23........./.23........../23...........";
const TOOL = {
  pick: ".....hhhhH.../....hhhhhhH../........2hhH./.......23.hhH/......23..hhH/.....23....hh/....23.....hh/...23......h./..23........./.23........../23...........",
  axe: "......hhH..../.....hhhhH.2./....hhhhhh23./....hhhhh23../....hhhh23hh./.....hh23hh../......23.h.../.....23....../....23......./...23......../..23........./.23........../23...........",
  spade: ".........hhH./........hhhhH/.......hhhhhh/.......hhhhh./........hhh.." + HANDLE,
  sword: "..........hHH/.........hhHh/........hhHh./.......hhHh../......hhHh.../.....hhHh..../.2..hhHh...../.22hhHh....../..22Hh......./...222......./..23.22....../.23........../23...........",
};
const WORN = {
  head: "...hhhhhh.../..hhHHHHhh../.hhHHHHHHhh./.hhHHHHHHhh./.hhhhhhhhhh./.hh......hh./.hh......hh.",
  body: ".hhh....hhh./hhhhhhhhhhhh/hhhHHHHHHhhh/hh.hHHHHh.hh/hh.hHHHHh.hh/...hHHHHh.../...hHHHHh.../...hhhhhh.../...hhhhhh...",
  feet: "..hh....hh../..hh....hh../..hH....hH../..hH....hH../.hhH...hhH../hhhH..hhhH../hhhh..hhhh..",
};
const toned = (art, a, b) => art.replaceAll("h", a).replaceAll("H", b);
const TONE = { wood: "23", stone: "34", iron: "45", moon: "55", hide: "23" };
/** What tools come in, from the worst to the best. `quick` divides how long a thing takes; `lasts` is how much it'll do. */
export const GRADES = { wood: { name: "Wooden", of: "boards", grade: 1, quick: 1.7, lasts: 60 }, stone: { name: "Stone", of: "stone", grade: 2, quick: 2.6, lasts: 132 }, iron: { name: "Iron", of: "iron", grade: 3, quick: 4, lasts: 251 }, moon: { name: "Moonstone", of: "moon", grade: 4, quick: 5.6, lasts: 900 } };
const TOOLS = { pick: ["pick", 3, "For rock, and what’s in it."], axe: ["axe", 3, "For trees and anything wooden. It’ll do in a fight."], spade: ["spade", 1, "For earth, sand, clay and gravel."], sword: ["sword", 2, "For whatever comes out at night."] };
const HURT = { sword: [4, 5, 6, 8], axe: [3, 4, 5, 6], pick: [2, 2, 3, 4], spade: [1, 2, 2, 3] };
const SUITS = { hide: { name: "Hide", of: "hide", guard: [1, 2, 1], lasts: 80 }, iron: { name: "Iron", of: "iron", guard: [2, 5, 2], lasts: 200 }, moon: { name: "Moonstone", of: "moon", guard: [3, 7, 3], lasts: 480 } };
export const PARTS = { head: ["cap", 4], body: ["coat", 7], feet: ["boots", 3] };

const LIST = [
  ["stick", "Stick", "..........23/.........23./........23../.......23.../......23..../.....23...../....23....../...23......./..23......../.23........./23.........."],
  ["coal", "Coal", "...1111..../..111211.../.11211111../.111111211./1121111111./.111121111./..11111111./....11111..", "It burns, and it lights torches."],
  ["ore", "Iron ore", "...3333..../..334433.../.33443333../.333334433./3443334433./.443333333./..33334433./....33333..", "Smelt it in a furnace."],
  ["iron", "Iron bar", ".....444444./....4555554/...4555554./..4555554../.4444444.../.3333333..."],
  ["moon", "Moonstone", "....33..../...3553.../..355553../.35545553./3555455553/3555545553/.35555453./..355553../...3553.../....33....", "It gives a little light of its own."],
  ["thread", "Thread", "..4444..../.4....4.../4..44..4../4.4..4..4./.4..44...4/..4....44./...4444...", "From the things that make webs."],
  ["feather", "Feather", ".........55/.......5554/.....55545./....55455../...55455.../..55455..../..5455...../..455....../.4........./4.........."],
  ["flint", "Flint", "....22..../...2332.../..23332.../.233332.../.233322.../2333322.../23332...../.222......", "Turns up in gravel."],
  ["hide", "Hide", ".33....33./3333333333/.33333333./..333333../..333333../.33333333./3333333333/.33....33."],
  ["powder", "Powder", "...2......../..121..2..../.11211121.../1121112111../111211121112", "What’s left of a puffball. Keep it dry."],
  ["heart", "Stone heart", ".22...22../2332.2332./23333333322/2333553332./.23355332../..233332.../...2332..../....22.....", "It’s still warm."],
  ["apple", "Apple", ".....2..../....2...../..44344.../.4444444../444554444./444544444./444444444./.4444444../..44.44...", "", { food: 4 }],
  ["berries", "Berries", "....2...../...222..../..44.44.../.4444444../.44.44.44./....4444../.....44...", "", { food: 2 }],
  ["bread", "Bread", "...33333..../..3444443.../.344444443../34434443443./34444444443./.333333333..", "", { food: 6 }],
  ["stew", "Mushroom stew", "..444444..../.45544554.../3444444443../33333333333./.333333333../..3333333.../....333.....", "", { food: 7 }],
  ["egg", "Egg", "...55..../..5555.../.555555../.555555../55555555./55555555./.555555../..5555...", "Throw it, or cook with it.", {}],
  ["pie", "Apple pie", "...4444...../.44343443.../4434444344../44443344434./33333333333./.333333333..", "", { food: 9 }],
  ...[["meat", "Raw meat", 2, "33", "..hhhh...../.hhhhhhh.../hhh55hhhh../hh5555hhh../hhh55hhhh../.hhhhhhhh../..hhhhhh..."], ["roast", "Roast meat", 8, "22", "..hhhh...../.hhhhhhh.../hhh55hhhh../hh5555hhh../hhh55hhhh../.hhhhhhhh../..hhhhhh..."], ["bird", "Raw chicken", 2, "44", "......55../.....5.5../..hhh5..../.hhhhh..../hhhhhh..../hhhhhh..../.hhhh....."], ["birdroast", "Roast chicken", 6, "22", "......55../.....5.5../..hhh5..../.hhhhh..../hhhhhh..../hhhhhh..../.hhhh....."], ["fish", "Fish", 2, "44", "....hhh...../..hhhhhh..h./.h1hhhhhhhh./hhhhhhhhhh../.hhhhhhhhhh./...hhhh...h."], ["fishfried", "Fried fish", 6, "23", "....hhh...../..hhhhhh..h./.h1hhhhhhhh./hhhhhhhhhh../.hhhhhhhhhh./...hhhh...h."]]
    .map(([id, name, food, tone, art]) => [id, name, toned(art, ...tone), "", { food }]),
  ["bow", "Bow", "..3333...../..4..333.../..4....33../..4.....33./..4......3./..4......3./..4.....33./..4....33../..4..333.../..3333.....", "Hold to draw it, and let go. It needs arrows.", { bow: true, lasts: 160 }],
  ["arrow", "Arrow", ".........33/........333/.......243./......24.../.....24..../....24...../.5.24....../.554......./5555......./.555......."],
  ["rod", "Fishing rod", "..........23/.........234/........23.4/.......23..4/......23...4/.....23....4/....23.....4/...23.....4./..23......4./.23.......1./23..........", "Cast it into deep water, and pull when it goes under.", { rod: true, lasts: 64 }],
  ["shears", "Shears", ".4......4./.44....44./..44..44../...4444.../....44..../...2332.../..2.33.2../.2..22..2./.22....22.", "For wool, without any harm done.", { shears: true, lasts: 120 }],
];
export const ITEMS = Object.assign(Object.create(null));
const add = (id, name, art, about = "", more = {}) => { ITEMS[id] = { id, name, about, art, tile: FIRST_ITEM + Object.keys(ITEMS).length, item: true, ...more }; };
for (const [id, name, art, about, more] of LIST) add(id, name, art, about, more);
for (const [g, { name, grade, quick, lasts }] of Object.entries(GRADES)) for (const [t, [word, , about]] of Object.entries(TOOLS)) add(`${g}-${t}`, `${name} ${word}`, toned(TOOL[t], ...TONE[g]), about, { tool: t, grade, quick, lasts, hurt: HURT[t][grade - 1] });
for (const [g, { name, guard, lasts }] of Object.entries(SUITS)) Object.entries(PARTS).forEach(([part, [word]], i) => add(`${g}-${part}`, `${name} ${word}`, toned(WORN[part], ...TONE[g]), "Press it to put it on.", { worn: part, guard: guard[i], lasts }));

/** Whatever `id` is, block or not, or undefined if there's no such thing. */
export const kindOf = (id) => ITEMS[id] ?? (M[id] > 0 ? MATS[M[id]] : undefined);
/** Whether it's something anybody could be carrying. */
export const carried = (id) => typeof id === "string" && Boolean(ITEMS[id] || (M[id] > 0 && !MATS[M[id]].wet && id !== "find"));
/** Its picture, and whether it's flat or a block. */
export const pictureOf = (id) => { const m = kindOf(id); return m.item ? { tiles: [m.tile, m.tile, m.tile], flat: true } : { tiles: m.stages || m.id !== "ladder" ? m.tiles : m.tiles, flat: Boolean(m.stages || m.thing || m.plant || ["door", "ladder", "torch", "web"].includes(m.id)) }; };

// --- making. `at` is what you have to be standing near: nothing, a workbench.
const make = (group, gives, many, of, at) => ({ group, gives: [gives, many], of, at });
export const CRAFT = [
  make("First things", "boards", 4, { log: 1 }), make("First things", "stick", 4, { boards: 2 }), make("First things", "bench", 1, { boards: 4 }), make("First things", "torch", 4, { coal: 1, stick: 1 }), make("First things", "chest", 1, { boards: 8 }, "bench"), make("First things", "furnace", 1, { stone: 8 }, "bench"), make("First things", "bed", 1, { wool: 3, boards: 3 }, "bench"),
  ...Object.entries(GRADES).flatMap(([g, { of }]) => Object.entries(TOOLS).map(([t, [, n]]) => make("Tools", `${g}-${t}`, 1, { [of]: n, stick: t === "sword" ? 1 : 2 }, "bench"))),
  make("Tools", "bow", 1, { stick: 3, thread: 3 }, "bench"), make("Tools", "arrow", 4, { flint: 1, stick: 1, feather: 1 }), make("Tools", "rod", 1, { stick: 3, thread: 2 }, "bench"), make("Tools", "shears", 1, { iron: 2 }, "bench"),
  ...Object.entries(SUITS).flatMap(([g, { of }]) => Object.entries(PARTS).map(([part, [, n]]) => make("To wear", `${g}-${part}`, 1, { [of]: n }, "bench"))),
  make("Food", "bread", 1, { barley: 3 }), make("Food", "stew", 1, { mushroom: 2 }), make("Food", "pie", 1, { apple: 2, barley: 1, egg: 1 }, "bench"),
  make("Building", "walling", 2, { stone: 2 }), make("Building", "slate", 4, { stone: 2 }), make("Building", "whitewash", 4, { sand: 1, clay: 1 }), make("Building", "thatch", 2, { grass: 3 }), make("Building", "door", 1, { boards: 3 }), make("Building", "ladder", 3, { stick: 4 }), make("Building", "hurdle", 3, { stick: 4 }), make("Building", "lamp", 2, { glass: 1, coal: 1 }), make("Building", "wool", 1, { thread: 4 }),
  make("Building", "ironblock", 1, { iron: 4 }, "bench"), make("Building", "moonblock", 1, { moon: 4 }, "bench"), make("Building", "keg", 1, { powder: 4, boards: 2 }, "bench"), make("Building", "keeper", 1, { heart: 1, moon: 2, glass: 4 }, "bench"),
];
/** What a furnace turns things into, and what it'll burn, and for how many. */
export const SMELT = { ore: "iron", sand: "glass", clay: "brick", meat: "roast", bird: "birdroast", fish: "fishfried", log: "coal" };
export const FUEL = { coal: 8, log: 2, boards: 1, stick: 0.5 };
export const COOKS = 7; // seconds for one

// --- digging, when it matters what you do it with
const BEST = { stone: "pick", walling: "pick", brick: "pick", slate: "pick", whitewash: "pick", glass: "pick", lamp: "pick", coalore: "pick", ironore: "pick", moonore: "pick", furnace: "pick", ironblock: "pick", moonblock: "pick", ember: "pick", keeper: "pick", log: "axe", boards: "axe", door: "axe", ladder: "axe", bench: "axe", chest: "axe", hurdle: "axe", bed: "axe", keg: "axe", thatch: "axe", turf: "spade", earth: "spade", sand: "spade", clay: "spade", gravel: "spade", find: "spade", leaves: "shears", wool: "shears", web: "sword" };
const NEEDS = { stone: 1, walling: 1, brick: 1, slate: 1, coalore: 1, furnace: 1, ember: 1, ironore: 2, ironblock: 2, moonore: 3, moonblock: 3 };
const SLOW = { pick: 3.6, axe: 3, spade: 2, shears: 2.4, sword: 6 };
/** How long a block takes with a thing in your hand, and whether you'd get anything for it. */
export function digWith(mat, id) {
  const m = MATS[mat], tool = ITEMS[id], best = BEST[m.id], right = Boolean(tool) && best && (tool.tool === best || (best === "shears" && tool.shears));
  return { secs: (m.dig * (SLOW[best] ?? 1)) / (right ? (tool.quick ?? 3) : 1), gets: !NEEDS[m.id] || (tool?.tool === "pick" && tool.grade >= NEEDS[m.id]), needs: NEEDS[m.id] ?? 0 };
}
export const hurtWith = (id) => ITEMS[id]?.hurt ?? 1;
/** What Creative has to choose from, in the order it's shown. */
export const EVERYTHING = [
  ["Ground", ["turf", "earth", "stone", "sand", "clay", "gravel", "coalore", "ironore", "moonore", "ember"]],
  ["Building", ["log", "boards", "walling", "brick", "slate", "glass", "whitewash", "thatch", "wool", "ironblock", "moonblock", "leaves"]],
  ["Fittings", ["torch", "lamp", "door", "ladder", "hurdle", "bench", "furnace", "chest", "bed", "keg", "keeper"]],
  ["Growing", ["grass", "daisies", "mushroom", "bush", "acorn", "cone", "barley", "bulbs", "web"]],
  ["Old things", MATS.filter((m) => m?.thing).map((m) => m.id)],
  ["To use", ["moon-pick", "moon-axe", "moon-spade", "moon-sword", "bow", "rod", "shears"]],
];
