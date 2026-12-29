// Everything that happens in Plot, with no drawing in it: walking, digging, laying, making and the day going by.
import { BLOCK, BURIED, EDGE, GATE, H, HALF, LAST, LEVEL, M, MATS, N, SHAPES, SHUT, SLOPE, STEP, THIN, WAYS, at, bankOf, boxesOf, cell, chance, grewOf, matOf, newLand, newLight, shapeOf, spread, turnOf, upOf } from "./plot-land.js";
import { crop, hourly, since, topUnder, watch, weatherAt } from "./plot-living.js";
const { abs, cos, exp, floor, hypot, max, min, sin, PI } = Math;
export const WIDE = 0.29, TALL = 1.72, EYE = 1.56, REACH = 5, DAY = 14 * 60; // a day is fourteen minutes
export const clamp = (v, a, b) => max(a, min(b, v));
/** What you can make, and out of what. */
export const MAKES = [
  { gives: ["boards", 4], of: { log: 1 } }, { gives: ["walling", 2], of: { stone: 2 } }, { gives: ["slate", 4], of: { stone: 2 } }, { gives: ["brick", 2], of: { clay: 1, sand: 1 } },
  { gives: ["glass", 2], of: { sand: 2 } }, { gives: ["whitewash", 4], of: { sand: 1, clay: 1 } }, { gives: ["thatch", 2], of: { grass: 3 } }, { gives: ["lamp", 2], of: { glass: 1, log: 1 } }, { gives: ["door", 1], of: { boards: 3 } }, { gives: ["ladder", 3], of: { boards: 1 } },
];
const ROW = ["boards", "walling", "slate", "glass", "lamp", "door", "ladder"];
const START = { boards: 60, walling: 60, slate: 50, glass: 12, lamp: 6, door: 1, ladder: 6 };

export function newPlot(saved, seed = 1) {
  const cells = newLand(), first = cells.slice(), light = newLight();
  for (const [i, c] of saved?.cells ?? []) if (mine(i % N, floor(i / (N * N)), floor(i / N) % N)) cells[i] = MATS[matOf(c)] ? c : 0;
  spread(cells, light);
  const w = { cells, first, light, time: 0, hour: saved?.hour ?? 8.6, x: GATE + 0.5, y: 20, z: LAST - 2.5, yaw: 0, pitch: 0.02, vx: 0, vy: 0, vz: 0, ground: false, wet: false, careful: false, eye: 0, stride: 0, run: 0,
    learnt: saved?.learnt ?? 0, have: saved ? Object.fromEntries(Object.entries(saved.have).filter(([id, n]) => M[id] > 0 && !MATS[M[id]].wet && id !== "find" && Number.isSafeInteger(n) && n >= 0)) : { ...START }, row: Array.from({ length: 9 }, (_, i) => { const id = (saved?.row ?? ROW)[i]; return typeof id === "string" && M[id] > 0 ? id : null; }), slot: 0, shape: BLOCK, turn: 0, look: null, dig: 0, digAt: -1, rest: 0, swing: 0, past: [], events: [], dirty: new Set(), flood: [], floodIn: 0, day: saved?.day ?? 0, seed: saved?.seed ?? seed, told: saved?.told ?? [], growing: new Set(), bare: new Set(), falling: [], count: { dug: 0, laid: 0, made: 0 } };
  for (let i = 0; i < cells.length; i++) if (cells[i] !== first[i]) { watch(w, i); if (i >= N * N) watch(w, i - N * N); }
  if (saved?.me) { [w.x, w.y, w.z, w.yaw] = saved.me; w.x = clamp(w.x, EDGE + 0.5, LAST + 0.5); w.z = clamp(w.z, EDGE + 0.5, LAST + 0.5); w.y = clamp(w.y, 1, H); } else w.y = topOf(w, floor(w.x), floor(w.z));
  if (hits(w, w.x, w.y, w.z)) w.y = topOf(w, floor(w.x), floor(w.z));
  return w;
}
/** What to keep: only what's different from the day you came. */
export function savedPlot(w) { const cells = []; for (let i = 0; i < w.cells.length; i++) if (w.cells[i] !== w.first[i]) cells.push([i, w.cells[i]]); return { cells, day: w.day, seed: w.seed, learnt: w.learnt, told: [...w.told], hour: +w.hour.toFixed(2), have: { ...w.have }, row: [...w.row], me: [w.x, w.y, w.z, w.yaw].map((v) => +v.toFixed(2)) }; }
export const get = (w, x, y, z) => (x < 0 || z < 0 || y < 0 || x >= N || z >= N ? M.stone : y >= H ? 0 : w.cells[at(x, y, z)]);
export const topOf = (w, x, z) => { for (let y = H - 1; y > 0; y--) if (boxesOf(get(w, x, y, z)).length) return y + 1; return 1; };
const mine = (x, y, z) => x >= EDGE && x <= LAST && z >= EDGE && z <= LAST && y > 0 && y < H - 1;
export const eyes = (w) => [w.x, w.y + EYE - w.eye, w.z];
export const inHand = (w) => w.row[w.slot];
export const shapeNow = (w) => (MATS[M[inHand(w)]]?.shapes ? w.shape : BLOCK);

function hits(w, x, y, z, tall = TALL) {
  if (x < EDGE + WIDE || z < EDGE + WIDE || x > LAST + 1 - WIDE || z > LAST + 1 - WIDE) return { top: 1e3, under: 0 }; // the wall is as far as it goes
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
export const holdOf = (c, below) => { const m = MATS[matOf(c)]; if (m?.thing) { const d = 1 - topUnder(below); return [[0.2, -d, 0.2, 0.8, 0.55 - d, 0.8]]; } return m?.plant ? [[0.15, 0, 0.15, 0.85, 0.7, 0.85]] : boxesOf(c); };
/** What you're looking at: the first solid thing along a line. */
export function reach(w, [ox, oy, oz], [dx, dy, dz], far = REACH) {
  let [x, y, z] = [floor(ox), floor(oy), floor(oz)]; const s = [dx, dy, dz].map((v) => (v > 0 ? 1 : -1)), d = [dx, dy, dz].map((v) => (v ? abs(1 / v) : 1e9)), t = [ox, oy, oz].map((v, i) => ([dx, dy, dz][i] > 0 ? floor(v) + 1 - v : v - floor(v)) * d[i]);
  for (let i = 0; i < 40; i++) {
    const c = get(w, x, y, z), m = MATS[matOf(c)], parts = holdOf(c, y ? get(w, x, y - 1, z) : 0); let best = null;
    for (const b of parts) { let a = 0, e = far, n = [0, 0, 0]; const o = [ox - x, oy - y, oz - z], v = [dx, dy, dz]; for (let k = 0; k < 3; k++) { if (!v[k]) { if (o[k] < b[k] || o[k] > b[k + 3]) e = -1; continue; } let p = (b[k] - o[k]) / v[k], q = (b[k + 3] - o[k]) / v[k]; if (p > q) [p, q] = [q, p]; if (p > a) { a = p; n = [0, 0, 0]; n[k] = -s[k]; } e = min(e, q); } if (a <= e && (!best || a < best.t)) best = { x, y, z, c, t: a, n, at: [ox + dx * a, oy + dy * a, oz + dz * a] }; }
    if (best) return best;
    const k = t[0] < t[1] ? (t[0] < t[2] ? 0 : 2) : t[1] < t[2] ? 1 : 2; if (t[k] > far) return null; t[k] += d[k]; if (k === 0) x += s[0]; else if (k === 1) y += s[1]; else z += s[2];
  }
  return null;
}

/** Changes cells, and sees to the light. `list` is [x, y, z, what]. */
function change(w, list, { keep = true, took = {}, relight = true } = {}) {
  const was = []; let [x0, x1, z0, z1] = [N, 0, N, 0];
  for (const [x, y, z, c] of list) { const i = at(x, y, z); was.push([i, w.cells[i], c]); w.cells[i] = c; watch(w, i); if (y) watch(w, i - N * N); x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); for (const [p, q] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const [X, Z] = [x + p, z + q]; if (X >= 0 && Z >= 0 && X < N && Z < N) w.dirty.add((Z >> 4) * 8 + (X >> 4)); } }
  if (list.length && relight) for (const one of spread(w.cells, w.light, (x0 + x1) >> 1, (z0 + z1) >> 1, 16 + ((max(x1 - x0, z1 - z0) + 1) >> 1))) w.dirty.add(one);
  if (keep) { w.past.push({ was, took }); if (w.past.length > 80) w.past.shift(); }
  for (const [x, y, z, c] of list) if (y <= LEVEL && !boxesOf(c).length) wetBeside(w, x, y, z);
}
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
/** Water finds its level: anywhere open next to it, and no higher, fills up in a moment. */
function wetBeside(w, x, y, z) { const c = get(w, x, y, z); if (y > LEVEL || matOf(c) === M.water || boxesOf(c).length) return; if (SIDES.some(([a, b, d]) => b >= 0 && matOf(get(w, x + a, y + b, z + d)) === M.water)) w.flood.push([x, y, z]); }
const give = (w, id, n) => { w.have[id] = (w.have[id] ?? 0) + n; if (n > 0 && !w.row.includes(id)) { const free = w.row.findIndex((one) => !one || !w.have[one]); if (free >= 0) w.row[free] = id; } };

function dig(w, look) {
  const { x, y, z, c } = look, m = MATS[matOf(c)], list = [[x, y, z, 0]], took = {}; const gain = (id, n = 1) => { took[id] = (took[id] ?? 0) + n; }, pull = (one, X, Z) => { const p = MATS[matOf(one)]; if (p.stages) for (const [id, n] of Object.entries(crop(one))) gain(id, n); else { gain(p.id); if (p.id === "grass" && chance(X, Z, 130) < 0.2) gain("barley"); } };
  if (m.plant) pull(c, x, z); else if (m.id === "find") { const id = BURIED.get(at(x, y, z)) ?? "earth"; gain(id, id === "bulbs" ? 3 : 1); w.events.push({ type: "found", id, x, y, z }); } else gain(m.gives ?? m.id);
  if (m.id === "door") for (const b of [1, -1]) if (matOf(get(w, x, y + b, z)) === M.door) { list.push([x, y + b, z, 0]); break; }
  { const on = get(w, x, y + 1, z), o = MATS[matOf(on)]; if (o?.plant || o?.thing) { list.push([x, y + 1, z, 0]); if (o.plant) pull(on, x, z); else gain(o.id); } }
  if (m.id === "log" && grewOf(c)) fell(w, x, y, z);
  for (const [id, n] of Object.entries(took)) give(w, id, n);
  change(w, list, { took }); w.count.dug++; w.events.push({ type: "dug", x, y, z, c });
}
/** A tree that's cut comes down, a bit at a time, and it's all yours. */
function fell(w, x, y, z) {
  const LOG = M.log, seen = new Set([at(x, y, z)]), up = [[x, y + 1, z]], logs = [];
  while (up.length) { const [X, Y, Z] = up.pop(), i = at(X, Y, Z), c = get(w, X, Y, Z); if (seen.has(i) || Y >= H || matOf(c) !== LOG || !grewOf(c)) continue; seen.add(i); logs.push([X, Y, Z]); up.push([X, Y + 1, Z], [X + 1, Y, Z], [X - 1, Y, Z], [X, Y, Z + 1], [X, Y, Z - 1]); }
  const leaves = [], others = []; const R = 4;
  for (let Y = max(1, y - 1); Y < min(H, y + 14); Y++) for (let X = x - 8; X <= x + 8; X++) for (let Z = z - 8; Z <= z + 8; Z++) { const c = get(w, X, Y, Z); if (!grewOf(c)) continue; if (matOf(c) === LOG && !seen.has(at(X, Y, Z))) others.push([X, Y, Z]); if (matOf(c) === M.leaves && abs(X - x) <= R && abs(Z - z) <= R) leaves.push([X, Y, Z]); }
  const gone = leaves.filter(([X, Y, Z]) => !others.some(([a, b, c]) => hypot(a - X, b - Y, c - Z) < hypot(x - X, z - Z) + 0.6 && hypot(a - X, c - Z) < 4));
  const all = [...logs, ...gone].filter(([X, Y, Z]) => mine(X, Y, Z)).sort((p, q) => p[1] - q[1]);
  { const top = logs.reduce((p, q) => (q[1] > p[1] ? q : p), [x, y, z]), wide = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([a, b]) => matOf(get(w, top[0] + a, top[1], top[2] + b)) === M.leaves).length; if (logs.length > 2 && gone.length > 6) give(w, wide > 1 ? "acorn" : "cone", 2); }
  if (all.length) w.falling.push({ all, wait: 0.12 });
}
/** Where the thing in your hand would go, and how it would lie: { list, id } or null. */
export function laying(w) {
  const { look } = w, id = inHand(w); if (!look || !id || !(w.have[id] > 0)) return null;
  const m = MATS[M[id]], shape = shapeNow(w), facing = (floor((w.yaw / (PI / 2)) + 0.5) % 4 + 4) % 4, turn = (facing + w.turn) % 4;
  let { x, y, z } = look; const under = MATS[matOf(look.c)], [nx, ny, nz] = look.n;
  // Two halves of the same thing make a whole.
  if (shape === HALF && !bankOf(look.c) && shapeOf(look.c) === HALF && matOf(look.c) === M[id] && ny === (upOf(look.c) ? -1 : 1)) return mine(x, y, z) ? { list: [[x, y, z, cell(M[id])]], id } : null;
  if (under?.stages) return null; if (!under?.plant && !(bankOf(look.c) && ny > 0)) { x += nx; y += ny; z += nz; }
  const here = get(w, x, y, z), there = MATS[matOf(here)]; if (!mine(x, y, z) || (there && !there.wet && (!there.plant || there.stages) && !bankOf(here))) return null;
  let c = cell(M[id], shape, [STEP, SLOPE].includes(shape) ? turn : shape === THIN ? turn & 1 : 0, shape === HALF && (ny < 0 || (ny === 0 && look.at[1] - look.y > 0.5)) ? 1 : 0);
  if (m.id === "door") { const top = MATS[matOf(get(w, x, y + 1, z))]; if ((top && !top.plant) || !boxesOf(get(w, x, y - 1, z)).length) return null; c = cell(M.door, 0, (facing + 2 + w.turn) % 4); }
  if (m.id === "ladder") { const t = ny ? turn : WAYS.findIndex(([a, b]) => a === -nx && b === -nz); if (!SHUT[get(w, x + WAYS[t][0], y, z + WAYS[t][1])]) return null; c = cell(M.ladder, 0, t); }
  if (m.thing) { if (there?.wet || !topUnder(get(w, x, y - 1, z)) || bankOf(here)) return null; c = cell(M[id], 0, facing); }
  if (m.plant && (there?.wet || bankOf(here))) return null;
  if (m.plant && !["turf", "earth"].includes(MATS[matOf(get(w, x, y - 1, z))]?.id)) return null;
  for (const b of boxesOf(c)) if (w.x + WIDE > x + b[0] && w.x - WIDE < x + b[3] && w.z + WIDE > z + b[2] && w.z - WIDE < z + b[5] && w.y + TALL > y + b[1] && w.y < y + b[4] - 1e-3) return null; // you're standing in it
  return { list: m.id === "door" ? [[x, y, z, c], [x, y + 1, z, c]] : [[x, y, z, c]], id };
}
function lay(w) {
  const { look } = w;
  if (look && matOf(look.c) === M.door) return swingDoor(w, look);
  const one = laying(w); if (!one) return false;
  give(w, one.id, -1); change(w, one.list, { took: { [one.id]: -1 } }); w.swing = 1; w.count.laid++; w.events.push({ type: "laid", x: one.list[0][0], y: one.list[0][1], z: one.list[0][2], c: one.list[0][3] }); return true;
}
function swingDoor(w, { x, y, z, c }) { const y0 = matOf(get(w, x, y - 1, z)) === M.door ? y - 1 : y, next = c ^ (1 << 11), list = [[x, y0, z, next], [x, y0 + 1, z, next]]; change(w, list, { keep: false }); if (hits(w, w.x, w.y, w.z)) { change(w, list.map(([a, b, d]) => [a, b, d, c]), { keep: false }); return false; } w.events.push({ type: "door", open: upOf(next) }); return true; }
/** Takes back the last thing you did. */
export function undo(w) {
  const last = w.past.pop(); if (!last) return false;
  if (last.was.some(([i, , c]) => { const now = w.cells[i]; return grewOf(now) && [M.log, M.leaves].includes(matOf(now)) && matOf(now) !== matOf(c); })) return undo(w); // a tree's come up there since
  if (Object.entries(last.took).some(([id, n]) => (w.have[id] ?? 0) < n)) { w.past.push(last); return false; } // you've used it since
  const back = last.was.map(([i, c]) => [i % N, floor(i / (N * N)), floor(i / N) % N, c]);
  for (const [id, n] of Object.entries(last.took)) give(w, id, -n); change(w, back, { keep: false });
  while (hits(w, w.x, w.y, w.z) && w.y < H) w.y += 0.25; w.events.push({ type: "undo" }); return true;
}
export const canMake = (w, one) => Object.entries(one.of).every(([id, n]) => (w.have[id] ?? 0) >= n);
export function make(w, one) { if (!canMake(w, one)) return false; for (const [id, n] of Object.entries(one.of)) w.have[id] -= n; give(w, ...one.gives); w.count.made++; w.events.push({ type: "made" }); return true; }
/** Puts something from your pockets in your hand. */
export function hold(w, id) { const now = w.row.indexOf(id); if (now >= 0) [w.row[now], w.row[w.slot]] = [w.row[w.slot], id]; else w.row[w.slot] = id; }

/** Time goes by, and every hour things grow a little. */
function pass(w, hours) { const was = floor(since(w)); w.hour += hours; if (w.hour >= 24) { w.hour -= 24; w.day++; } if (floor(since(w)) !== was) hourly(w, (list, relight) => change(w, list, { keep: false, relight })); }
/** Waits until an hour of the day, or until `until(w)` is so. Everything goes on growing while you do. */
export function wait(w, hour, until) { for (let i = 0; i < 960; i++) { if (until ? until(w) : false) return true; const left = until ? 1 : (((hour - w.hour) % 24) + 24) % 24 || (i ? 0 : 24); if (left <= 1e-6) return true; pass(w, min(1, left)); if (!until && left <= 1) { w.hour = hour; return true; } } return false; }
export const weather = (w) => weatherAt(since(w), w.seed);
/** One small step of time. `doing`: mx, my, run, dyaw, dpitch, dig, lay, up, down, and single presses jump, slot, by, shape, turn, careful, undo, use. `aim` is a direction to point in when it isn't straight ahead. */
export function step(w, doing, dt) {
  w.time += dt; pass(w, (dt * 24) / DAY);
  w.yaw += doing.dyaw; w.pitch = clamp(w.pitch + doing.dpitch, -1.54, 1.54);
  if (doing.slot !== undefined) w.slot = doing.slot; if (doing.by) w.slot = (w.slot + doing.by + 9) % 9;
  if (doing.shape && MATS[M[inHand(w)]]?.shapes) { w.shape = (w.shape + doing.shape + SHAPES.length) % SHAPES.length; w.turn = 0; } if (doing.turn) w.turn = (w.turn + 1) % 4; if (doing.careful) w.careful = !w.careful; if (doing.undo) undo(w);
  // Walking, swimming and ladders.
  const c = cos(w.yaw), s = sin(w.yaw), long = max(1, hypot(doing.mx, doing.my)), wade = matOf(get(w, floor(w.x), floor(w.y + 0.5), floor(w.z))) === M.water, deep = matOf(get(w, floor(w.x), floor(w.y + 1.1), floor(w.z))) === M.water; if (wade !== w.wet) w.events.push({ type: "splash" }); w.wet = wade;
  const rung = [0.1, 1].some((up) => matOf(get(w, floor(w.x), floor(w.y + up), floor(w.z))) === M.ladder), fast = (w.careful ? 1.9 : doing.run && doing.my > 0 ? 6.6 : 4.2) * (deep ? 0.55 : wade ? 0.7 : 1);
  const wx = ((doing.mx * c - doing.my * s) / long) * fast, wz = ((-doing.mx * s - doing.my * c) / long) * fast, grip = 1 - exp(-dt * (w.ground ? 14 : 5)); w.vx += (wx - w.vx) * grip; w.vz += (wz - w.vz) * grip; w.run += ((doing.run && doing.my > 0 && !w.careful ? 1 : 0) - w.run) * (1 - exp(-dt * 8));
  const X = walk(w, w.vx * dt, 0), Z = walk(w, 0, w.vz * dt), stopped = X || Z; if (X) w.vx = 0; if (Z) w.vz = 0;
  if (rung) w.vy = doing.up || (doing.my > 0 && (stopped || w.pitch > 0.35)) ? 2.8 : doing.my < 0 && !w.ground ? -2.6 : w.careful ? 0 : max(w.vy - 20 * dt, -1.4);
  else if (deep) w.vy += ((doing.up ? 2.4 : -0.9) - w.vy) * (1 - exp(-dt * 4)); else if (wade && doing.up && stopped) w.vy = 5; else w.vy = max(-40, w.vy - 22 * dt);
  if ((doing.jump || (doing.hop && stopped)) && (w.ground || w.late > 0) && !deep) { w.vy = 7.35; w.ground = false; w.late = 0; w.events.push({ type: "jump" }); }
  const was = w.vy, y = w.y + w.vy * dt, hit = hits(w, w.x, y, w.z), stood = w.ground; w.ground = false;
  if (!hit) w.y = y; else if (w.vy <= 0) { if (hit.top < w.y + 0.02) w.y = max(hit.top, y); w.vy = 0; w.ground = true; if (!stood && was < -5) w.events.push({ type: "land", hard: min(1, -was / 14) }); } else w.vy = 0;
  if (stood && !w.ground && w.vy <= 0 && !rung) { for (let d = 0.08; d < 0.56; d += 0.08) { const h2 = hits(w, w.x, w.y - d, w.z); if (h2) { if (h2.top < w.y) { w.eye -= w.y - h2.top; w.y = h2.top; } w.ground = true; w.vy = 0; break; } } } // down a step without a drop
  w.late = w.ground ? 0.1 : max(0, (w.late ?? 0) - dt); w.eye *= exp(-dt * 14);
  const moved = hypot(w.vx, w.vz) * dt, foot = floor(w.stride); if (w.ground) w.stride += moved / (1.55 + w.run * 0.5); if (floor(w.stride) !== foot) w.events.push({ type: "step", c: get(w, floor(w.x), floor(w.y - 0.05), floor(w.z)), wet: wade });
  // Hands.
  const cp = cos(w.pitch); w.look = reach(w, eyes(w), doing.aim ?? [-s * cp, sin(w.pitch), -c * cp]); w.rest = max(0, w.rest - dt); w.swing = max(0, w.swing - dt * 4.5);
  const { look } = w, i = look && mine(look.x, look.y, look.z) ? at(look.x, look.y, look.z) : -1;
  if (!doing.dig || i < 0) { w.dig = 0; w.digAt = -1; if (doing.dig && w.swing <= 0) w.swing = 1; } else { if (w.digAt !== i) { w.dig = 0; w.digAt = i; } if (w.rest <= 0) { const { dig: secs } = MATS[matOf(look.c)]; if (w.swing <= 0) { w.swing = 1; w.events.push({ type: "chip", c: look.c, at: look.at, n: look.n }); } w.dig += dt / secs; if (w.dig >= 1) { dig(w, look); w.dig = 0; w.digAt = -1; w.rest = 0.09; w.look = null; } } }
  if (doing.use && look && matOf(look.c) === M.door) swingDoor(w, look);
  if (doing.lay && !doing.dig && w.look) { if (doing.laid || w.time - (w.laidAt ?? -9) > 0.24) { w.laidAt = w.time; lay(w); } }
  // What carries on by itself.
  if (w.flood.length && (w.floodIn -= dt) <= 0) { w.floodIn = 0.14; const now = w.flood.splice(0); const fill = now.filter(([a, b, d]) => matOf(get(w, a, b, d)) !== M.water && !boxesOf(get(w, a, b, d)).length); if (fill.length) { change(w, fill.map(([a, b, d]) => [a, b, d, M.water]), { keep: false }); for (const [a, b, d] of fill) for (const [p, q, r] of SIDES) if (q <= 0) wetBeside(w, a + p, b + q, d + r); w.events.push({ type: "fill" }); } }
  for (const one of w.falling) if ((one.wait -= dt) <= 0) { one.wait = 0.07; const now = one.all.splice(0, max(3, Math.ceil(one.all.length / 7))), list = []; for (const [a, b, d] of now) { const c2 = get(w, a, b, d); if (!grewOf(c2) || ![M.log, M.leaves].includes(matOf(c2))) continue; if (matOf(c2) === M.log) give(w, "log", 1); list.push([a, b, d, 0]); } if (list.length) { change(w, list, { keep: false }); w.events.push({ type: "fell", list }); } }
  w.falling = w.falling.filter((one) => one.all.length);
}
