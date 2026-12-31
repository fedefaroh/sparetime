// Everything that happens in Plot, with no drawing in it: walking, digging, laying, making and the day going by.
import { BEASTS, HARD, aimedAt, burst, drop, keptBeasts, liveOn, newBeast, stock, strike } from "./plot-beasts.js";
import { deepLand } from "./plot-deep.js";
import { COOKS, FUEL, ITEMS, PARTS, SMELT, carried, digWith, hurtWith, kindOf } from "./plot-items.js";
import { REALM, anywhere, at, changes, get, highAt, mark, openUp, placeOf, read, spread, spreadField, write } from "./plot-beyond.js";
import { BLOCK, BURIED, GATE, H, HALF, LAST, LEVEL, M, MATS, N, SHAPES, SHUT, SLOPE, STEP, THIN, WAYS, bankOf, boxesOf, cell, chance, drawnOf, grewOf, matOf, newLand, shapeOf, turnOf, upOf } from "./plot-land.js";
import { crop, hourly, since, topUnder, watch, weatherAt } from "./plot-living.js";
const { abs, cos, exp, floor, hypot, max, min, random, sin, PI } = Math;
export const SKY = 420; // how high you can fly
export const WIDE = 0.29, TALL = 1.72, EYE = 1.56, REACH = 5, DAY = 14 * 60; // a day is fourteen minutes
export const clamp = (v, a, b) => max(a, min(b, v));
/** What you can make, and out of what. */
export const MAKES = [
  { gives: ["boards", 4], of: { log: 1 } }, { gives: ["walling", 2], of: { stone: 2 } }, { gives: ["slate", 4], of: { stone: 2 } }, { gives: ["brick", 2], of: { clay: 1, sand: 1 } },
  { gives: ["glass", 2], of: { sand: 2 } }, { gives: ["whitewash", 4], of: { sand: 1, clay: 1 } }, { gives: ["thatch", 2], of: { grass: 3 } }, { gives: ["lamp", 2], of: { glass: 1, log: 1 } }, { gives: ["door", 1], of: { boards: 3 } }, { gives: ["ladder", 3], of: { boards: 1 } },
];
const ROW = ["boards", "walling", "slate", "glass", "lamp", "door", "ladder"];
const START = { boards: 60, walling: 60, slate: 50, glass: 12, lamp: 6, door: 1, ladder: 6 };
/** The three ways to have a plot. "quiet" is the first one there was, and nothing about it changes. */
export const MODES = ["quiet", "survive", "create"];
const FIRST_ROW = { quiet: ROW, survive: [], create: ["boards", "walling", "brick", "glass", "torch", "door", "turf", "log", "moon-pick"] };
export const FULL = 20, BREATH = 12;
const counts = (from, known = carried) => Object.fromEntries(Object.entries(from ?? {}).filter(([id, n]) => known(id) && Number.isSafeInteger(n) && n >= 0));

export function newPlot(saved, seed = 1, mode = "quiet") {
  const deep = mode === "quiet" ? null : deepLand(saved?.seed ?? seed), cells = deep ? deep.cells : newLand(), first = cells.slice(), light = { sky: new Uint8Array(cells.length).fill(15), lamp: new Uint8Array(cells.length) };
  for (const [i, c] of saved?.cells ?? []) if (i < cells.length && mine(...placeOf(i))) cells[i] = MATS[matOf(c)] ? c : 0;
  const w = { cells, first, light, time: 0, hour: saved?.hour ?? 8.6, x: GATE + 0.5, y: 20, z: LAST - 2.5, yaw: 0, pitch: 0.02, vx: 0, vy: 0, vz: 0, ground: false, wet: false, careful: false, eye: 0, stride: 0, run: 0,
    learnt: saved?.learnt ?? 0, have: saved ? counts(saved.have) : mode === "quiet" ? { ...START } : {}, row: Array.from({ length: 9 }, (_, i) => { const id = (saved?.row ?? FIRST_ROW[mode])[i]; return typeof id === "string" && kindOf(id) ? id : null; }), slot: 0, shape: BLOCK, turn: 0, look: null, dig: 0, digAt: -1, rest: 0, swing: 0, past: [], events: [], dirty: new Set(), flood: [], floodIn: 0, day: saved?.day ?? 0, seed: saved?.seed ?? seed, told: saved?.told ?? [], flag: saved?.flag ?? null, growing: new Set(), bare: new Set(), falling: [], count: { dug: 0, laid: 0, made: 0 },
    mode, hard: HARD[saved?.hard] ? saved.hard : 1, hp: saved?.hp ?? FULL, food: saved?.food ?? FULL, breath: BREATH, safe: 0, dead: false, fly: false, drawn: 0, eating: 0, guard: false, cast: null, heal: 0, starve: 0, drop: 0, beasts: [], flying: [], drops: [], fuses: [], beaten: (saved?.beaten ?? []).filter((id) => BEASTS[id]),
    worn: counts(saved?.worn, (id) => ITEMS[id]?.lasts), wear: Object.fromEntries(Object.entries(saved?.wear ?? {}).filter(([part, one]) => PARTS[part] && ITEMS[one?.[0]]?.worn === part && one[1] > 0)), chests: {}, furnaces: {}, home: null, kept: false }; w.onLand = (i) => { watch(w, i); if (i >= N * N) watch(w, at(...placeOf(i).map((v, k) => v - (k === 1 ? 1 : 0)))); };
  openUp(w, saved?.beyond, deep ? w.seed : null); spreadField(w);
  w.give = (id, n) => give(w, id, n); w.hurtYou = (much, from, by) => hurtYou(w, much, from, by);
  for (let i = 0; i < cells.length; i++) if (cells[i] !== first[i]) w.onLand(i);
  if (saved?.me && abs(saved.me[0]) < REALM && abs(saved.me[2]) < REALM) { [w.x, w.y, w.z, w.yaw] = saved.me; w.y = clamp(w.y, 1, SKY); w.fly = mode === "create" && Boolean(saved.fly); } else w.y = topOf(w, floor(w.x), floor(w.z));
  if (!w.fly && hits(w, w.x, w.y, w.z)) w.y = topOf(w, floor(w.x), floor(w.z));
  if (mode !== "quiet") settle(w, saved, deep);
  return w;
}
/** Puts back everything that only Survival and Creative have. Anything that doesn't match what's in the ground is left out. */
function settle(w, saved, deep) {
  for (const [i, have] of Object.entries(saved?.chests ?? deep.chests)) if (matOf(read(w, Number(i))) === M.chest) w.chests[i] = counts(have);
  for (const [i, f] of Object.entries(saved?.furnaces ?? {})) if (matOf(read(w, Number(i))) === M.furnace) w.furnaces[i] = { what: SMELT[f.what] ? f.what : null, many: SMELT[f.what] ? f.many : 0, left: f.left, t: 0, done: counts(f.done) };
  if (saved) { for (const [id, x, y, z, hp, small, shorn] of saved.beasts ?? []) if (BEASTS[id]) newBeast(w, id, clamp(x, -REALM, REALM), clamp(y, 1, H), clamp(z, -REALM, REALM), { hp: clamp(hp, 1, BEASTS[id].hp), small, shorn: Boolean(shorn) }); } else stock(w, deep.hall);
  for (const [x, y, z, have] of saved?.packs ?? []) w.drops.push({ id: "chest", many: 1, pack: counts(have), x, y, z, vx: 0, vy: 0, vz: 0, age: 1 });
  w.home = saved?.home && matOf(get(w, ...saved.home)) === M.bed ? saved.home : null; w.hall = deep.hall; w.kept = anywhere(w, M.keeper);
}
/** What to keep: only what's different from the day you came. */
export function savedPlot(w) { const cells = []; for (let i = 0; i < w.cells.length; i++) if (w.cells[i] !== w.first[i]) cells.push([i, w.cells[i]]); const beyond = changes(w); return { cells, ...(beyond.length ? { beyond } : {}), ...(w.fly ? { fly: true } : {}), day: w.day, seed: w.seed, learnt: w.learnt, told: [...w.told], ...(w.flag ? { flag: w.flag } : {}), hour: +w.hour.toFixed(2), have: { ...w.have }, row: [...w.row], me: [w.x, w.y, w.z, w.yaw].map((v) => +v.toFixed(2)), ...(w.mode === "quiet" ? {} : more(w)) }; }
const more = (w) => ({ hard: w.hard, hp: max(1, Math.ceil(w.hp)), food: +w.food.toFixed(1), worn: { ...w.worn }, wear: { ...w.wear }, chests: { ...w.chests }, furnaces: { ...w.furnaces }, beasts: keptBeasts(w), beaten: [...w.beaten], home: w.home, packs: w.drops.filter((d) => d.pack).map((d) => [+d.x.toFixed(1), +d.y.toFixed(1), +d.z.toFixed(1), d.pack]) });
/** Whether there's enough of something. In Creative there always is. */
export const has = (w, id, n = 1) => (w.mode === "create" ? carried(id) : (w.have[id] ?? 0) >= n);
export { get };
export const topOf = (w, x, z) => { for (let y = highAt(w, x, z); y > 0; y--) if (boxesOf(get(w, x, y, z)).length) return y + 1; return 1; };
const mine = (x, y, z) => abs(x) < REALM && abs(z) < REALM && y > 0 && y < H - 1; // all of it's yours
export const eyes = (w) => [w.x, w.y + EYE - w.eye, w.z];
export const inHand = (w) => w.row[w.slot];
export const shapeNow = (w) => (MATS[M[inHand(w)]]?.shapes ? w.shape : BLOCK);

function hits(w, x, y, z, tall = TALL) {
  let hit = null;
  for (let X = floor(x - WIDE); X <= floor(x + WIDE); X++) for (let Z = floor(z - WIDE); Z <= floor(z + WIDE); Z++) for (let Y = floor(y); Y <= floor(y + tall); Y++) for (const b of boxesOf(get(w, X, Y, Z)))
    if (x + WIDE > X + b[0] && x - WIDE < X + b[3] && z + WIDE > Z + b[2] && z - WIDE < Z + b[5] && y + tall > Y + b[1] && y < Y + b[4] - 1e-6) { hit ??= { top: -1, under: 1e3 }; hit.top = max(hit.top, Y + b[4]); hit.under = min(hit.under, Y + b[1]); }
  return hit;
}
function walk(w, dx, dz) {
  if (!dx && !dz) return false;
  const [x, z] = [w.x + dx, w.z + dz], hit = hits(w, x, w.y, z);
  if (w.careful && w.ground && !hit && !hits(w, x, w.y - 0.6, z, 0.6)) return true; // it won't let you walk off an edge
  if (!hit) { w.x = x; w.z = z; return false; }
  if (w.ground && hit.top - w.y <= 0.56 && !hits(w, x, hit.top, z)) { w.eye += hit.top - w.y; w.y = hit.top; w.x = x; w.z = z; return false; } // up a step without a jump
  return true;
}
/** The part of a thing you can point at, which for something growing isn't solid. */
export const holdOf = (c, below) => { const m = MATS[matOf(c)]; if (m?.thing) { const d = 1 - topUnder(below); return [[0.2, -d, 0.2, 0.8, 0.55 - d, 0.8]]; } return m?.plant ? [[0.15, 0, 0.15, 0.85, 0.7, 0.85]] : m?.light ? drawnOf(c) : boxesOf(c); };
/** What you're looking at: the first solid thing along a line. */
export function reach(w, [ox, oy, oz], [dx, dy, dz], far = REACH) {
  let [x, y, z] = [floor(ox), floor(oy), floor(oz)]; const s = [dx, dy, dz].map((v) => (v > 0 ? 1 : -1)), d = [dx, dy, dz].map((v) => (v ? abs(1 / v) : 1e9)), t = [ox, oy, oz].map((v, i) => ([dx, dy, dz][i] > 0 ? floor(v) + 1 - v : v - floor(v)) * d[i]);
  for (let i = 0; i < max(40, far * 2); i++) {
    const c = get(w, x, y, z), m = MATS[matOf(c)], parts = holdOf(c, y ? get(w, x, y - 1, z) : 0); let best = null;
    for (const b of parts) { let a = 0, e = far, n = [0, 0, 0]; const o = [ox - x, oy - y, oz - z], v = [dx, dy, dz]; for (let k = 0; k < 3; k++) { if (!v[k]) { if (o[k] < b[k] || o[k] > b[k + 3]) e = -1; continue; } let p = (b[k] - o[k]) / v[k], q = (b[k + 3] - o[k]) / v[k]; if (p > q) [p, q] = [q, p]; if (p > a) { a = p; n = [0, 0, 0]; n[k] = -s[k]; } e = min(e, q); } if (a <= e && (!best || a < best.t)) best = { x, y, z, c, t: a, n, at: [ox + dx * a, oy + dy * a, oz + dz * a] }; }
    if (best) return best;
    const k = t[0] < t[1] ? (t[0] < t[2] ? 0 : 2) : t[1] < t[2] ? 1 : 2; if (t[k] > far) return null; t[k] += d[k]; if (k === 0) x += s[0]; else if (k === 1) y += s[1]; else z += s[2];
  }
  return null;
}

/** Changes cells, and sees to the light. `list` is [x, y, z, what]. */
function change(w, list, { keep = true, took = {}, relight = true } = {}) {
  const was = []; let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9];
  for (const [x, y, z, c] of list) { const i = at(x, y, z); was.push([i, get(w, x, y, z), c]); write(w, x, y, z, c); w.onLand(i); x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); mark(w, x, z); }
  if (list.length && relight) for (const one of spread(w, (x0 + x1) >> 1, (z0 + z1) >> 1, 16 + ((max(x1 - x0, z1 - z0) + 1) >> 1))) w.dirty.add(one);
  if (w.mode !== "quiet") for (const [i, before, c] of was) { if (matOf(before) === M.keeper || matOf(c) === M.keeper) w.kept = anywhere(w, M.keeper); if (matOf(c) === matOf(before)) continue; delete w.chests[i]; delete w.furnaces[i]; if (matOf(c) === M.chest) w.chests[i] = {}; }
  if (keep && w.mode !== "survive") { w.past.push({ was, took }); if (w.past.length > 80) w.past.shift(); }
  for (const [x, y, z, c] of list) if (y <= LEVEL && !boxesOf(c).length) wetBeside(w, x, y, z);
}
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
/** Water finds its level: anywhere open next to it, and no higher, fills up in a moment. */
function wetBeside(w, x, y, z) { const c = get(w, x, y, z); if (y > LEVEL || matOf(c) === M.water || boxesOf(c).length) return; if (SIDES.some(([a, b, d]) => b >= 0 && matOf(get(w, x + a, y + b, z + d)) === M.water)) w.flood.push([x, y, z]); }
const give = (w, id, n) => { if (w.mode === "create") return; w.have[id] = (w.have[id] ?? 0) + n; if (n > 0 && !w.row.includes(id)) { const free = w.row.findIndex((one) => !one || !w.have[one]); if (free >= 0) w.row[free] = id; } };

function dig(w, look) {
  const { x, y, z, c } = look, m = MATS[matOf(c)], list = [[x, y, z, 0]], took = {}; const gain = (id, n = 1) => { took[id] = (took[id] ?? 0) + n; }, pull = (one, X, Z) => { const p = MATS[matOf(one)]; if (p.stages) for (const [id, n] of Object.entries(crop(one, w.mode !== "quiet"))) gain(id, n); else { gain(p.id); if (p.id === "grass" && chance(X, Z, 130) < 0.2) gain("barley"); } };
  const held = inHand(w), much = w.mode === "survive" ? digWith(matOf(c), held) : null, inside = { ...w.chests[at(x, y, z)], ...w.furnaces[at(x, y, z)]?.done };
  if (much && !much.gets) { w.events.push({ type: "wasted", id: m.id, needs: much.needs }); } else if (m.plant && !m.gives) pull(c, x, z); else if (m.id === "find") { const id = BURIED.get(at(x, y, z)) ?? "earth"; gain(id, id === "bulbs" ? 3 : 1); w.events.push({ type: "found", id, x, y, z }); } else if (much && m.id === "leaves" && !ITEMS[held]?.shears) { const r = random(); if (r < 0.05) gain("apple"); else if (r < 0.1) gain("stick"); } else gain(m.gives ?? m.id);
  if (much && m.id === "gravel" && random() < 0.28) { gain("gravel", -1); gain("flint"); }
  for (const [id, n] of Object.entries(inside)) gain(id, n);
  if (m.id === "door") for (const b of [1, -1]) if (matOf(get(w, x, y + b, z)) === M.door) { list.push([x, y + b, z, 0]); break; }
  { const on = get(w, x, y + 1, z), o = MATS[matOf(on)]; if (o?.light && !upOf(on)) { list.push([x, y + 1, z, 0]); gain("torch"); } if (o?.plant || o?.thing) { list.push([x, y + 1, z, 0]); if (o.plant && !o.gives) pull(on, x, z); else gain(o.gives ?? o.id); } }
  WAYS.forEach(([a, b], t) => { const on = get(w, x - a, y, z - b); if (matOf(on) === M.torch && upOf(on) && turnOf(on) === t) { list.push([x - a, y, z - b, 0]); gain("torch"); } }); // a torch comes off with its wall
  if (m.id === "log" && grewOf(c)) fell(w, x, y, z);
  for (const [id, n] of Object.entries(took)) if (!n) delete took[id]; else give(w, id, n);
  if (much && held && ITEMS[held]?.lasts && !m.plant) tire(w, held);
  if (w.mode === "survive") w.food -= 0.012;
  change(w, list, { took: w.mode === "create" ? {} : took }); w.count.dug++; w.events.push({ type: "dug", x, y, z, c });
}
/** A tree that's cut comes down, a bit at a time, and it's all yours. */
function fell(w, x, y, z) {
  const LOG = M.log, seen = new Set([at(x, y, z)]), up = [[x, y + 1, z]], logs = [];
  while (up.length) { const [X, Y, Z] = up.pop(), i = at(X, Y, Z), c = get(w, X, Y, Z); if (seen.has(i) || Y >= H || matOf(c) !== LOG || !grewOf(c)) continue; seen.add(i); logs.push([X, Y, Z]); up.push([X, Y + 1, Z], [X + 1, Y, Z], [X - 1, Y, Z], [X, Y, Z + 1], [X, Y, Z - 1]); }
  const leaves = [], others = []; const R = 4;
  for (let Y = max(1, y - 1); Y < min(H, y + 14); Y++) for (let X = x - 8; X <= x + 8; X++) for (let Z = z - 8; Z <= z + 8; Z++) { const c = get(w, X, Y, Z); if (!grewOf(c)) continue; if (matOf(c) === LOG && !seen.has(at(X, Y, Z))) others.push([X, Y, Z]); if (matOf(c) === M.leaves && abs(X - x) <= R && abs(Z - z) <= R) leaves.push([X, Y, Z]); }
  const gone = leaves.filter(([X, Y, Z]) => !others.some(([a, b, c]) => hypot(a - X, b - Y, c - Z) < hypot(x - X, z - Z) + 0.6 && hypot(a - X, c - Z) < 4));
  const all = [...logs, ...gone].filter(([X, Y, Z]) => mine(X, Y, Z)).sort((p, q) => p[1] - q[1]);
  { const top = logs.reduce((p, q) => (q[1] > p[1] ? q : p), [x, y, z]), wide = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([a, b]) => matOf(get(w, top[0] + a, top[1], top[2] + b)) === M.leaves).length; if (logs.length > 2 && gone.length > 6) { give(w, wide > 1 ? "acorn" : "cone", 2); if (wide > 1 && w.mode !== "quiet") give(w, "apple", 1 + floor(random() * 2)); } }
  if (all.length) w.falling.push({ all, wait: 0.12 });
}
/** Where the thing in your hand would go, and how it would lie: { list, id } or null. */
export function laying(w) {
  const { look } = w, id = inHand(w); if (!look || !id || !has(w, id) || !(M[id] > 0)) return null;
  const m = MATS[M[id]], shape = shapeNow(w), facing = (floor((w.yaw / (PI / 2)) + 0.5) % 4 + 4) % 4, turn = (facing + w.turn) % 4;
  let { x, y, z } = look; const under = MATS[matOf(look.c)], [nx, ny, nz] = look.n;
  // Two halves of the same thing make a whole.
  if (shape === HALF && !bankOf(look.c) && shapeOf(look.c) === HALF && matOf(look.c) === M[id] && ny === (upOf(look.c) ? -1 : 1)) return mine(x, y, z) ? { list: [[x, y, z, cell(M[id])]], id } : null;
  if (under?.stages) return null; if (!under?.plant && !(bankOf(look.c) && ny > 0)) { x += nx; y += ny; z += nz; }
  const here = get(w, x, y, z), there = MATS[matOf(here)]; if (!mine(x, y, z) || (there && !there.wet && (!there.plant || there.stages) && !bankOf(here))) return null;
  let c = cell(M[id], shape, [STEP, SLOPE].includes(shape) ? turn : shape === THIN ? turn & 1 : 0, shape === HALF && (ny < 0 || (ny === 0 && look.at[1] - look.y > 0.5)) ? 1 : 0);
  if (m.id === "door") { const top = MATS[matOf(get(w, x, y + 1, z))]; if ((top && !top.plant) || !boxesOf(get(w, x, y - 1, z)).length) return null; c = cell(M.door, 0, (facing + 2 + w.turn) % 4); }
  if (m.id === "ladder") { const t = ny ? turn : WAYS.findIndex(([a, b]) => a === -nx && b === -nz); if (!SHUT[get(w, x + WAYS[t][0], y, z + WAYS[t][1])]) return null; c = cell(M.ladder, 0, t); }
  if (["furnace", "chest", "bed", "bench"].includes(m.id)) c = cell(M[id], 0, facing); if (m.id === "hurdle") c = cell(M.hurdle, 0, turn & 1);
  if (m.light) { if (ny < 0 || there?.wet) return null; const t = ny ? 0 : WAYS.findIndex(([a, b]) => a === -nx && b === -nz); if (ny ? !topUnder(get(w, x, y - 1, z)) : !SHUT[get(w, x + WAYS[t][0], y, z + WAYS[t][1])]) return null; c = cell(M.torch, 0, t, ny ? 0 : 1); }
  if (m.anywhere && topUnder(get(w, x, y - 1, z)) < 1) return null;
  if (m.thing) { if (there?.wet || !topUnder(get(w, x, y - 1, z)) || bankOf(here)) return null; c = cell(M[id], 0, facing); }
  if (m.plant && (there?.wet || bankOf(here))) return null;
  if (m.plant && !m.anywhere && !["turf", "earth"].includes(MATS[matOf(get(w, x, y - 1, z))]?.id)) return null;
  for (const b of boxesOf(c)) if (w.x + WIDE > x + b[0] && w.x - WIDE < x + b[3] && w.z + WIDE > z + b[2] && w.z - WIDE < z + b[5] && w.y + TALL > y + b[1] && w.y < y + b[4] - 1e-3) return null; // you're standing in it
  return { list: m.id === "door" ? [[x, y, z, c], [x, y + 1, z, c]] : [[x, y, z, c]], id };
}
function lay(w) {
  const { look } = w;
  if (look && matOf(look.c) === M.door) return swingDoor(w, look);
  const one = laying(w); if (!one) return false;
  give(w, one.id, -1); change(w, one.list, { took: w.mode === "create" ? {} : { [one.id]: -1 } }); w.swing = 1; w.count.laid++; w.events.push({ type: "laid", x: one.list[0][0], y: one.list[0][1], z: one.list[0][2], c: one.list[0][3] }); return true;
}
function swingDoor(w, { x, y, z, c }) { const y0 = matOf(get(w, x, y - 1, z)) === M.door ? y - 1 : y, next = c ^ (1 << 11), list = [[x, y0, z, next], [x, y0 + 1, z, next]]; change(w, list, { keep: false }); if (hits(w, w.x, w.y, w.z)) { change(w, list.map(([a, b, d]) => [a, b, d, c]), { keep: false }); return false; } w.events.push({ type: "door", open: upOf(next) }); return true; }
/** Takes back the last thing you did. */
export function undo(w) {
  const last = w.mode === "survive" ? null : w.past.pop(); if (!last) return false;
  if (last.was.some(([i, , c]) => { const now = read(w, i); return grewOf(now) && [M.log, M.leaves].includes(matOf(now)) && matOf(now) !== matOf(c); })) return undo(w); // a tree's come up there since
  if (Object.entries(last.took).some(([id, n]) => (w.have[id] ?? 0) < n)) { w.past.push(last); return false; } // you've used it since
  const back = last.was.map(([i, c]) => [...placeOf(i), c]);
  for (const [id, n] of Object.entries(last.took)) give(w, id, -n); change(w, back, { keep: false });
  while (hits(w, w.x, w.y, w.z) && w.y < H) w.y += 0.25; w.events.push({ type: "undo" }); return true;
}
export const canMake = (w, one) => (!one.at || nearBench(w)) && Object.entries(one.of).every(([id, n]) => (w.have[id] ?? 0) >= n);
export function make(w, one) { if (!canMake(w, one)) return false; for (const [id, n] of Object.entries(one.of)) w.have[id] -= n; give(w, ...one.gives); w.count.made++; w.events.push({ type: "made", id: one.gives[0] }); return true; }
/** Puts something from your pockets in your hand. */
export function hold(w, id) { const now = w.row.indexOf(id); if (now >= 0) [w.row[now], w.row[w.slot]] = [w.row[w.slot], id]; else w.row[w.slot] = id; }

/** Time goes by, and every hour things grow a little. */
function pass(w, hours) { const was = floor(since(w)); w.hour += hours; if (w.hour >= 24) { w.hour -= 24; w.day++; } if (w.mode !== "quiet") burn(w, (hours * DAY) / 24); if (floor(since(w)) !== was) hourly(w, (list, relight) => change(w, list, { keep: false, relight })); }
/** Waits until an hour of the day, or until `until(w)` is so. Everything goes on growing while you do. */
export function wait(w, hour, until) { for (let i = 0; i < 960; i++) { if (until ? until(w) : false) return true; const left = until ? 1 : (((hour - w.hour) % 24) + 24) % 24 || (i ? 0 : 24); if (left <= 1e-6) return true; pass(w, min(1, left)); if (!until && left <= 1) { w.hour = hour; return true; } } return false; }
export const weather = (w) => w.skies ?? weatherAt(since(w), w.seed);

// --- what only Survival and Creative have
/** Whether there's a workbench to stand at. */
export function nearBench(w) { for (let y = -2; y <= 2; y++) for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) if (matOf(get(w, floor(w.x) + x, floor(w.y) + y, floor(w.z) + z)) === M.bench) return true; return false; }
/** A tool wears a little, and one day it's done. */
function tire(w, id) { if (w.mode !== "survive") return; w.worn[id] = (w.worn[id] ?? 0) + 1; if (w.worn[id] >= ITEMS[id].lasts) { delete w.worn[id]; give(w, id, -1); w.events.push({ type: "broke", id }); } }
/** How much is left of the one you're using, from 0 to 1. */
export const leftOf = (w, id) => (ITEMS[id]?.lasts ? 1 - (w.worn[id] ?? 0) / ITEMS[id].lasts : 1);
export const guardOf = (w) => Object.values(w.wear).reduce((n, [id]) => n + ITEMS[id].guard, 0);
/** Something's hurt you. What you're wearing takes some of it, and a sword held up takes more. */
function hurtYou(w, much, from, by) {
  if (w.mode !== "survive" || w.dead || w.safe > 0) return; let n = much; const hit = BEASTS[by] || by === "burst";
  if (BEASTS[by]) n *= HARD[w.hard].hits; if (hit) { if (w.guard && by !== "burst") { n *= 0.35; w.events.push({ type: "blocked" }); } n *= 1 - guardOf(w) * 0.055; for (const [part, [id, left]] of Object.entries(w.wear)) { if (left > 1) w.wear[part] = [id, left - 1]; else { delete w.wear[part]; w.events.push({ type: "broke", id }); } } }
  if (n <= 0) return; w.hp -= n; w.safe = 0.5; w.heal = 0; if (from) { const d = hypot(w.x - from[0], w.z - from[2]) || 1, push = w.guard ? 3 : 7; w.vx += ((w.x - from[0]) / d) * push; w.vz += ((w.z - from[2]) / d) * push; if (w.ground) w.vy = 3.4; }
  w.events.push({ type: "hurt", much: n, by }); if (w.hp > 0) return;
  w.hp = 0; w.dead = true; w.by = by; const pack = Object.fromEntries(Object.entries(w.have).filter(([, k]) => k > 0)); for (const [id] of Object.values(w.wear)) pack[id] = (pack[id] ?? 0) + 1; if (Object.keys(pack).length) w.drops.push({ id: "chest", many: 1, pack, x: w.x, y: max(1, w.y) + 0.3, z: w.z, vx: 0, vy: 2, vz: 0, age: 0 }); w.have = {}; w.wear = {}; w.worn = {}; w.events.push({ type: "died", by });
}
/** Up again, at your bed if you've got one, and it's morning. */
export function wake(w) {
  if (!w.dead) return; const spot = w.home && matOf(get(w, ...w.home)) === M.bed ? w.home : null; w.home = spot; [w.x, w.z] = spot ? [spot[0] + 0.5, spot[2] + 0.5] : [GATE + 0.5, LAST - 2.5]; w.y = spot ? spot[1] + 0.6 : topOf(w, floor(w.x), floor(w.z)); while (hits(w, w.x, w.y, w.z) && w.y < H) w.y += 0.25;
  Object.assign(w, { dead: false, hp: FULL, food: FULL, breath: BREATH, safe: 3, vx: 0, vy: 0, vz: 0, cast: null, drawn: 0, flying: [] }); w.beasts = w.beasts.filter((b) => !BEASTS[b.id].bad || BEASTS[b.id].stays); for (const b of w.beasts) if (BEASTS[b.id].stays) Object.assign(b, { hp: BEASTS[b.id].hp, asleep: true, angry: false }); wait(w, 6.5);
}
/** Bed: it's where you'll wake from now on, and at night it's morning straight away. */
function sleep(w, { x, y, z }) {
  w.home = [x, y, z]; const night = w.hour >= 18.8 || w.hour < 5.6; if (!night) return w.events.push({ type: "told", what: "day" });
  if (w.mode === "survive" && w.beasts.some((b) => BEASTS[b.id].bad && b.angry && hypot(b.x - w.x, b.z - w.z) < 12)) return w.events.push({ type: "told", what: "near" });
  w.beasts = w.beasts.filter((b) => !BEASTS[b.id].bad || BEASTS[b.id].stays); wait(w, 6.5); w.food = max(3, w.food - 3); if (w.food > 6) w.hp = min(FULL, w.hp + 8); w.cast = null; return w.events.push({ type: "slept" });
}
/** Every furnace gets on with it. */
export function burn(w, secs) { for (const f of Object.values(w.furnaces)) { let left = secs; while (f.what && f.many > 0 && f.left >= 1 && left > 0) { const go = min(left, COOKS - f.t); f.t += go; left -= go; if (f.t >= COOKS - 1e-9) { f.t = 0; f.many--; f.left -= 1; f.done[SMELT[f.what]] = (f.done[SMELT[f.what]] ?? 0) + 1; if (!f.many) f.what = null; } } } }
export const furnaceAt = (w, i) => (w.furnaces[i] ??= { what: null, many: 0, left: 0, t: 0, done: {} });
/** Puts things in to cook, as many as there are, or fuel, one at a time. */
export function cook(w, i, id) { const f = furnaceAt(w, i); if (!SMELT[id] || !has(w, id) || (f.what && f.what !== id)) return false; const n = w.mode === "create" ? 1 : min(16, w.have[id]); give(w, id, -n); f.what = id; f.many += n; return true; }
export function stoke(w, i, id) { const f = furnaceAt(w, i); if (!FUEL[id] || !has(w, id)) return false; give(w, id, -1); f.left += FUEL[id]; return true; }
export function collect(w, i) { const f = furnaceAt(w, i); for (const [id, n] of Object.entries(f.done)) give(w, id, n); f.done = {}; }
/** Into a chest, or out of it again: all there is of one thing. */
export function stash(w, i, id) { const c = w.chests[i]; if (!c || !has(w, id)) return false; const n = w.mode === "create" ? 1 : w.have[id]; c[id] = (c[id] ?? 0) + n; give(w, id, -n); return true; }
export function fetch(w, i, id) { const c = w.chests[i]; if (!c?.[id]) return false; give(w, id, c[id]); if (w.mode === "create") hold(w, id); delete c[id]; return true; }
/** Puts on something to wear, or takes it off again. */
export function putOn(w, id) { const part = ITEMS[id]?.worn; if (!part || !has(w, id)) return false; takeOff(w, part); w.wear[part] = [id, ITEMS[id].lasts - (w.worn[id] ?? 0)]; delete w.worn[id]; give(w, id, -1); return true; }
export function takeOff(w, part) { const one = w.wear[part]; if (!one) return false; delete w.wear[part]; give(w, one[0], 1); w.worn[one[0]] = ITEMS[one[0]].lasts - one[1]; return true; }

/** The second hand: what right-click does, before anything's laid. True if it did something. `first` is the moment it's pressed. */
function reachFor(w, first, aim, dt) {
  const id = inHand(w), item = has(w, id ?? "") ? ITEMS[id] : null, { look } = w;
  if (first && w.facing) { const { b } = w.facing, k = BEASTS[b.id];
    if (b.id === "sheep" && item?.shears && !b.shorn && b.small <= 0) { b.shorn = 1; drop(w, "wool", 1 + floor(random() * 3), b.x, b.y + 1, b.z); tire(w, id); w.events.push({ type: "shorn", x: b.x, y: b.y + 0.7, z: b.z }); return true; }
    if (k.eats?.includes(id) && has(w, id) && b.fed <= 0) { if (b.small > 0) b.small *= 0.7; else if (b.had > 0) return true; else b.fed = 25; give(w, id, -1); b.hp = k.hp; b.scared = 0; w.events.push({ type: "fed", x: b.x, y: b.y + k.tall, z: b.z }); w.swing = 1; return true; } }
  if (first && look && !w.careful) { const m = MATS[matOf(look.c)], i = at(look.x, look.y, look.z);
    if (["chest", "furnace", "bench"].includes(m.id)) { w.events.push({ type: "open", what: m.id, i }); return true; }
    if (m.id === "bed") { sleep(w, look); return true; }
    if (m.id === "keg") { if (!w.fuses.some((f) => f.x === look.x && f.y === look.y && f.z === look.z)) { w.fuses.push({ x: look.x, y: look.y, z: look.z, left: 3 }); w.events.push({ type: "fuse", x: look.x, y: look.y, z: look.z }); } return true; }
    if (m.id === "bush" && shapeOf(look.c) === 2) { give(w, "berries", 2 + floor(random() * 2)); change(w, [[look.x, look.y, look.z, cell(M.bush, 0)]], { keep: false }); w.events.push({ type: "picked", id: "berries" }); return true; } }
  if (!item) return false;
  if (item.food) { if (w.mode !== "survive" || w.food >= FULL - 0.5) return true; if (!w.eating) w.eating = 0.001; w.eating += dt; if (w.eating >= 0.95) { w.eating = 0; give(w, id, -1); w.food = min(FULL, w.food + item.food); w.events.push({ type: "ate", id }); } else if (floor(w.eating * 5) !== floor((w.eating - dt) * 5)) w.events.push({ type: "bite" }); return true; }
  if (item.bow) { if (has(w, "arrow")) w.drawn = min(1, w.drawn + dt / 0.85); else if (first) w.events.push({ type: "told", what: "arrows" }); return true; }
  if (item.tool === "sword") { w.guard = true; return true; }
  if (!first) return true;
  if (item.worn) { if (w.mode === "survive") { putOn(w, id); w.events.push({ type: "wore", id }); } return true; }
  if (id === "egg") { shoot(w, "egg", aim, 15, 1); give(w, "egg", -1); w.swing = 1; return true; }
  if (item.rod) { cast(w, aim); return true; }
  return true;
}
function shoot(w, id, [dx, dy, dz], fast, much) { const [x, y, z] = eyes(w); w.flying.push({ id, x: x + dx * 0.4, y: y - 0.08 + dy * 0.4, z: z + dz * 0.4, vx: dx * fast, vy: dy * fast + 1.2, vz: dz * fast, much, from: "you", age: 0 }); w.events.push({ type: "shot" }); }
/** Casts a line, or pulls it in. */
function cast(w, [dx, dy, dz]) {
  if (w.cast) { const { bite, x, z } = w.cast, y = LEVEL + 0.9; if (bite > 0) { const r = random(), id = r < 0.86 ? "fish" : r < 0.93 ? "thread" : "stick"; give(w, id, 1); w.events.push({ type: "caught", id, x, y, z }); } else w.events.push({ type: "splash" }); w.cast = null; tire(w, "rod"); return; }
  const [ox, oy, oz] = eyes(w); for (let t = 1; t < 14; t += 0.2) { const [x, y, z] = [ox + dx * t, oy + dy * t - t * t * 0.018, oz + dz * t], c = get(w, floor(x), floor(y), floor(z)); if (matOf(c) === M.water) { w.cast = { x, y: LEVEL + 0.86, z, wait: 4 + random() * 11, bite: 0 }; w.swing = 1; w.events.push({ type: "splash" }); return; } if (boxesOf(c).length) break; } w.events.push({ type: "told", what: "water" });
}
/** Food, breath, and getting better. */
function body(w, doing, dt) {
  w.safe = max(0, w.safe - dt); if (w.mode !== "survive") return; const long = hypot(w.vx, w.vz);
  w.food = max(0, w.food - dt * (0.0125 + (w.run > 0.5 && long > 5 ? 0.03 : 0) + (long > 1 ? 0.004 : 0))); const under = matOf(get(w, floor(w.x), floor(w.y + EYE), floor(w.z))) === M.water;
  w.breath = under ? w.breath - dt : min(BREATH, w.breath + dt * 6); if (w.breath < 0) { w.breath = 1; hurtYou(w, 2, null, "water"); }
  if (matOf(get(w, floor(w.x), floor(w.y - 0.1), floor(w.z))) === M.ember && w.ground && !w.careful) hurtYou(w, 1, null, "heat");
  if (w.food > 13 && w.hp < FULL) { w.heal += dt; if (w.heal > 2.6) { w.heal = 0; w.hp = min(FULL, w.hp + 1); w.food -= 0.35; } }
  if (w.food <= 0) { w.starve += dt; if (w.starve > 4) { w.starve = 0; if (w.hp > 2) hurtYou(w, 1, null, "hunger"); } }
}

/** One small step of time. `doing`: mx, my, run, dyaw, dpitch, dig, lay, up, down, and single presses jump, slot, by, shape, turn, careful, undo, use. `aim` is a direction to point in when it isn't straight ahead. */
/** Holds the best thing you've got for whatever's in front of you: a sword for a monster, a pick for rock. */
export function fitTool(w) {
  if (w.mode === "quiet") return; const { facing, look } = w; if (!facing && !look) return;
  const mine2 = Object.keys(ITEMS).filter((id) => (ITEMS[id].tool || ITEMS[id].shears) && has(w, id)), score = (id) => { if (facing) return ITEMS[id].tool === "axe" ? hurtWith(id) - 0.5 : hurtWith(id); const { gets, secs } = digWith(matOf(look.c), id); return (gets ? 100 : 0) - secs; };
  const best = mine2.sort((a, b) => score(b) - score(a))[0]; if (!best || (!facing && score(best) <= score(null))) return;
  const at2 = w.row.indexOf(best); if (at2 >= 0) w.slot = at2; else { const free = w.row.findIndex((id) => !id || !has(w, id)); if (free >= 0) w.slot = free; hold(w, best); }
}
export function step(w, doing, dt) {
  if (w.dead) return;
  w.time += dt; pass(w, (dt * 24) / DAY);
  w.yaw += doing.dyaw; w.pitch = clamp(w.pitch + doing.dpitch, -1.54, 1.54);
  if (doing.slot !== undefined) w.slot = doing.slot; if (doing.by) w.slot = (w.slot + doing.by + 9) % 9;
  if (doing.shape && MATS[M[inHand(w)]]?.shapes) { w.shape = (w.shape + doing.shape + SHAPES.length) % SHAPES.length; w.turn = 0; } if (doing.turn) w.turn = (w.turn + 1) % 4; if (doing.let && w.mode === "survive" && (w.have[inHand(w)] ?? 0) > 0) { const id = inHand(w); give(w, id, -1); drop(w, id, 1, w.x - sin(w.yaw) * 0.6, w.y + 1.3, w.z - cos(w.yaw) * 0.6, { vx: -sin(w.yaw) * 5, vz: -cos(w.yaw) * 5, vy: 2, age: -1 }); }
  if (doing.fit) fitTool(w); if (doing.careful && !w.fly) w.careful = !w.careful; if (doing.undo) undo(w);
  if (w.mode === "create" && doing.jump) { if (w.time - (w.tapped ?? -9) < 0.3) { w.fly = !w.fly; w.careful = false; w.vy = 0; w.tapped = -9; w.events.push({ type: w.fly ? "flies" : "lands" }); } else w.tapped = w.time; }
  // Walking, swimming and ladders.
  const c = cos(w.yaw), s = sin(w.yaw), long = max(1, hypot(doing.mx, doing.my)), wade = matOf(get(w, floor(w.x), floor(w.y + 0.5), floor(w.z))) === M.water, deep = matOf(get(w, floor(w.x), floor(w.y + 1.1), floor(w.z))) === M.water; if (wade !== w.wet) w.events.push({ type: "splash" }); w.wet = wade;
  const rung = [0.1, 1].some((up) => matOf(get(w, floor(w.x), floor(w.y + up), floor(w.z))) === M.ladder), fast = (w.careful ? 1.9 : doing.run && doing.my > 0 ? 6.6 : 4.2) * (w.fly ? 2.3 : deep ? 0.55 : wade ? 0.7 : 1) * (w.drawn > 0 || w.eating > 0 || w.guard ? 0.5 : 1) * (w.mode === "survive" && w.food < 5 && doing.run && !w.careful ? 0.64 : 1);
  const wx = ((doing.mx * c - doing.my * s) / long) * fast, wz = ((-doing.mx * s - doing.my * c) / long) * fast, grip = 1 - exp(-dt * (w.ground ? 14 : 5)); w.vx += (wx - w.vx) * grip; w.vz += (wz - w.vz) * grip; w.run += ((doing.run && doing.my > 0 && !w.careful ? 1 : 0) - w.run) * (1 - exp(-dt * 8));
  const X = walk(w, w.vx * dt, 0), Z = walk(w, 0, w.vz * dt), stopped = X || Z; if (X) w.vx = 0; if (Z) w.vz = 0;
  if (w.fly) w.vy += (((doing.up ? 8 : 0) - (doing.down ? 8 : 0)) - w.vy) * (1 - exp(-dt * 10)); else if (rung) w.vy = doing.up || (doing.my > 0 && (stopped || w.pitch > 0.35)) ? 2.8 : doing.my < 0 && !w.ground ? -2.6 : w.careful ? 0 : max(w.vy - 20 * dt, -1.4);
  else if (deep) w.vy += ((doing.up ? 2.4 : -0.9) - w.vy) * (1 - exp(-dt * 4)); else if (wade && doing.up && stopped) w.vy = 5; else w.vy = max(-40, w.vy - 22 * dt);
  if ((doing.jump || (doing.hop && stopped)) && (w.ground || w.late > 0) && !deep && !w.fly) { w.vy = 7.35; w.ground = false; w.late = 0; w.events.push({ type: "jump" }); }
  const was = w.vy, y = w.y + w.vy * dt, hit = hits(w, w.x, y, w.z), stood = w.ground; w.ground = false;
  if (!hit) w.y = y; else if (w.vy <= 0) { if (hit.top < w.y + 0.02) w.y = max(hit.top, y); w.vy = 0; w.ground = true; if (w.fly && doing.down) { w.fly = false; w.events.push({ type: "lands" }); } if (!stood && was < -5) w.events.push({ type: "land", hard: min(1, -was / 14) }); if (was < -12.6 && !wade) hurtYou(w, floor((was * was) / 44 - 2.6), null, "fall"); } else w.vy = 0;
  if (stood && !w.ground && w.vy <= 0 && !rung) { for (let d = 0.08; d < 0.56; d += 0.08) { const h2 = hits(w, w.x, w.y - d, w.z); if (h2) { if (h2.top < w.y) { w.eye -= w.y - h2.top; w.y = h2.top; } w.ground = true; w.vy = 0; break; } } } // down a step without a drop
  w.late = w.ground ? 0.1 : max(0, (w.late ?? 0) - dt); w.eye *= exp(-dt * 14);
  const moved = hypot(w.vx, w.vz) * dt, foot = floor(w.stride); if (w.ground) w.stride += moved / (1.55 + w.run * 0.5); if (floor(w.stride) !== foot) w.events.push({ type: "step", c: get(w, floor(w.x), floor(w.y - 0.05), floor(w.z)), wet: wade });
  // Hands.
  const cp = cos(w.pitch), aim = doing.aim ?? [-s * cp, sin(w.pitch), -c * cp]; w.look = reach(w, eyes(w), aim); w.y = min(w.y, SKY); w.rest = max(0, w.rest - dt); w.swing = max(0, w.swing - dt * 4.5);
  const { look } = w, i = look && mine(look.x, look.y, look.z) ? at(look.x, look.y, look.z) : -1;
  w.facing = w.beasts.length ? aimedAt(w, eyes(w), aim, min(3.4, look ? look.t : 9)) : null; w.hitIn = max(0, (w.hitIn ?? 0) - dt);
  if (w.facing && doing.dig) { w.dig = 0; w.digAt = -1; if (w.hitIn <= 0) { const id = has(w, inHand(w) ?? "") ? inHand(w) : null, hard2 = w.vy < -1 && !w.ground ? 1.5 : 1; w.swing = 1; w.hitIn = ITEMS[id]?.tool === "axe" ? 0.75 : 0.5; strike(w, w.facing.b, w.mode === "create" ? 99 : Math.ceil(hurtWith(id) * hard2), [w.x, w.y, w.z]); if (ITEMS[id]?.tool) tire(w, id); w.food -= 0.02; } }
  else if (!doing.dig || i < 0) { w.dig = 0; w.digAt = -1; if (doing.dig && w.swing <= 0) w.swing = 1; } else { if (w.digAt !== i) { w.dig = 0; w.digAt = i; } if (w.rest <= 0) { const secs = w.mode === "create" ? 0.05 : w.mode === "survive" ? digWith(matOf(look.c), has(w, inHand(w) ?? "") ? inHand(w) : null).secs * (deep ? 3 : 1) : MATS[matOf(look.c)].dig; if (w.swing <= 0) { w.swing = 1; w.events.push({ type: "chip", c: look.c, at: look.at, n: look.n }); } w.dig += dt / secs; if (w.dig >= 1) { dig(w, look); w.dig = 0; w.digAt = -1; w.rest = w.mode === "create" ? 0.2 : 0.09; w.look = null; } } }
  if (doing.use && look && matOf(look.c) === M.door) swingDoor(w, look);
  let busy = false; if (w.mode !== "quiet") {
    const wasDrawn = w.drawn; w.guard = false; const press = doing.use && look && ["chest", "furnace", "bench", "bed", "keg", "bush"].includes(MATS[matOf(look.c)]?.id); if ((doing.lay || press) && !doing.dig) busy = reachFor(w, Boolean(doing.laid) || press, aim, dt); else w.eating = 0;
    if (wasDrawn > 0 && (w.drawn === wasDrawn && !(doing.lay && ITEMS[inHand(w)]?.bow))) { if (wasDrawn > 0.25 && ITEMS[inHand(w)]?.bow && has(w, "arrow")) { shoot(w, "arrow", aim, 11 + 21 * wasDrawn, Math.ceil(2 + 7 * wasDrawn)); give(w, "arrow", -1); tire(w, "bow"); } w.drawn = 0; }
    if (w.cast) { const q = w.cast; if (inHand(w) !== "rod" || hypot(q.x - w.x, q.z - w.z) > 15) w.cast = null; else if (q.bite > 0) { q.bite -= dt; if (q.bite <= 0) q.wait = 4 + random() * 9; } else if ((q.wait -= dt) <= 0) { q.bite = 1.3; w.events.push({ type: "bites" }); } }
    for (const f of w.fuses) if ((f.left -= dt) <= 0) { f.out = true; if (matOf(get(w, f.x, f.y, f.z)) === M.keg) { change(w, [[f.x, f.y, f.z, 0]], { keep: false }); burst(w, f.x + 0.5, f.y + 0.5, f.z + 0.5, 3.6, 22, true, change); } } w.fuses = w.fuses.filter((f) => !f.out);
    liveOn(w, dt, change); body(w, doing, dt); if (w.dead) return;
  }
  if (doing.lay && !doing.dig && !busy && w.look && !w.facing) { if (doing.laid || w.time - (w.laidAt ?? -9) > 0.24) { w.laidAt = w.time; lay(w); } }
  // What carries on by itself.
  if (w.flood.length && (w.floodIn -= dt) <= 0) { w.floodIn = 0.14; const now = w.flood.splice(0); const fill = now.filter(([a, b, d]) => matOf(get(w, a, b, d)) !== M.water && !boxesOf(get(w, a, b, d)).length); if (fill.length) { change(w, fill.map(([a, b, d]) => [a, b, d, M.water]), { keep: false }); for (const [a, b, d] of fill) for (const [p, q, r] of SIDES) if (q <= 0) wetBeside(w, a + p, b + q, d + r); w.events.push({ type: "fill" }); } }
  for (const one of w.falling) if ((one.wait -= dt) <= 0) { one.wait = 0.07; const now = one.all.splice(0, max(3, Math.ceil(one.all.length / 7))), list = []; for (const [a, b, d] of now) { const c2 = get(w, a, b, d); if (!grewOf(c2) || ![M.log, M.leaves].includes(matOf(c2))) continue; if (matOf(c2) === M.log) give(w, "log", 1); list.push([a, b, d, 0]); } if (list.length) { change(w, list, { keep: false }); w.events.push({ type: "fell", list }); } }
  w.falling = w.falling.filter((one) => one.all.length);
}
