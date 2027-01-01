import test from "node:test";
import assert from "node:assert/strict";
import { createDrive, step } from "../src/lib/night-drive.js";
import { groundCode } from "../src/lib/night-drive-around-made.js";
import { growingOn } from "../src/lib/night-drive-growing.js";
import { landOf, sheetOf } from "../src/lib/night-drive-land.js";
import { PLACED, madeStands } from "../src/lib/night-drive-made-things.js";
import { TEMPLATES, copyOf, joinUp, parsePlan, roadOf } from "../src/lib/night-drive-maker.js";
import { ROADS, SEG, findRoad } from "../src/lib/night-drive-roads.js";
import { isAround } from "../src/lib/night-drive-seen.js";
import { SOLID_KINDS } from "../src/lib/night-drive-standing.js";
import { THINGS } from "../src/lib/night-drive-things.js";
import { planTown } from "../src/lib/night-drive-town.js";

const P = (long, turn = 0, more = {}) => ({ long, turn, ...more });
const start = (...pieces) => joinUp(parsePlan({ pieces }));
const PLANS = {
  ...Object.fromEntries(TEMPLATES.filter(({ id }) => id !== "blank").map(({ id, plan }) => [id, plan()])),
  ...Object.fromEntries(ROADS.filter(({ endless }) => !endless).map(({ id }) => [`my ${id}`, copyOf(id)])),
  eight: start(P(300, 0, { side: "wood", kind: "oaks" }), P(360, 250, { side: "houses" }), P(300, 0, { side: "street", kind: "market" }), P(360, -250, { side: "field", kind: "runway" })),
  knot: start(P(260), P(260, 270, { side: "moor" }), P(260, 30, { side: "wood" }), P(260, 270, { side: "wall" }), P(260, 30), P(260, 200, { left: "rock", right: "drop", climb: 20 })),
  hairpins: start(P(160, 0, { side: "wall" }), P(70, 180, { left: "rock", right: "drop", climb: 7 }), P(150, 0, { climb: 15, side: "houses" }), P(70, -180, { climb: 7 }), P(150, 0, { climb: 15, left: "rock", right: "drop" }), P(70, 180, { climb: 7 }), P(200, 0, { side: "moor", climb: 10 }), P(300, 0, { climb: -30 })),
  steep: start(P(200, 0, { climb: 26, left: "drop", right: "drop" }), P(60, 0, { side: "bridge", left: "drop", right: "drop", climb: 7 }), P(200, 90, { climb: 26, left: "rock", right: "rock" }), P(200, 90, { climb: -26, left: "turf", right: "drop", laid: "dirt" }), P(300, 0, { climb: -33, side: "moor", laid: "gravel" })),
};
const MADE = Object.entries(PLANS).map(([name, plan]) => ({ name, road: roadOf({ name, plan }) }));
const laps = roadOf({ name: "Laps", plan: start(P(200), P(200, 180), P(200), P(200, 180), P(200), P(200, 180), P(200)) });

for (const { name, road } of MADE) test(`made, ${name}: it's a place you can look all round, with its ground under it both ways`, () => {
  assert.ok(isAround(road.id) && isAround(`${road.id}-back`));
  for (const way of [road, findRoad(`${road.id}-back`)]) {
    const land = landOf(way);
    for (let i = 0; i < way.count; i += 2) for (const across of [-8, -3, 0, 3, 8]) {
      const at = land.placeAt(i * SEG, across);
      const ground = land.groundAt(at.x, at.z);
      assert.ok(Number.isFinite(ground.y), `at ${i * SEG}`);
      const laid = ground.out < 4.4 ? Math.min(ground.y, way.height[ground.i]) - 2.6 : ground.y;
      assert.ok(laid < at.y + 0.02, `the ground's through the road at ${i * SEG}, ${across}`);
    }
    for (let i = 0; i < way.count; i += 1) assert.ok(Math.abs(way.height[(i + 1) % way.count] - way.height[i]) < SEG * 0.3, `a step at ${i * SEG}`);
  }
  assert.ok(sheetOf(landOf(road)).place.every(Number.isFinite));
});

test("where a road crosses itself one part goes over the other, with room to drive under", () => {
  const { road } = MADE.find(({ name }) => name === "eight");
  const land = landOf(road);
  const middles = Array.from({ length: road.count }, (_, i) => land.placeAt(i * SEG));
  let met = 0;
  middles.forEach((a, i) => middles.forEach((b, j) => {
    if (Math.min((i - j + road.count) % road.count, (j - i + road.count) % road.count) < 20 || Math.hypot(a.x - b.x, a.z - b.z) > 9) return;
    met += 1;
    assert.ok(Math.abs(a.y - b.y) > 5, `${i * SEG} and ${j * SEG}`);
  }));
  assert.ok(met > 0);
  assert.ok(road.over.includes(1) && road.under.includes(1));
  assert.ok(road.beside.every((kind, i) => !road.over[i] || kind === "bridge"));
});

test("a road that's laid along the top of itself keeps the picture it had, and can still be driven", () => {
  assert.ok(laps.tangled && !isAround(laps.id));
  const drive = createDrive(laps.id);
  for (let i = 0; i < 600; i += 1) step(drive, { gas: 1, brake: 0, steer: 0 });
  assert.ok(Number.isFinite(drive.at) && drive.ahead > 5);
});

test("everything that can be put by a road is there as a solid thing", () => {
  const lands = ["boat", "sheep", "rocks", "stack", "lighthouse", "waterfall", "lake", "crossing", "deer"]; // these are made with the land, the water and the animals
  assert.deepEqual(THINGS.map(({ kind }) => kind).filter((kind) => !PLACED.includes(kind) && !SOLID_KINDS.includes(kind) && !lands.includes(kind)), []);
  for (const { road, name } of MADE) assert.ok(madeStands(road), name);
});

test("nothing tall grows, and nobody's built, between the road and what's been put beside it", () => {
  const road = roadOf({ name: "A bank", plan: start(P(200, 0, { side: "open", left: "turf", right: "turf", things: [{ kind: "farmhouse", at: 100, out: 20 }] }), P(200, 180, { side: "street", kind: "market", things: [{ kind: "fountain", at: 100, out: -16 }] }), P(200)) });
  const [i] = Object.entries(road.landmarks).find(([, all]) => all[0].kind === "farmhouse");
  const near = growingOn(road).filter((one) => Math.abs(one.i - Number(i)) < 2 && one.tall > 1);
  const land = landOf(road);
  for (const one of near) { const at = land.placeAt(one.i * SEG); const out = (one.x - at.x) * at.cos - (one.z - at.z) * at.sin; assert.ok(out < 7 || out > 20, `${one.kind} in front of the house`); }
  const [f] = Object.entries(road.landmarks).find(([, all]) => all[0].kind === "fountain");
  assert.ok(planTown(road)[0][Number(f)].line > 18 && planTown(road)[1][Number(f)].line < 9);
});

test("the quay, the canal and the sea are where they were on a copy", () => {
  const town = MADE.find(({ name }) => name === "my town").road;
  assert.equal(landOf(town).canal.first, landOf(findRoad("town")).canal.first);
  const { made } = landOf(MADE.find(({ name }) => name === "my coast").road);
  assert.ok(made.seaToward(0.4) > 0.5 && made.seaToward(3.4) < 0.05);
});

test("each part has its own ground, whatever's next to it", () => {
  const { road } = MADE.find(({ name }) => name === "steep");
  const codes = new Set(Array.from({ length: road.count }, (_, i) => groundCode(road, i) % 10));
  assert.ok(codes.size >= 3);
});

test("driven any old way, off the road and on it, it never stops making sense", () => {
  for (const [n, { road }] of MADE.entries()) {
    const drive = createDrive(road.id);
    let seed = n + 3;
    const any = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    assert.ok(drive.ride, "it has springs, like the valley's own");
    for (let i = 0; i < 1500; i += 1) {
      const turn = i % 40 ? null : any() * 2 - 1;
      if (turn !== null) drive.testing = turn;
      step(drive, { gas: 1, brake: 0, steer: drive.testing * 0.5 });
      assert.ok([drive.at, drive.across, drive.ahead].every(Number.isFinite), road.name);
    }
  }
});
