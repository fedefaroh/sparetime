import assert from "node:assert/strict";
import { test } from "node:test";
import { CLEAR, HILL, HUNG, LEAKS, MAST, PANES, REDS, autos, boxes, glass } from "../src/lib/blackout-mast.js";
import { boxOf, createArrival, gather } from "../src/lib/blackout-arrive.js";
import { OTHERS, createEverybody } from "../src/lib/blackout-everybody.js";
import { landed } from "../src/lib/blackout-hits.js";
import { MAPS, beside, cast, clear, createNight, lightAt, path, step, visit } from "../src/lib/blackout-rules.js";
import { TO, createTeams, freshSpot } from "../src/lib/blackout-teams.js";
import { PLACES } from "../src/lib/blackout-valley.js";
import { worthOn } from "../src/lib/blackout-words.js";

const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { mx: 0, my: 0, dyaw: 0, dpitch: 0 };
const run = (w, s, i = still, each) => { for (let k = 0; k < s * 60; k++) { step(w, { ...i }, 1 / 60); each?.(); w.events.length = 0; } };
const night = () => { const w = createNight({ random: seeded(1), place: "mast" }); run(w, 0.05); return w; };
const mid = (g) => [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2];
const { match, ramp } = HILL;
const shoot = (w, g, n, far) => { visit(HILL); const at = mid(g), from = at.map((v, i) => v + n[i] * far); for (let k = 0; k < 4 && !w.broken?.[g.i]?.down; k++) { const h = cast(...from, ...n.map((v) => -v), 6); landed(w, from, h ? from.map((v, i) => v - n[i] * h.t) : at.map((v, i) => v - n[i] * 0.3), h ? [h.nx, h.ny, h.nz] : null, h?.box); } return w.broken?.[g.i]; };
const ROUND = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];

test("every window, dial, dish, crate and lamp breaks, up to the last red one", () => {
  for (const g of glass) { assert.equal(glass[g.i], g); if (g.auto !== undefined || g.holds) continue; const ways = g.zs ? [[0, 0, g.zs]] : g.face !== undefined ? [[-g.s, 0, 0]] : ROUND; assert.ok(ways.some((n) => [1.6, 0.9].some((far) => shoot(night(), g, n, far)?.down)), `${g.kind} ${mid(g)}`); }
  assert.equal(glass.filter((g) => g.kind === "bulb").length, REDS.length); assert.equal(glass.filter((g) => g.kind === "dish").length, 7); assert.equal(HILL.lanterns.length, HUNG.length + 3);
});
test("there's glass in every bay of the station: some you can see through, and the rest have a light to go on behind them", () => {
  assert.equal(CLEAR - PANES, 9); assert.ok(glass.slice(PANES, CLEAR).every((g) => g.clear)); assert.ok(glass.slice(0, PANES).every((g) => g.lit && g.wait > 0)); assert.ok(PANES >= 12);
  visit(HILL); for (const g of glass.slice(PANES, CLEAR)) { const [x, y, z] = mid(g); assert.ok(clear(x, y, z + 0.6, x, y, z - 0.6), `${x}`); }
});
test("the plow and the van break all over, and nothing's parked inside anything else", () => {
  assert.deepEqual(autos.map((one) => one.kind), ["plough", "van"]);
  for (const one of autos) for (const g of one.glass) { const at = mid(g), n = g.way ?? (g.kind === "tire" ? [g.side, 0, 0] : g.kind === "light" ? [0, 0, Math.sign(at[2] - one.z)] : [Math.sign(at[0] - one.x), 0, 0]); const own = one.kind === "plough" && g.kind === "light" && at[1] > 2.7 ? [0, 1, 0] : n; assert.ok(shoot(night(), g, own, 1.2)?.down, `${one.kind} ${g.kind} ${at}`); }
  for (const q of boxes.filter((b) => b.auto !== undefined)) for (const o of boxes) if (o.auto === undefined && !["under"].includes(o.kind)) assert.ok(!(q.x0 < o.x1 && q.x1 > o.x0 && q.z0 < o.z1 && q.z1 > o.z0 && q.y1 > o.y0 && q.y0 < o.y1), `${q.kind} ${o.kind}`);
});
test("the fuel tanks run from where they're hit, and never blow up", () => {
  assert.equal(LEAKS.length, 2); const w = night(), box = boxes.find((b) => b.kind === "tank"), hp = w.hp; landed(w, [-22.4, 1.5, -47], [-22.4, 1.5, box.z1], [0, 0, 1], box); assert.equal(w.broken[LEAKS[0].i].at.length, 1); run(w, 1); assert.equal(w.hp, hp); assert.ok(!w.broken[LEAKS[0].i].down);
});
test("the way up is up the stairs, once round and never in from the side, and the way down's the same", () => {
  visit(HILL);
  for (const [x, z] of [[0, -5], [-9, -95], [0, -95], [25, -75]]) for (const to of [match.lever, ...match.perch]) {
    const way = path(x, z, to[0], to[1], match.dear, 0, to[2]); assert.ok(way.length, `${x},${z} ${to}`); assert.ok(Math.abs(way.at(-1)[2] - to[2]) < 0.4, `${way.at(-1)} ${to}`);
    const first = way.findIndex((p) => p[2] > 0.1); assert.ok(way.slice(0, first + 1).some((p) => Math.hypot(p[0] - ramp.foot[0][0], p[1] - ramp.foot[0][1]) < 0.8), "by the foot of them");
    for (let k = first + 1; k < way.length; k++) assert.ok(way[k][2] >= way[k - 1][2] - 0.01, "always up");
  }
  const down = path(match.lever[0], match.lever[1], 0, -60, null, MAST.floor, 0); assert.ok(down.length && down.at(-1)[2] === 0); for (let k = 1; k < down.length; k++) assert.ok(down[k][2] <= down[k - 1][2] + 0.01);
  for (let k = 0; k < 3; k++) { const to = match.perch[k]; assert.deepEqual(beside(...to).map((v) => Math.round(v)), to.map((v) => Math.round(v))); }
});
test("somebody can walk to the top and back down again", () => {
  const w = createEverybody({ random: seeded(2), place: "mast", who: [2] }), e = w.crew[0], to = match.lever; w.nudge = 999; Object.assign(w, { x: 28, z: -4 }); let top = 0;
  Object.assign(e, { x: 0, z: -84, y: 0, foe: null, goal: to, way: path(0, -84, to[0], to[1], null, 0, to[2]), stay: 5, perched: true, until: 0 }); run(w, 32, still, () => { w.hp = 100; top = Math.max(top, e.y); }); assert.ok(top > 11.9, `${top}`);
  Object.assign(e, { foe: null, perched: true, goal: [0, -70], way: path(e.x, e.z, 0, -70, null, e.y, 0), stay: 30, until: 0, noise: null }); let low = 99; run(w, 32, still, () => { w.hp = 100; low = Math.min(low, e.y); }); assert.ok(low < 0.1, `${low}`);
});
test("you can walk up to the top yourself with somebody of yours behind you", () => {
  const w = createTeams({ random: seeded(3), place: "mast" }); w.crew = w.crew.filter((e) => e.by); assert.equal(w.crew.length, 2); let way = null, top = 0;
  Object.assign(w, { x: 0, z: -86 }); w.crew.forEach((e, k) => Object.assign(e, { x: k ? -2 : 2, z: -84, y: 0, way: [] })); way = path(w.x, w.z, ...match.perch[1].slice(0, 2), null, 0, 6); let high = 0;
  for (let t = 0; t < 60 * 60; t++) { const q = way[0]; let i = still; if (q) { const d = Math.hypot(q[0] - w.x, q[1] - w.z); if (d < 0.3) way.shift(); w.yaw = Math.atan2(-(q[0] - w.x), -(q[1] - w.z)); i = { ...still, my: 1 }; } step(w, { ...i }, 1 / 60); w.events.length = 0; high = Math.max(high, w.y); top = Math.max(top, ...w.crew.map((e) => e.y)); }
  assert.ok(high > 5.9, `${high}`); assert.ok(top > 2.5, `nobody came up: ${top}`); assert.ok(w.crew.some((e) => e.y < 0.5), "and one's at the foot");
});
test("both ways are played here, and everybody starts somewhere they can stand", () => {
  assert.ok(PLACES.every((one) => one.ways)); visit(HILL); for (const [x, z] of [...HILL.apart, ...match.rows.flat()]) { const [a, b, y] = beside(x, z); assert.ok(Math.hypot(a - x, b - z) < 1 && !y, `${x},${z}`); assert.ok(path(0, -5, x, z).length, `${x},${z}`); }
  const w = createEverybody({ random: seeded(3), place: "mast", who: OTHERS.map((_, n) => n) }), all = [w, ...w.crew]; assert.equal(w.crew.length, 10); for (const a of all) for (const b of all) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 9);
});
test("the switch at the top lights the hill for everybody, and each lamp of it can be shot out", () => {
  const w = createTeams({ random: seeded(4), place: "mast" }), g = HILL.lanterns.find((o) => o.x0 < -9 && o.z0 > -54 && o.z0 < -52), at = () => lightAt(w, mid(g)[0] + 1, 1.2, mid(g)[2]); w.crew = []; const dark = at(); Object.assign(w, { x: match.lever[0], z: match.lever[1], y: MAST.floor, yaw: 0 }); run(w, 0.2); run(w, 1.6, { ...still, use: true });
  assert.ok(w.power); const lit = at(); assert.ok(lit > dark + 0.25, `${dark} ${lit}`); w.broken = { [g.i]: { down: true, at: [] } }; assert.ok(at() < lit - 0.15);
  const low = createTeams({ random: seeded(4), place: "mast" }); low.crew = []; Object.assign(low, { x: match.lever[0], z: match.lever[1], y: 0 }); run(low, 2, { ...still, use: true }); assert.ok(!low.power, "not from underneath it");
});
test("teams: a match ends, people go up the mast, they say where, and nobody comes back where they can be seen", () => {
  const w = createTeams({ random: seeded(5), place: "mast" }), said = new Set(); let t = 0, up = 0;
  while (!["done", "lost"].includes(w.state) && t++ < 60 * 900) { step(w, still, 1 / 60); for (const s of w.says) said.add(s.text); w.events.length = 0; if (t % 30 === 0) up += w.crew.filter((e) => !e.dead && e.y > 2).length; if (t % 900 === 0) for (const side of [0, 1]) { const [x, z] = freshSpot(w, side), foes = [w.me, ...w.crew].filter((o) => o.side !== side && !o.dead); assert.ok(foes.every((o) => !clear(x, 1.5, z, o.x, o.you ? w.eye : (o.y ?? 0) + 1.5, o.z))); } }
  assert.equal(Math.max(...w.sides), TO); assert.ok(up > 20, `${up}`); const lines = [...said].join(" "); assert.match(lines, /mast|station|landing|plow|van/); assert.doesNotMatch(lines, /street|row|runway|undefined/);
});
test("everywhere on the hill has a name", () => { const say = (x, z, y = 0) => match.where({ x: 0, z: 0 }, { x, z, y }); for (const [x, z, y, name] of [[2.75, -97.75, 3, "on the first landing"], [-2.75, -97.75, 6, "on the second landing"], [-2.75, -92.25, 9, "on the third landing"], [0, -96, 12, "at the top of the mast"], [0, -95, 0, "at the foot of the mast"], [-6, -53, 0, "in the station"], [20, -57, 0, "in the generator shed"], [-20, -20, 0, "this side of the station, on the left"], [14, -90, 0, "past the station, on the right"]]) assert.equal(say(x, z, y), name); });
test("getting there: everybody's on the hill, clear of everything, and inside the picture", () => {
  const w = createArrival("mast"), solid = boxes.filter((b) => b.y0 < 1.8);
  for (const teams of [false, true]) for (const tall of [false, true]) { const [W, H] = tall ? [391, 560] : [1280, 620]; gather(w, { teams, home: [], on: null, tall, aspect: W / H, dt: 0 }).forEach(({ n, spot }) => { const e = w.people.get(n), [l, , r] = boxOf(spot, w, W, H); assert.ok(l > -12 && r < W + 12, `${n} ${l} ${r}`); assert.ok(clear(w.x, w.eye, w.z, e.x, 1.2, e.z), `${n} is behind something`); for (const b of solid) assert.ok(Math.hypot(Math.max(b.x0 - e.x, 0, e.x - b.x1), Math.max(b.z0 - e.z, 0, e.z - b.z1)) > 0.2, `${n} is in a ${b.kind}`); }); }
});
test("its own job is still all there, and a landing's lamp shot out in the middle of it stays out", () => { const w = night(); assert.ok(w.crew.length >= 8 && w.raise); assert.equal(MAPS.mast, HILL); const at = HILL.job.landings[0]; w.raise.n = 1; const spot = [at.lamp[0], 1.2, at.lamp[2] - 3], lit = lightAt(w, ...spot); w.broken = { [at.i]: { down: true, at: [] } }; assert.ok(lightAt(w, ...spot) < lit - 0.2); });
test("what's worth knowing is about the mast", () => { for (const way of ["everybody", "teams"]) { const all = worthOn(way, "mast"); assert.equal(all.length, 6); assert.doesNotMatch(all.join(" "), /yard|road|shop|pole|tree|runway/); assert.match(all.join(" "), /top of the mast/); } });
