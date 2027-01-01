import assert from "node:assert/strict";
import { test } from "node:test";
import { AIRFIELD, CLEAR, HUNG, LEAKS, LINE, PANES, autos, boxes, glass, openAt } from "../src/lib/blackout-airfield.js";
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
const night = () => { const w = createNight({ random: seeded(1), place: "airfield" }); run(w, 0.05); return w; };
const mid = (g) => [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2];
const { match } = AIRFIELD;
/** Shots at something from out along `n`, until it goes or there've been four. */
const shoot = (w, g, n, far = 1.6) => { visit(AIRFIELD); const at = mid(g), from = at.map((v, i) => v + n[i] * far); for (let k = 0; k < 4 && !w.broken?.[g.i]?.down; k++) { const h = cast(...from, ...n.map((v) => -v), 6); landed(w, from, h ? from.map((v, i) => v - n[i] * h.t) : at.map((v, i) => v - n[i] * 0.3), h ? [h.nx, h.ny, h.nz] : null, h?.box); } return w.broken?.[g.i]; };
const ROUND = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];

test("every window, lamp, crate, jar and suitcase breaks from somewhere you could be", () => {
  for (const g of glass) {
    assert.equal(glass[g.i], g); if (g.auto !== undefined || g.holds) continue;
    const ways = g.zs ? [[0, 0, g.zs]] : g.face !== undefined ? [[-g.s, 0, 0]] : ROUND; assert.ok(ways.some((n) => [1.6, 0.9].some((far) => shoot(night(), g, n, far)?.down)), `${g.kind} ${mid(g)}`);
  }
});
test("the windows all round the tower can be seen through, and the rest have a light to go on behind them", () => {
  assert.equal(CLEAR - PANES, 24); assert.ok(glass.slice(PANES, CLEAR).every((g) => g.clear)); assert.ok(glass.slice(0, PANES).every((g) => g.lit && g.wait > 0));
  visit(AIRFIELD); assert.ok(clear(-1.7, 5.4, -111.7, -1.7, 1.3, -75), "you can see the field from up there");
});
test("five things are parked, with a way through each of their cabs once the glass is out", () => {
  assert.deepEqual(autos.map((one) => one.kind).sort(), ["bowser", "engine", "liner", "plane", "plane"]); assert.ok(autos.every((one) => one.glass.every((g) => glass[g.i] === g) && one.glass.some((g) => g.kind === "tire")));
  for (const one of autos) assert.ok(one.glass.filter((g) => g.kind === "sheet").length >= 3, one.kind);
  for (const q of boxes.filter((b) => b.auto !== undefined)) for (const o of boxes) if (o.auto === undefined && o.kind !== q.kind) assert.ok(!(q.x0 < o.x1 && q.x1 > o.x0 && q.z0 < o.z1 && q.z1 > o.z0 && q.y1 > o.y0 && q.y0 < o.y1), `${q.kind} ${o.kind}`);
});
test("fuel: a drum and the tanker run from where they're hit, only so many times, and never blow up", () => {
  assert.equal(LEAKS.filter((g) => g.kind === "drum").length, LEAKS.length - 1);
  const box = boxes.find((b) => b.kind === "drums"), w = night(), at = [box.x0 + 0.3, 0.5, box.z1], drum = LEAKS.find((g) => g.kind === "drum" && at[0] > g.x0 && at[0] < g.x1 && Math.abs(g.z1 - at[2]) < 0.01);
  for (let k = 0; k < 9; k++) landed(w, [at[0], 0.5, at[2] + 2], at, [0, 0, 1], box); assert.ok(w.broken[drum.i].at.length >= 2 && w.broken[drum.i].at.length <= 4); assert.ok(!w.broken[drum.i].down);
  const tank = LEAKS.find((g) => g.kind === "tank"), hp = w.hp, side = boxes.find((b) => b.kind === "bowser" && b.y1 > 2.5); landed(w, [16, 1.7, -55], [19, 1.7, -55], [-1, 0, 0], side); assert.equal(w.broken[tank.i].at.length, 1); run(w, 1); assert.equal(w.hp, hp);
});
test("both ways are played here, and everybody starts somewhere they can stand, out of sight of each other", () => {
  assert.ok(PLACES.find((one) => one.id === "airfield").ways); visit(AIRFIELD);
  for (const [x, z] of [...AIRFIELD.apart, ...match.rows.flat()]) { const [a, b] = beside(x, z); assert.ok(Math.hypot(a - x, b - z) < 1, `${x},${z}`); assert.ok(path(0, -5, x, z).length, `${x},${z}`); }
  const w = createEverybody({ random: seeded(3), place: "airfield", who: OTHERS.map((_, n) => n) }); assert.equal(w.crew.length, 10); assert.ok(w.sweep.on);
  const all = [w, ...w.crew]; for (const a of all) for (const b of all) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 9);
});
test("the way up the tower is up the stairs, from anywhere, and not in from behind them", () => {
  visit(AIRFIELD); for (const [x, z] of [[0, -5], [-3, -113], [20, -90]]) for (const to of [match.lever, ...match.perch]) { const way = path(x, z, to[0], to[1], match.dear, 0, to[2]); assert.ok(way.length, `${x},${z}`); assert.ok(way.at(-1)[2] > 3); const foot = way.findIndex((p) => p[2] > 1); assert.ok(way.slice(0, foot).some((p) => p[0] > 2.5 && p[1] < -116), "by the foot of them"); }
  const w = createEverybody({ random: seeded(2), place: "airfield", who: [2] }), e = w.crew[0], to = match.perch[0]; w.nudge = 99; w.sweep.on = false; Object.assign(w, { x: 30, z: -4 }); Object.assign(e, { x: -3, z: -113, goal: to, way: path(-3, -113, to[0], to[1], null, 0, to[2]), stay: 20, perched: true, until: 0 });
  let top = 0; run(w, 25, still, () => { w.hp = 100; top = Math.max(top, e.y); }); assert.ok(top > 3.5, `${top}`);
});
test("they'd sooner go from one thing to the next than straight over the runway", () => {
  assert.equal(openAt(-10, -66), 1); assert.ok(openAt(8, -28) < 0.3); visit(AIRFIELD); const bare = (way, from) => { let sum = 0, a = from; for (const b of way) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < d; k += 0.5) sum += openAt(a[0] + ((b[0] - a[0]) * k) / d, a[1] + ((b[1] - a[1]) * k) / d) * 0.5; a = b; } return sum; };
  let plain = 0, wary = 0; const any = seeded(4); for (let i = 0; i < 30; i++) { const a = [any() * 56 - 28, -10 - any() * 42], b = [any() * 56 - 28, -75 - any() * 35]; plain += bare(path(...a, ...b), a); wary += bare(path(...a, ...b, match.dear), a); } assert.ok(wary < plain * 0.75, `${wary} ${plain}`);
});
test("the searchlight's on nobody's side: it stops on whoever it finds, tells the others, and moves along", () => {
  const w = createEverybody({ random: seeded(6), place: "airfield", who: [0] }), [e] = w.crew, s = w.sweep, news = []; Object.assign(w, { x: 0, z: -66, time: 10 }); Object.assign(e, { x: 30, z: -4 }); s.at = [0, -66]; let heard = false, said = false, left = null;
  run(w, 9, still, () => { Object.assign(w, { hp: 100, x: 0, z: -66 }); Object.assign(e, { x: 30, z: -38, foe: null, way: [] }); heard ||= Boolean(e.noise?.sure); news.push(...w.news.map((n) => n.text)); said ||= s.got; if (said && !s.got) left ??= w.time; });
  assert.ok(said && heard); assert.ok(news.some((t) => /light’s on you/.test(t))); assert.ok(left && left < 17, `${left}`); assert.ok(w.me.spared > left);
  const them = createEverybody({ random: seeded(6), place: "airfield", who: [0, 1] }), one = them.crew[0]; Object.assign(them, { x: 30, z: -4, time: 10 }); them.sweep.at = [0, -66]; let found = false; run(them, 2, still, () => { if (!found) Object.assign(one, { x: 0, z: -66 }); found ||= them.sweep.who === one; }); assert.ok(found);
});
test("anything between you and it hides you, and once it's shot out it stays out", () => {
  const w = createEverybody({ random: seeded(6), place: "airfield", who: [0] }), s = w.sweep; visit(AIRFIELD); let spot = null; for (const [x, z] of [[2, -36], [3, -35.5], [5, -35], [14, -79.4], [0, -73]]) { const at = beside(x, z); if (!spot && [0.7, 1.2, 1.5].every((y) => !clear(at[0], y, at[1], s.x, s.y, s.z))) spot = at; } assert.ok(spot);
  Object.assign(w, { time: 10 }); run(w, 4, still, () => { Object.assign(w, { hp: 100, x: spot[0], z: spot[1] }); s.at = [...spot]; w.crew[0].foe = null; Object.assign(w.crew[0], { x: 30, z: -4, way: [] }); assert.ok(!s.got); });
  Object.assign(w, { x: 0, z: -95, y: 0 }); run(w, 0.3); let out = false; for (let k = 0; k < 12 && s.on; k++) { const d = Math.hypot(s.x - w.x, s.z - w.z); w.yaw = Math.atan2(-(s.x - w.x), -(s.z - w.z)); w.pitch = Math.atan2(s.y - w.eye, d); w.hp = 100; w.crew[0].foe = null; for (let n = 0; n < 24; n++) { step(w, { ...still, aim: true, fire: n === 18, pull: n === 18 }, 1 / 60); out ||= w.events.some((q) => q.type === "blind"); w.events.length = 0; } }
  assert.ok(!s.on && out); assert.ok(w.news.some((n) => /You shot the searchlight out/.test(n.text))); run(w, 5); assert.ok(!s.on);
});
test("the switch up in the tower lights the field for everybody, and each lamp of it can be shot out", () => {
  const w = createTeams({ random: seeded(4), place: "airfield" }), g = AIRFIELD.lanterns.find((o) => o.x0 < -10 && o.z0 < -20 && o.z0 > -30), at = () => lightAt(w, mid(g)[0] + 1, 1.2, mid(g)[2]); w.crew = []; const dark = at(); Object.assign(w, { x: AIRFIELD.SWITCH.x, z: AIRFIELD.SWITCH.z - 1.2, y: 3.8, yaw: Math.PI }); run(w, 0.2); run(w, 1.6, { ...still, use: true });
  assert.ok(w.power); const lit = at(); assert.ok(lit > dark + 0.25, `${dark} ${lit}`); w.broken = { [g.i]: { down: true, at: [] } }; assert.ok(at() < lit - 0.15); assert.equal(glass.filter((o) => o.kind === "bulb").length, LINE.length); assert.equal(AIRFIELD.lanterns.length, HUNG.length);
});
test("teams: a match ends, they say where on the field, and nobody comes back where they can be seen", () => {
  const w = createTeams({ random: seeded(5), place: "airfield" }), said = new Set(); let t = 0;
  while (!["done", "lost"].includes(w.state) && t++ < 60 * 900) { step(w, still, 1 / 60); for (const s of w.says) said.add(s.text); w.events.length = 0; if (t % 900 === 0) for (const side of [0, 1]) { const [x, z] = freshSpot(w, side), foes = [w.me, ...w.crew].filter((o) => o.side !== side && !o.dead); assert.ok(foes.every((o) => !clear(x, 1.5, z, o.x, o.you ? w.eye : (o.y ?? 0) + 1.5, o.z))); } }
  assert.equal(Math.max(...w.sides), TO); const lines = [...said].join(" "); assert.match(lines, /runway|hangar|plane|tower/); assert.doesNotMatch(lines, /street|row|undefined/);
});
test("everywhere on the airfield has a name", () => { for (const [x, z, name] of [[-20, -20, "in the first hangar"], [20, -95, "in the second hangar"], [5, -44, "under the big plane"], [0, -66, "out on the runway"], [7.4, -7.6, "by the hut"], [-26, -96, "in the fire shed"], [0, -113, "at the tower"]]) assert.equal(match.where({ x: 0, z: 0 }, { x, z, y: 0 }), name); assert.equal(match.where({ x: 0, z: 0 }, { x: 0, z: -113, y: 3.8 }), "up in the tower"); });
test("getting there: everybody's on the runway, clear of everything, and inside the picture", () => {
  const w = createArrival("airfield"), solid = boxes.filter((b) => b.y0 < 1.8);
  for (const teams of [false, true]) for (const tall of [false, true]) { const [W, H] = tall ? [391, 560] : [1280, 620]; gather(w, { teams, home: [], on: null, tall, aspect: W / H, dt: 0 }).forEach(({ n, spot }) => { const e = w.people.get(n), [l, , r] = boxOf(spot, w, W, H); assert.ok(l > -12 && r < W + 12, `${n} ${l} ${r}`); assert.ok(clear(w.x, w.eye, w.z, e.x, 1.2, e.z), `${n} is behind something`); for (const b of solid) assert.ok(Math.hypot(Math.max(b.x0 - e.x, 0, e.x - b.x1), Math.max(b.z0 - e.z, 0, e.z - b.z1)) > 0.2, `${n} is in a ${b.kind}`); }); }
});
test("the crew and the searchlight are still there for the night they belong to", () => { const w = night(); assert.ok(w.crew.length >= 8 && w.sweep.on && w.sweep.who === undefined); assert.equal(MAPS.airfield, AIRFIELD); });
test("what's worth knowing is about the airfield", () => { for (const way of ["everybody", "teams"]) { const all = worthOn(way, "airfield"); assert.equal(all.length, 6); assert.doesNotMatch(all.join(" "), /yard|road|shop|pole|tree/); assert.match(all.join(" "), /control tower/); assert.match(all.join(" "), /searchlight/); } });
