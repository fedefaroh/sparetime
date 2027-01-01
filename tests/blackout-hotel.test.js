import assert from "node:assert/strict";
import { test } from "node:test";
import { boxOf, createArrival, gather } from "../src/lib/blackout-arrive.js";
import { OTHERS, createEverybody } from "../src/lib/blackout-everybody.js";
import { breaking, landed } from "../src/lib/blackout-hits.js";
import { HOTEL, PANES, ROOMS, autos, boxes, doors, glass, leavesOf } from "../src/lib/blackout-hotel.js";
import { MAPS, beside, boards, cast, clear, createNight, gets, lightAt, path, step, visit } from "../src/lib/blackout-rules.js";
import { TO, createTeams, freshSpot } from "../src/lib/blackout-teams.js";
import { PLACES } from "../src/lib/blackout-valley.js";
import { worthOn } from "../src/lib/blackout-words.js";

const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { mx: 0, my: 0, dyaw: 0, dpitch: 0 };
const run = (w, s, i = still, each) => { for (let k = 0; k < s * 60; k++) { step(w, { ...i }, 1 / 60); each?.(); w.events.length = 0; } };
const night = () => { const w = createNight({ random: seeded(1), place: "hotel" }); run(w, 0.05); return w; };
const mid = (g) => [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2];
const { match } = HOTEL;

test("everything in `glass` breaks from the side you'd see it, but the piano only plays", () => {
  for (const g of glass) {
    assert.equal(glass[g.i], g); if (g.auto !== undefined || g.kind === "piano") continue;
    const w = night(), at = mid(g), n = g.zs ? [0, 0, g.zs] : g.face ? [-g.s, 0, 0] : g.leaf !== undefined && doors[g.leaf].along === "x" ? [0, 0, 1] : [1, 0, 0], off = (k) => at.map((v, i) => v + n[i] * k);
    for (let k = 0; k < 4 && !w.broken?.[g.i]?.down; k++) landed(w, off(0.4), off(-0.01), n, null); assert.ok(w.broken?.[g.i]?.down, `${g.kind} ${g.i}`);
  }
  const g = glass.find((o) => o.kind === "piano"), w = night(), box = boxes.find((b) => b.kind === "piano"); for (let k = 0; k < 9; k++) breaking(w, [7.7, 0.8, -48], [7.7, 0.8, box.z1], [0, 0, 1], box); assert.ok(!w.broken[g.i].down);
});
test("whatever's drawn breaks where a shot can get to it: nothing's inside a wall", () => {
  for (const g of glass.filter((o) => o.zs || o.face)) { const [x, y, z] = mid(g), n = g.zs ? [0, g.zs] : [-g.s, 0]; visit(HOTEL); const hit = cast(x + n[0] * 1.2, y, z + n[1] * 1.2, -n[0], 0, -n[1], 3); assert.ok(hit && Math.abs(hit.t - 1.2) < 0.45, `${g.kind} ${g.i} ${hit?.t}`); }
});
test("all forty windows along the front, and the one in every bedroom, are ones that break", () => { assert.equal(PANES, 40); assert.ok(glass.slice(0, PANES).every((g) => g.kind === "pane")); assert.equal(glass.filter((g) => g.own === "window").length, ROOMS.length); });
test("every door but the boiler room's is wood, and its handle and its lock are at the same end", () => {
  for (const d of doors) assert.notEqual(Boolean(d.box.thin), Boolean(d.box.iron)); assert.equal(doors.filter((d) => d.box.iron).length, 1);
  doors.forEach((d, i) => {
    if (d.box.iron) return; const two = d.wide > 1.3, handle = two ? 0 : leavesOf(d)[0].u1 - (d.along === "x" ? d.x : d.z), at = handle && handle - Math.sign(handle) * 0.15, w = night();
    const [from, way] = d.along === "x" ? [[d.x + at, 1.03, d.z + 1.5], [0, 0, -1]] : [[d.x + 1.5, 1.03, d.z + at], [-1, 0, 0]]; boards(w, from, way, 3); assert.ok(w.doors[i].open, `${d.x},${d.z}`);
  });
});
test("a shot goes through a bedroom door, nobody can see through it, and once the panel's out they can", () => {
  const w = night(), i = doors.findIndex((d) => d.number === 3), d = doors[i], side = Math.sign(d.x), g = glass.find((o) => o.leaf === i && o.up), [, y, z] = mid(g), a = [d.x - side * 1.5, y, z], b = [d.x + side * 1.5, y, z];
  visit(HOTEL); assert.ok(!clear(...a, ...b)); assert.ok(gets(...a, ...b));
  for (let k = 0; k < 3; k++) breaking(w, a, b, null, null); assert.ok(w.broken[g.i].down); run(w, 0.05); assert.ok(clear(...a, ...b)); assert.ok(!clear(a[0], 1.02, z, b[0], 1.02, z), "but not through the rail");
  assert.equal(boards(w, a, [side, 0, 0], 3).length, 0); const next = night(); assert.ok(!clear(...a, ...b) && !next.broken, "and it's whole again next time");
});
test("two cars out front, with every window in them, and somewhere for a shot to go once one's out", () => {
  assert.equal(autos.length, 2); for (const one of autos) assert.ok(one.glass.filter((g) => g.kind === "sheet").length >= 4 && one.glass.every((g) => glass[g.i] === g));
  for (const q of boxes.filter((b) => b.auto !== undefined)) for (const o of boxes) if (o.auto === undefined) assert.ok(!(q.x0 < o.x1 && q.x1 > o.x0 && q.z0 < o.z1 && q.z1 > o.z0 && q.y1 > o.y0 && q.y0 < o.y1), `${o.kind}`);
});
test("both ways are played here, and everybody starts somewhere they can stand", () => {
  assert.ok(PLACES.find((one) => one.id === "hotel").ways); visit(HOTEL);
  for (const [x, z] of [...HOTEL.apart, ...match.rows.flat(), ...match.rooms.flatMap((r) => [r.out, ...r.corners])]) { const [a, b] = beside(x, z); assert.ok(Math.hypot(a - x, b - z) < 1, `${x},${z}`); assert.ok(path(0, -11.5, x, z).length, `${x},${z}`); }
  const w = createEverybody({ random: seeded(3), place: "hotel", who: OTHERS.map((_, n) => n) }); assert.equal(w.crew.length, 10); assert.ok(!w.search);
  const all = [w, ...w.crew]; for (const a of all) for (const b of all) if (a !== b) { assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 7.5); assert.ok(!clear(a.x, 1.5, a.z, b.x, 1.5, b.z) || Math.hypot(a.x - b.x, a.z - b.z) > 9); }
});
test("they use the rooms and the doors, and somebody always gets to you in the end", () => {
  const w = createEverybody({ random: seeded(8), place: "hotel" }), been = new Set(); w.x = 17; w.z = -56;
  run(w, 130, still, () => { w.hp = 100; for (const e of w.crew) if (!e.dead) match.rooms.forEach((r, i) => { if (e.x > r.x0 && e.x < r.x1 && e.z > r.z0 && e.z < r.z1) been.add(i); }); });
  assert.ok(been.size >= 4, `${been.size}`); assert.ok(w.crew.filter((e) => e.dead).length >= 3); assert.ok(w.doors.filter((d) => d.open).length >= 5);
});
test("teams: a match ends, they say where in the hotel, and nobody comes back where they can be seen", () => {
  const w = createTeams({ random: seeded(5), place: "hotel" }), said = new Set(); let t = 0;
  while (!["done", "lost"].includes(w.state) && t++ < 60 * 900) { step(w, still, 1 / 60); for (const s of w.says) said.add(s.text); w.events.length = 0; if (t % 900 === 0) for (const side of [0, 1]) { const [x, z] = freshSpot(w, side), foes = [w.me, ...w.crew].filter((o) => o.side !== side && !o.dead); assert.ok(foes.every((o) => !clear(x, 1.5, z, o.x, 1.5, o.z))); assert.ok(z > -66.6, "not in the boiler room"); } }
  assert.equal(Math.max(...w.sides), TO); const lines = [...said].join(" "); assert.match(lines, /ballroom|lobby|corridor|number|kitchen|bar/); assert.doesNotMatch(lines, /street|row|undefined/);
});
test("everywhere in the hotel has a name", () => { for (const [x, z, name] of [[-16, -21, "in the bar"], [16, -56, "in number seven"], [-16, -40, "in number two"], [12, -40, "in the right-hand corridor"], [0, -40, "in the ballroom"], [0, -56, "in the kitchen"], [0, -20, "in the lobby"], [0, -3, "out front"], [0, -72, "in the boiler room"]]) if (!/number/.test(name)) assert.equal(match.where(null, { x, z }), name); ROOMS.forEach(({ s, z, number }) => assert.equal(match.where(null, { x: s * 16, z: z - 4 }), `in number ${["one", "two", "three", "four", "five", "six", "seven", "eight"][number - 1]}`)); });
test("the boiler room isn't locked in a match, and its switch lights the hotel until the lamps are shot out", () => {
  const w = createTeams({ random: seeded(4), place: "hotel" }); w.crew = []; Object.assign(w, { x: 4.6, z: -65.4, yaw: 0 }); run(w, 1.2, { ...still, my: 1 }); assert.ok(w.z < -67, `${w.z}`);
  const s = HOTEL.lanterns.find((g) => g.z < -45 && g.x < -12 && !g.hung), at = () => lightAt(w, s.x + 0.6, 1.2, s.z), dark = at(); Object.assign(w, { x: HOTEL.SWITCH.x, z: HOTEL.SWITCH.z + 1.2 }); run(w, 1.6, { ...still, use: true });
  assert.ok(w.power); const lit = at(); assert.ok(lit > dark + 0.3, `${dark} ${lit}`); w.broken = { [s.i]: { down: true, at: [] } }; assert.ok(at() < lit - 0.15);
});
test("getting there: everybody's in the ballroom, clear of the tables, and inside the picture", () => {
  const w = createArrival("hotel"), solid = boxes.filter((b) => b.y0 < 1.8 && b.kind !== "door");
  for (const teams of [false, true]) for (const tall of [false, true]) { const [W, H] = tall ? [391, 560] : [1280, 620]; gather(w, { teams, home: [], on: null, tall, aspect: W / H, dt: 0 }).forEach(({ n, spot }) => { const e = w.people.get(n), [l, , r] = boxOf(spot, w, W, H); assert.ok(l > -12 && r < W + 12, `${n} ${l} ${r}`); assert.ok(clear(w.x, w.eye, w.z, e.x, 1.2, e.z), `${n} is behind something`); for (const b of solid) assert.ok(Math.hypot(Math.max(b.x0 - e.x, 0, e.x - b.x1), Math.max(b.z0 - e.z, 0, e.z - b.z1)) > 0.2, `${n} is in a ${b.kind}`); }); }
});
test("the key, the book and the wardrobes are still there for the night they belong to", () => { const w = night(); assert.ok(w.search && w.job.rooms.length === 8); assert.equal(MAPS.hotel, HOTEL); });
test("what's worth knowing is about the hotel", () => { for (const way of ["everybody", "teams"]) { const all = worthOn(way, "hotel"); assert.equal(all.length, 6); assert.doesNotMatch(all.join(" "), /yard|road|shop|hut|pole|tree/); assert.match(all.join(" "), /boiler room/); } });
