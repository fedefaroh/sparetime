import assert from "node:assert/strict";
import test from "node:test";
import { createDrive } from "../src/lib/night-drive.js";
import { createCamera, dashGrain, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { dashParts } from "../src/lib/night-drive-dash.js";
import { Light } from "../src/lib/night-drive-light.js";
import { drawPulledOver } from "../src/lib/night-drive-pulled-over.js";
import { SPILL, balanced, createShare, evenly, heldStep, nextSize, nextStep, workersFor } from "../src/lib/night-drive-share.js";
import { FIRST, buildCar } from "../src/lib/night-drive-garage.js";
import { TEMPLATES, roadOf } from "../src/lib/night-drive-maker.js";
import { airOf } from "../src/lib/night-drive-sky.js";
import { createTrip, othersOf } from "../src/lib/night-drive-trip.js";

const SIZES = [900_000, 520_000, 330_000, 180_000];

test("strips drawn apart make exactly the picture drawn whole, whatever the road, the weather or the view", () => {
  const [w, h] = [420, 250];
  for (const [road, weather, view] of [["hill", "rain", "behind"], ["town", "storm", "bonnet"], ["coast", "clear", "inside"], ["forest", "snow", "behind"], ["airfield", "fog", "behind"], ["mast", "clear", "pulled"]]) {
    const drive = createDrive(road, "wren", 640);
    Object.assign(drive, { ticks: 777, moved: true });
    const camera = { ...createCamera(), air: airOf("night", weather) };
    follow(camera, drive, false);
    const draw = (p) => (view === "pulled" ? drawPulledOver(p, drive, camera, { tick: 5 }) : drawDrive(p, drive, camera, { view, others: [{ car: "wren", at: 662, across: -1.7, facing: 0, faint: true, name: "Ann" }] }));
    const whole = new Light(w, h);
    draw(whole);
    const all = new Uint32Array(w * h);
    whole.onto(all);
    const edges = evenly(w, 3);
    for (let i = 0; i < 3; i += 1) {
      const [from, to] = [edges[i], edges[i + 1]];
      const p = new Light(w, h);
      p.level.fill(0.77); // anything it leaves undrawn would show
      draw(p.strip(from - SPILL, to + SPILL));
      const cut = new Uint32Array((to - from) * h);
      p.cut(from, to, cut);
      let wrong = 0;
      for (let y = 0; y < h; y += 1) for (let x = from; x < to; x += 1) if (cut[y * (to - from) + x - from] !== all[y * w + x]) wrong += 1;
      assert.equal(wrong, 0, `${road}, ${weather}, ${view}, strip ${i}`);
    }
  }
});

test("the strips meet on every fourth column, and even up by how long each takes", () => {
  assert.deepEqual(evenly(1200, 6), [0, 200, 400, 600, 800, 1000, 1200]);
  let edges = evenly(1203, 4);
  const cost = (x) => (x < 300 ? 4 : 1); // the left of the picture is four times the work
  const took = () => edges.slice(1).map((to, i) => { let sum = 0; for (let x = edges[i]; x < to; x += 1) sum += cost(x); return sum; });
  const spread = (list) => Math.max(...list) / Math.min(...list);
  const before = spread(took());
  for (let i = 0; i < 12; i += 1) edges = balanced(edges, took());
  assert.ok(spread(took()) < 1.1 && before > 3, String(took()));
  assert.equal(edges[0], 0);
  assert.equal(edges.at(-1), 1203);
  assert.ok(edges.slice(0, -1).every((edge, i) => edge % 4 === 0 && edge < edges[i + 1]));
  assert.deepEqual(balanced([0, 100, 200], [0, 0]), [0, 100, 200]);
});

test("the picture goes coarser when it's late, finer only when there's plenty of room, and never back and forth", () => {
  assert.equal(nextSize(SIZES, 0, { late: 0.5, ms: 20 }), 1);
  assert.equal(nextSize(SIZES, 3, { late: 1, ms: 99 }), 3);
  assert.equal(nextSize(SIZES, 1, { late: 0.1, ms: 15 }), 1); // slow, but in time
  assert.equal(nextSize(SIZES, 0, { late: 0, ms: 3 }), 0);
  assert.equal(nextSize(SIZES, 1, { late: 0, ms: 3 }), 0);
  for (const ms of [17, 20, 30]) assert.equal(nextSize(SIZES, 1, { late: 0, ms: ms * (SIZES[1] / SIZES[0]) }), 1); // what was too much a moment ago
});

test("small machines draw it themselves, and big ones leave some of their cores alone", () => {
  assert.deepEqual([1, 2, 4, 8, 10, 32].map(workersFor), [0, 0, 2, 5, 5, 5]);
  assert.equal(createShare(4, {}), null); // nowhere to run them here
});

test("only the last picture asked for is drawn, and a worker that fails is told of once", () => {
  const made = [];
  globalThis.Worker = class {
    constructor() { made.push(this); this.sent = []; }
    postMessage(data) { this.sent.push(data); }
    terminate() { this.ended = true; }
  };
  try {
    const shown = [];
    let failed = 0;
    const share = createShare(2, { onPicture: (strips, size) => shown.push([strips.map(({ from, to }) => [from, to]), size]), onPace: () => {}, onFail: () => { failed += 1; } });
    const scene = (id) => () => ({ width: 200, height: 100, scene: { drive: { road: "hill" }, id }, road: null });
    for (const id of [1, 2, 3]) share.draw(scene(id));
    const answer = (worker) => worker.onmessage({ data: { frame: worker.sent.at(-1).frame, pixels: new ArrayBuffer(8), took: 4 } });
    answer(made[0]);
    assert.equal(shown.length, 0);
    answer(made[1]);
    assert.deepEqual(shown[0], [[[0, 100], [100, 200]], { width: 200, height: 100 }]);
    assert.deepEqual(made[0].sent.map((one) => one.scene.id), [1, 3]);
    made[0].onerror();
    made[1].onerror();
    assert.equal(failed, 1);
    assert.ok(made.every((worker) => worker.ended));
    share.draw(scene(4));
    assert.equal(made[0].sent.length, 2);
  } finally {
    delete globalThis.Worker;
  }
});

test("the painted lines stand out from the wet road under your own lamps", () => {
  const drive = createDrive("hill", "wren", 1500);
  const camera = { ...createCamera(), air: airOf("night", "storm") };
  follow(camera, drive, true);
  const p = new Light(960, 520);
  drawDrive(p, drive, camera, { view: "inside", still: true });
  const row = Math.round(520 * 0.56);
  const seen = [...p.level.subarray(row * 960, (row + 1) * 960)];
  const tar = [...seen].sort((a, b) => a - b)[700];
  assert.ok(Math.max(...seen) > tar + 0.15, `${Math.max(...seen)} against ${tar}`);
});

test("the dashboard is as big on a fine picture as on a coarse one, and its radio never too small to press", () => {
  for (const [width, height] of [[1280, 688], [854, 459], [640, 344], [1440, 800], [390, 560], [360, 500]]) {
    const grain = dashGrain(width, height);
    const { radio } = dashParts(Math.ceil(width / grain), Math.ceil(height / grain));
    assert.ok(width / grain > 230 && width / grain < 520, `${width} at ${grain}`);
    if (width < 500 || width > 1200) assert.ok(radio.height * grain > 40);
  }
});

test("everything there is to draw can be handed to a worker, with a road and a car of your own", () => {
  for (const template of TEMPLATES) {
    const road = roadOf({ name: "Mine", plan: template.plan() });
    assert.equal(structuredClone(road).id, road.id);
    const mine = buildCar({ id: "kite", name: "Kite", plan: FIRST });
    const trip = createTrip({ mode: "free", road: road.id, car: mine, rules: { traffic: "busy" } });
    const camera = { ...createCamera(), air: airOf("night", "rain") };
    follow(camera, trip.drive, false);
    const scene = structuredClone({ drive: trip.drive, camera, look: { view: "behind", others: othersOf(trip), call: null, reading: null } });
    const [here, there] = [new Light(240, 140), new Light(240, 140)];
    drawDrive(here, trip.drive, camera, { view: "behind", others: othersOf(trip) });
    drawDrive(there, scene.drive, scene.camera, scene.look);
    assert.deepEqual(there.level, here.level);
  }
});

test("where the graphics chip draws it, a slow moment never leaves the picture coarse for good", () => {
  const limits = { slow: 24, easy: 17.5, fewest: 3 };
  const run = (pace, list) => list.reduce((now, ms) => nextStep(now, ms, limits), pace);
  const coarse = run({ step: 0 }, [33, 33, 33, 33, 33]);
  assert.equal(coarse.step, 3);
  assert.equal(run(coarse, Array(9).fill(8.3)).step, 0, "it comes back by itself");
  assert.equal(run(coarse, Array(20).fill(20)).step, 3, "but not while it's only just keeping up");
  // A machine that can't manage the finer one tries it less and less often: eight times here, where it would have been a hundred.
  let [pace, changes] = [{ step: 1 }, 0];
  for (let n = 0; n < 400; n += 1) { const next = nextStep(pace, pace.step === 0 ? 30 : 12, limits); changes += next.step !== pace.step ? 1 : 0; pace = next; }
  assert.ok(changes <= 16, `${changes} changes`);
});
test("a screen that only shows thirty a second isn't a reason for a coarse picture, and a slow machine still is", () => {
  const limits = { slow: 24, easy: 17.5, fewest: 5 }, play = (pace, many, at) => { const seen = []; for (let n = 0; n < many; n += 1) { pace = heldStep(pace, at(pace.step), limits); seen.push(pace.step); } return [pace, seen]; };
  const [capped, seen] = play({ step: 0 }, 60, () => 33.3); assert.equal(capped.step, 0); assert.ok(Math.max(...seen) <= 2); assert.ok(seen.slice(4).every((step) => step === 0), "and it doesn't keep trying");
  const [slow] = play({ step: 0 }, 60, (step) => [60, 45, 30, 20, 12, 8][step]); assert.ok(slow.step >= 2 && slow.step <= 4, `${slow.step}`);
  const shown = (ms) => Math.ceil(ms / 16.7 - 0.01) * 16.7, [stepped] = play({ step: 0 }, 60, (step) => shown([32, 22, 13, 9, 5, 3][step])); assert.ok(stepped.step >= 1 && stepped.step <= 2, `${stepped.step}`);
  const [worse] = play(capped, 20, (step) => [70, 50, 33.3, 33.3, 33.3, 33.3][step]); assert.ok(worse.step >= 1, "slower than it was held at"); const [free] = play(capped, 20, () => 8.3); assert.equal(free.step, 0); assert.equal(free.held, 0);
  let n = 0; const [back] = play(capped, 20, () => (n++ === 0 ? 48 : 33.3)); assert.equal(back.step, 0, "one bad moment doesn't leave it coarse");
});
