import assert from "node:assert/strict";
import { test } from "node:test";
import { boxOf, createArrival, gather } from "../src/lib/blackout-arrive.js";
import { OTHERS, createEverybody } from "../src/lib/blackout-everybody.js";
import { FOREST, glass, rideAt, trees } from "../src/lib/blackout-forest.js";
import { landed } from "../src/lib/blackout-hits.js";
import { beside, clear, createNight, lightAt, path, step, visit } from "../src/lib/blackout-rules.js";
import { TO, createTeams, freshSpot } from "../src/lib/blackout-teams.js";
import { along, boughsOf, sortOf, thick } from "../src/lib/blackout-trees.js";
import { PLACES } from "../src/lib/blackout-valley.js";
import { ALL_WORTH, TEAMS_WORTH, worthOn } from "../src/lib/blackout-words.js";

const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { mx: 0, my: 0, dyaw: 0, dpitch: 0 };
const run = (w, s, i = still, each) => { for (let k = 0; k < s * 60; k++) { step(w, { ...i }, 1 / 60); each?.(); w.events.length = 0; } };

test("there are three sorts of tree, and nobody walks into a branch", () => {
  const many = {}; for (const t of trees) many[sortOf(t)] = (many[sortOf(t)] ?? 0) + 1;
  assert.ok(many.spruce > many.birch && many.birch > 12 && many.pine > 12, JSON.stringify(many));
  for (const t of trees) for (const one of boughsOf(t)) { const [, y] = along(t, one, 1); assert.ok(y > 1.75, `${sortOf(t)} ${y}`); }
  assert.equal(boughsOf(trees[3]), boughsOf(trees[3]), "worked out once");
});
test("a shot in a trunk chips the bark and shakes the snow off, and the tree still stops the next one", () => {
  const w = createNight({ random: seeded(1), place: "forest" }), n = trees.findIndex((t) => sortOf(t) === "spruce"), t = trees[n], box = FOREST.boxes.find((b) => b.tree === n);
  const m = landed(w, [t.x, 1.4, t.z + 4], [t.x + t.r * 0.5, 1.4, t.z + t.r], [0, 0, 1], box);
  assert.equal(m.stuff, "bark"); assert.ok(m.out < 0 && m.out > -t.r, "the trunk's round"); assert.ok(m.face[0] > 0.3 && m.face[2] > 0.5);
  const shaken = Object.values(w.trees[n]); assert.ok(shaken.length && shaken.every(([how]) => how === 1)); assert.ok(w.events.every((e) => e.type === "branch" && !e.down));
  assert.equal(clear(t.x, 1.4, t.z + 2, t.x, 1.4, t.z - 2), false);
});
test("a branch shot through the wood comes down, and stays down", () => {
  const w = createNight({ random: seeded(1), place: "forest" }), n = trees.findIndex((t) => sortOf(t) === "spruce"), t = trees[n], one = boughsOf(t)[2], [x, y, z] = along(t, one, 0.5), side = [-Math.sin(one.a), 0, Math.cos(one.a)];
  const from = [x + side[0] * 3, y, z + side[2] * 3], at = [x - side[0] * 3, y, z - side[2] * 3]; landed(w, from, at, null, null);
  assert.ok(w.events.some((e) => e.type === "branch" && e.down)); const down = () => Object.values(w.trees).flatMap((all) => Object.values(all)).filter(([how]) => how === 2).length, before = down(); assert.ok(before);
  w.events.length = 0; landed(w, [x, 1.2, z + 3], [x, 1.2, z - 3], null, null); assert.equal(w.events.length, 0, "nothing's knocked off from underneath"); assert.equal(down(), before);
});
test("the windows, the lamps and the bottles break", () => {
  for (const g of glass) { assert.equal(glass[g.i], g); const w = createNight({ random: seeded(1), place: "forest" }), at = [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2]; landed(w, [at[0] + 0.5, at[1], at[2]], [at[0] - 0.01, at[1], at[2]], [1, 0, 0], null); assert.ok(w.broken[g.i].down, g.kind); }
});
test("both ways are played here, and everybody starts somewhere they can stand", () => {
  assert.ok(PLACES.find((one) => one.id === "forest").ways); visit(FOREST);
  for (const [x, z] of [...FOREST.apart, ...FOREST.match.rows.flat()]) { const [a, b] = beside(x, z); assert.ok(Math.hypot(a - x, b - z) < 1.2, `${x},${z}`); assert.ok(path(0, -8, x, z).length || (x === 0 && z === -8), `${x},${z}`); }
  const w = createEverybody({ random: seeded(3), place: "forest", who: OTHERS.map((_, n) => n) }); assert.equal(w.crew.length, 10);
  const all = [w, ...w.crew]; for (const a of all) for (const b of all) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 8);
});
test("they fight it out between the trees until there's one left, and go round each other to do it", () => {
  const w = createEverybody({ random: seeded(8), place: "forest" }); let round = 0, out = 0;
  run(w, 150, still, () => { w.hp = 100; round += w.crew.filter((e) => e.spot?.round).length; out += w.crew.filter((e) => !e.dead && Math.abs(e.x) > 29.7).length; });
  assert.ok(w.crew.filter((e) => e.dead).length >= 3); assert.ok(round > 60); assert.equal(out, 0);
});
test("teams: a match ends, your side says when they're going round, and nobody comes back where they can be seen", () => {
  const w = createTeams({ random: seeded(5), place: "forest" }), said = new Set(); let t = 0;
  while (!["done", "lost"].includes(w.state) && t++ < 60 * 900) { step(w, still, 1 / 60); for (const s of w.says) said.add(s.text); w.events.length = 0; if (t % 900 === 0) for (const side of [0, 1]) { const [x, z] = freshSpot(w, side), foes = [w.me, ...w.crew].filter((o) => o.side !== side && !o.dead); assert.ok(foes.every((o) => !clear(x, 1.5, z, o.x, 1.5, o.z))); } }
  assert.equal(Math.max(...w.sides), TO); const lines = [...said].join(" "); assert.match(lines, /going round|Keep them busy|Cover me/); assert.match(lines, /trees|track|cabin|rocks|behind us/); assert.doesNotMatch(lines, /street|yard/);
});
test("the hut's switch lights the poles for everybody, and each can be shot out", () => {
  const w = createTeams({ random: seeded(4), place: "forest" }), g = FOREST.lanterns[5], at = () => lightAt(w, g.x0, 1.2, g.z0 + 0.6), dark = at(); w.crew = []; Object.assign(w, { x: FOREST.SWITCH.x, z: FOREST.SWITCH.z + 1.2 }); run(w, 1.6, { ...still, use: true });
  assert.ok(w.power); const lit = at(); assert.ok(lit > dark + 0.2); w.broken = { [g.i]: { down: true, at: [] } }; assert.ok(at() < lit - 0.2);
});
test("getting there: everybody's out in the open, clear of the trees and inside the picture", () => {
  const w = createArrival("forest");
  for (const teams of [false, true]) for (const tall of [false, true]) { const [W, H] = tall ? [391, 560] : [1280, 620]; gather(w, { teams, home: [], on: null, tall, aspect: W / H, dt: 0 }).forEach(({ n, spot }) => { const e = w.people.get(n), [l, , r] = boxOf(spot, w, W, H); assert.ok(l > -12 && r < W + 12, `${n} ${l} ${r}`); assert.ok(clear(w.x, w.eye, w.z, e.x, 1.2, e.z), `${n} is behind something`); assert.ok(FOREST.boxes.every((b) => b.wire || b.y0 > 1 || e.x < b.x0 - 0.25 || e.x > b.x1 + 0.25 || e.z < b.z0 - 0.25 || e.z > b.z1 + 0.25), `${n} is in something`); }); }
});
test("what's worth knowing is about where you are", () => {
  assert.equal(worthOn("everybody", "street"), ALL_WORTH); assert.equal(worthOn("teams", "street"), TEAMS_WORTH);
  for (const way of ["everybody", "teams"]) { const all = worthOn(way, "forest"); assert.equal(all.length, 6); assert.doesNotMatch(all.join(" "), /yard|road|shop/); assert.match(all.join(" "), /hut/); }
  assert.ok(Math.abs(rideAt(0)) < 0.01);
});

test("a hole in the bark is on the trunk, wherever it was caught", () => {
  for (const box of FOREST.boxes) {
    if (box.tree === undefined) continue;
    const t = FOREST.trees[box.tree];
    for (const y of [0.3, 1.5, 2.6]) for (const u of [0, 0.5, 1]) {
      const at = [box.x0 + (box.x1 - box.x0) * u, y, box.z1], { out, slip, face } = FOREST.touch(at, [0, 0, 1], box);
      const far = Math.hypot(at[0] + slip[0] - t.x, at[2] + out - t.z), wide = thick(t, y);
      assert.ok(Math.abs(far - wide) < 0.03, `tree ${box.tree} at ${y}: ${far.toFixed(3)} from the middle, and it's ${wide.toFixed(3)} thick`);
      assert.ok(Math.abs(Math.hypot(...face) - 1) < 1e-6);
    }
  }
});
