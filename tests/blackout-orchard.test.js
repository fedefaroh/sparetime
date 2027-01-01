import assert from "node:assert/strict";
import { test } from "node:test";
import { boxOf, createArrival, gather } from "../src/lib/blackout-arrive.js";
import { OTHERS, createEverybody } from "../src/lib/blackout-everybody.js";
import { landed } from "../src/lib/blackout-hits.js";
import { LEAKS, ORCHARD, PANES, SPANS, glass, trees } from "../src/lib/blackout-orchard.js";
import { beside, clear, createNight, lightAt, path, step, visit } from "../src/lib/blackout-rules.js";
import { TO, createTeams, freshSpot } from "../src/lib/blackout-teams.js";
import { along, applesOn, boughsOf, forkOf, leanOf, limbsOf, sortOf, thick } from "../src/lib/blackout-trees.js";
import { PLACES } from "../src/lib/blackout-valley.js";
import { worthOn } from "../src/lib/blackout-words.js";

const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { mx: 0, my: 0, dyaw: 0, dpitch: 0 };
const run = (w, s, i = still, each) => { for (let k = 0; k < s * 60; k++) { step(w, { ...i }, 1 / 60); each?.(); w.events.length = 0; } };
const night = () => createNight({ random: seeded(1), place: "orchard" });

test("they're apple trees: limbs that stand, branches off them, and nothing to walk into", () => {
  let apples = 0;
  for (const t of trees) {
    assert.equal(sortOf(t), "apple"); assert.ok(limbsOf(t).length >= 4); assert.equal(boughsOf(t).length, limbsOf(t).length * 4);
    boughsOf(t).forEach((one, k) => { for (const u of [0, 0.5, 1]) { const [x, y, z] = along(t, one, u); assert.ok(y > 1.75, `${y}`); assert.ok(Math.hypot(x - t.x, z - t.z) < 3.4); } for (const [, y, , r] of applesOn(t, one, k)) { apples++; assert.ok(y - r > 1.6); } });
  }
  assert.ok(apples > 300);
});
test("a hole in the bark is on the trunk, and over the fork there's nothing to mark", () => {
  for (const box of ORCHARD.boxes.filter((b) => b.tree !== undefined)) {
    const t = trees[box.tree];
    for (const y of [0.4, 1.5]) for (const u of [0, 0.5, 1]) { const at = [box.x0 + (box.x1 - box.x0) * u, y, box.z1], { out, slip } = ORCHARD.touch(at, [0, 0, 1], box), [lx, lz] = leanOf(t, y); assert.ok(Math.abs(Math.hypot(at[0] + slip[0] - t.x - lx, at[2] + out - t.z - lz) - thick(t, y)) < 0.04); }
    assert.ok(ORCHARD.touch([t.x, forkOf(t) + 0.1, box.z1], [0, 0, 1], box).bare);
  }
});
test("a hit shakes the apples off a branch, and one through the wood brings it down", () => {
  const w = night(), t = trees[10], one = boughsOf(t)[0], [x, y, z] = along(t, one, 0.5), side = [-Math.sin(one.a), 0, Math.cos(one.a)];
  landed(w, [x + side[0] * 2, y, z + side[2] * 2], [x - side[0] * 2, y, z - side[2] * 2], null, null);
  assert.ok(w.events.some((e) => e.type === "branch" && e.down)); assert.ok(Object.values(w.trees[10]).some(([how]) => how === 2));
});
test("everything in `glass` breaks from the side you'd see it, but the tank only leaks", () => {
  for (const g of glass) {
    assert.equal(glass[g.i], g); if (g.i === LEAKS) continue;
    const w = night(), at = [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2], n = g.zs ? [0, 0, g.zs] : [1, 0, 0], off = (k) => at.map((v, i) => v + n[i] * k);
    for (let k = 0; k < 6 && !w.broken?.[g.i]?.down; k++) landed(w, off(1.2), off(-0.01), n, null); assert.ok(w.broken?.[g.i]?.down, `${g.kind} ${g.i}`);
  }
  const w = night(), box = ORCHARD.boxes.find((b) => b.kind === "tank"); for (let k = 0; k < 14; k++) landed(w, [-16, 5, -65], [box.x1, 4.6 + k * 0.1, -65], [1, 0, 0], box);
  assert.equal(w.broken[LEAKS].at.length, 10); assert.ok(!w.broken[LEAKS].down);
});
test("every window that's drawn is one that breaks, and every crate is a crate", () => {
  assert.equal(glass.slice(0, PANES + 1).filter((g) => g.kind === "pane").length, PANES + 1); assert.equal(glass.filter((g) => g.kind === "pane").length, PANES + 1);
  for (const g of glass.filter((one) => one.kind === "crate")) { assert.ok(ORCHARD.boxes.some((b) => g.x0 >= b.x0 - 1e-6 && g.x1 <= b.x1 + 1e-6 && g.z0 >= b.z0 - 1e-6 && g.z1 <= b.z1 + 1e-6), `${g.i} stops a shot`); assert.ok(g.draw[1] - g.draw[0] < 1.6); }
});
test("both ways are played here, and everybody starts somewhere they can stand", () => {
  assert.ok(PLACES.find((one) => one.id === "orchard").ways); visit(ORCHARD);
  for (const [x, z] of [...ORCHARD.apart, ...ORCHARD.match.rows.flat()]) { const [a, b] = beside(x, z); assert.ok(Math.hypot(a - x, b - z) < 1.2, `${x},${z}`); assert.ok(path(0, -8, x, z).length, `${x},${z}`); }
  const w = createEverybody({ random: seeded(3), place: "orchard", who: OTHERS.map((_, n) => n) }); assert.equal(w.crew.length, 10); assert.ok(!w.pump);
  const all = [w, ...w.crew]; for (const a of all) for (const b of all) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 8);
});
test("they work along the rows, go round each other, and stay inside the hedge", () => {
  const w = createEverybody({ random: seeded(8), place: "orchard" }); let round = 0, out = 0;
  run(w, 150, still, () => { w.hp = 100; round += w.crew.filter((e) => e.spot?.round).length; out += w.crew.filter((e) => !e.dead && Math.abs(e.x) > 26.7).length; });
  assert.ok(w.crew.filter((e) => e.dead).length >= 3); assert.ok(round > 60, `${round}`); assert.equal(out, 0);
});
test("teams: a match ends, they say where in the orchard, and nobody comes back where they can be seen", () => {
  const w = createTeams({ random: seeded(5), place: "orchard" }), said = new Set(); let t = 0;
  while (!["done", "lost"].includes(w.state) && t++ < 60 * 900) { step(w, still, 1 / 60); for (const s of w.says) said.add(s.text); w.events.length = 0; if (t % 900 === 0) for (const side of [0, 1]) { const [x, z] = freshSpot(w, side), foes = [w.me, ...w.crew].filter((o) => o.side !== side && !o.dead); assert.ok(foes.every((o) => !clear(x, 1.5, z, o.x, 1.5, o.z))); } }
  assert.equal(Math.max(...w.sides), TO); const lines = [...said].join(" "); assert.match(lines, /row, on the|track|cart|shed|tank|pump house|wall|behind us/); assert.doesNotMatch(lines, /street|cabin|undefined/);
});
test("the pump house switch lights the rows for everybody at once, and a stretch goes dark as its bulbs go", () => {
  const w = createTeams({ random: seeded(4), place: "orchard" }), s = ORCHARD.strung[6], at = () => lightAt(w, s.x, 1.2, s.z), dark = at(); w.crew = []; Object.assign(w, { x: ORCHARD.SWITCH.x, z: ORCHARD.SWITCH.z + 1.2 }); run(w, 1.6, { ...still, use: true });
  assert.ok(w.power); const lit = at(); assert.ok(lit > dark + 0.15, `${dark} ${lit}`); w.broken = Object.fromEntries(s.i.map((i) => [i, { down: true, at: [] }])); assert.ok(at() < lit - 0.15); assert.equal(SPANS.length, ORCHARD.strung.length);
});
test("getting there: everybody's clear of the trees and inside the picture", () => {
  const w = createArrival("orchard");
  for (const teams of [false, true]) for (const tall of [false, true]) { const [W, H] = tall ? [391, 560] : [1280, 620]; gather(w, { teams, home: [], on: null, tall, aspect: W / H, dt: 0 }).forEach(({ n, spot }) => { const e = w.people.get(n), [l, , r] = boxOf(spot, w, W, H); assert.ok(l > -12 && r < W + 12, `${n} ${l} ${r}`); assert.ok(clear(w.x, w.eye, w.z, e.x, 1.2, e.z), `${n} is behind something`); for (const t of trees) assert.ok(Math.hypot(t.x - e.x, t.z - e.z) > t.r + 0.25, `${n} is in a tree`); }); }
});
test("what's worth knowing is about the orchard", () => {
  for (const way of ["everybody", "teams"]) { const all = worthOn(way, "orchard"); assert.equal(all.length, 6); assert.doesNotMatch(all.join(" "), /yard|road|shop|hut|pole/); assert.match(all.join(" "), /pump house/); }
});
