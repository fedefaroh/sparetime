// The way into Night Drive, its dashboard, pulling over and the Garage: what they must hold to at every size.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAR_LIST } from "../src/lib/night-drive.js";
import { drawDashboard, planDashboard, scaleFor } from "../src/lib/night-drive-dashboard.js";
import { createCamera } from "../src/lib/night-drive-draw.js";
import { INTRO, createOpening, drawArriving, drawCar, drawFork, look, places } from "../src/lib/night-drive-fork.js";
import { FIRST, anyPlan, buildCar } from "../src/lib/night-drive-garage.js";
import { THINGS, createGarage, lookIn, planGarage, thingAt } from "../src/lib/night-drive-garage-room.js";
import { Light } from "../src/lib/night-drive-light.js";
import { blinking, drawPulledOver } from "../src/lib/night-drive-pulled-over.js";
import { airOf } from "../src/lib/night-drive-sky.js";
import { createTrip } from "../src/lib/night-drive-trip.js";
import { drawWorkshop, partAt } from "../src/lib/night-drive-workshop.js";
import { HEAD, PLINTH } from "../src/lib/joinery.js";

const read = (path) => readFileSync(new URL(`../src/components/sparetime/${path}`, import.meta.url), "utf8");
const SIZES = [[320, 568], [320, 640], [360, 720], [390, 664], [390, 700], [390, 844], [430, 932], [638, 866], [727, 1498], [768, 1024], [667, 375], [844, 390], [932, 430], [1024, 768], [1280, 700], [1280, 800], [1440, 789], [1599, 900], [1600, 1035], [1920, 970], [1920, 1080], [2560, 1300]];
const MODES = [null, "cars", "shoot", "photographs", "empty"];
const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a, w, h) => a.x >= 0 && a.y >= 0 && a.x + a.w <= w && a.y + a.h <= h;
const apart = (boxes, where) => boxes.forEach(([a, one], i) => boxes.slice(i + 1).forEach(([b, two]) => assert.ok(!over(one, two), `${where}: ${a} and ${b}`)));
const built = buildCar({ id: "one", name: "One", plan: anyPlan(() => 0.4) });

test("where the road splits, both signs are whole and apart, and the car hides neither its own name nor itself", () => {
  for (const [w, h] of [[156, 330], [130, 200], [195, 260], [300, 300], [420, 230], [470, 160], [560, 330]]) {
    for (const { id, tall } of [...CAR_LIST, { id: built, tall: built.tall }]) {
      const v = look(w, h, tall);
      const [left, right] = places(v);
      const where = `${w} by ${h}, ${id.name ?? id}`;
      assert.ok(left.x >= -1 && right.x + right.w <= w + 1 && left.x + left.w <= right.x + 1, `${where}: the signs`);
      const p = new Light(w, h);
      drawFork(p, v, {});
      const before = p.level.slice();
      drawCar(p, v, id, { still: true });
      assert.ok(p.level.every(Number.isFinite), where);
      assert.notDeepEqual(p.level, before, `${where}: the car's there`);
    }
  }
});

test("it starts in the dark, lights once, and ends with both ways lit", () => {
  assert.ok(INTRO.lamps < INTRO.letters && INTRO.letters < INTRO.board && INTRO.board < INTRO.done && INTRO.done <= 180, "in order, and over in three seconds");
  const of = { dark: 0, road: 0.25, town: 0.5, both: 1, left: 2, right: 3 };
  const shot = (id) => new Float32Array(16).fill(of[id]);
  const at = (since, side) => { const p = new Light(4, 4); drawArriving(p, shot, since, side); return p.level[0]; };
  assert.equal(at(0), 0);
  assert.equal(at(INTRO.done + 60), 1);
  assert.deepEqual([at(999, -1), at(999, 1)], [2, 3], "and the headlights go the way you point");
});

test("where the road splits, drawn in strips, is the same picture as drawn in one", () => {
  const [w, h, edges] = [640, 368, [0, 212, 428, 640]];
  for (const scene of [{ since: 0, side: 0 }, { since: INTRO.lamps + 6, side: 0 }, { since: INTRO.done, side: -0.4 }, { since: INTRO.done, side: 1, pose: { x: 3, z: 20, yaw: 0.3, blink: 1 } }]) {
    const whole = new Light(w, h);
    createOpening().draw(whole, { car: "wren", ...scene });
    edges.slice(1).forEach((to, i) => {
      const [from, p, opening] = [edges[i], new Light(w, h).strip(edges[i], edges[i + 1]), createOpening()];
      opening.draw(p, { car: "wren", ...scene });
      while (opening.ahead());
      opening.draw(p, { car: "wren", ...scene }); // and again, from what it kept
      let apart = 0;
      for (let y = 0; y < h; y += 1) for (let x = from; x < to; x += 1) apart = Math.max(apart, Math.abs(p.level[y * w + x] - whole.level[y * w + x]));
      assert.ok(apart < 1e-6, `${JSON.stringify(scene)}, from ${from}: ${apart}`);
    });
  }
});

test("the dashboard's keys are big enough, apart, and leave the road most of the screen", () => {
  const ROWS = [[["sky"], ["view"], ["pause"]], [["night"], ["free"]], [["on", 3], ["again", 3]], [["a"], ["b"], ["c"], ["d"], ["e"]]];
  const SETS = [[ROWS[0]], [ROWS[1], [["home", 2], ["left", 3]]], [ROWS[2], ROWS[0], [["change"], ["leave"]]], [ROWS[3], ROWS[3], ROWS[0]]];
  for (const [W, H] of SIZES) for (const rows of SETS) for (const body of [0, 400]) {
    const u = Math.max(1.5, Math.min(3, scaleFor(W, H, 100_000, 2)));
    const plan = planDashboard(W, H, { u, rows, body });
    const where = `${W} by ${H}, ${rows.length} rows, ${body}`;
    for (const { id, ...key } of plan.keys) {
      assert.ok(inside(key, plan.w, plan.h), `${where}: ${id} is on it`);
      assert.ok(key.h * u >= 44 && key.w * u >= 44, `${where}: ${id} is ${key.w * u} by ${key.h * u}`);
    }
    apart([["the window", plan.well], ...plan.keys.map(({ id, ...key }, i) => [`${id} ${i}`, key])], where);
    if (!body && rows.length === 1) assert.ok(plan.h * u < H * 0.4, `${where}: ${plan.h * u} tall`);
    const p = new Light(plan.w, plan.h);
    drawDashboard(p, plan);
    assert.ok(p.level.every(Number.isFinite), where);
  }
});

test("any car can pull over, on any road, and its lamps blink unless nothing's to move", () => {
  for (const car of [...CAR_LIST.map(({ id }) => id), built]) for (const [road, weather] of [["town", "rain"], ["coast", "fog"], ["mast", "snow"]]) {
    const { drive } = createTrip({ mode: "free", road, car, at: 400, time: "night", weather, rules: {} });
    const p = new Light(160, 200);
    drawPulledOver(p, drive, { ...createCamera(), air: airOf("night", weather) }, { still: true });
    assert.ok(p.level.every(Number.isFinite), `${car.name ?? car}, ${road}`);
  }
  const ticks = Array.from({ length: 240 }, (_, tick) => tick);
  assert.equal(new Set(ticks.map((tick) => blinking(tick, false))).size, 2);
  assert.equal(new Set(ticks.map((tick) => blinking(tick, true))).size, 1, "with reduced motion they stay as they are");
});

test("everything in the Garage is in the room, apart, and big enough to press", () => {
  for (const [W, H] of SIZES) for (const mode of MODES) {
    const plan = planGarage(W, H, mode);
    const { scale, w, h, view, pane, keys, things, back, tag, hung, slate } = plan;
    const where = `${W} by ${H}, ${mode ?? "building"}`;
    const keyed = Object.entries(keys);
    const boxes = [["the way back", back], ["the tag", tag], ["the drawer", pane], ["the camera", hung], ["the slate", slate], ...keyed].filter(([, box]) => box);
    for (const [id, box] of boxes) assert.ok(inside(box, w, h - PLINTH), `${where}: ${id} is in the room`);
    apart(boxes, where);
    for (const [id, box] of [...keyed, ["back", back], ...(tag ? [["tag", tag]] : []), ...(hung ? [["camera", hung]] : [])]) assert.ok(box.w * scale >= 44 && box.h * scale >= 44, `${where}: ${id} is ${box.w * scale} by ${box.h * scale}`);
    for (const { id, ...thing } of things) {
      assert.ok(inside(thing, w, h) && thing.w * scale >= 44, `${where}: ${id} is ${thing.w * scale} wide`);
      assert.ok(!over(thing, pane), `${where}: ${id} is clear of the drawer`);
    }
    if (!mode) assert.deepEqual([...things.map(({ id }) => id), ...(hung ? ["camera"] : [])], THINGS.map(([id]) => id), `${where}: everything's there`);
    assert.ok(view.y >= HEAD && view.h * scale >= 104, `${where}: the workshop is ${view.h * scale} tall`);
    assert.ok(pane.h * scale >= 104 && pane.w * scale >= 200, `${where}: the drawer is ${pane.w * scale} by ${pane.h * scale}`);
    const name = plan.name;
    assert.ok(name.x >= back.x + back.w && name.x + name.wide <= (tag ? tag.x : w), `${where}: its name is whole`);
  }
});

test("the Garage is painted whole, and what stands in front of the workshop lets it show", () => {
  for (const [W, H] of [[320, 568], [390, 844], [844, 390], [1280, 800], [1920, 1080]]) for (const mode of MODES) {
    const plan = planGarage(W, H, mode);
    const room = createGarage(plan, mode === "empty" ? null : built);
    const [all, front] = [new Uint32Array(room.width * room.height), new Uint32Array(plan.view.w * plan.view.h)];
    room.frame(all);
    room.front(front);
    assert.ok(all.every((value) => value >>> 24 === 255), `${W} by ${H}, ${mode}`);
    const clear = front.filter((value) => value === 0).length / front.length;
    assert.ok(clear > 0.4 && (mode || (plan.sill ? clear === 1 : clear < 1)), `${W} by ${H}, ${mode}: ${clear}`);
  }
});

test("whatever you build stands whole in the workshop, from beam to bench, at every size", () => {
  const cars = [{}, { shape: "van", height: "high", top: "luggage" }, { shape: "long" }].map((plan) => buildCar({ id: "one", name: "One", plan: { ...FIRST, ...plan } }));
  for (const [W, H] of SIZES) for (const car of cars) {
    const plan = planGarage(W, H);
    const { w, h } = plan.view;
    const seen = { ...lookIn(plan, car), turn: 0.6, still: true, air: airOf("night", "clear") };
    const [bare, p] = [new Light(w, h), new Light(w, h)];
    const kept = drawWorkshop(bare, null, seen);
    drawWorkshop(p, car, { ...seen, kept });
    let [left, right, top] = [w, 0, h];
    p.level.forEach((value, i) => {
      if (Math.abs(value - bare.level[i]) < 0.12) return;
      const [x, y] = [i % w, Math.floor(i / w)];
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y);
    });
    const where = `${W} by ${H}, ${car.tall.toFixed(1)} tall: from ${left} to ${right} of ${w}, ${top} down`;
    assert.ok(left > 0 && right < w - 1 && top > 0, where);
    assert.ok(right - left > Math.min(w * 0.4, h * 0.7), `${where}, and big enough to see`);
  }
});

test("pressing the car or the room finds what's there", () => {
  for (const [W, H] of SIZES) {
    const plan = planGarage(W, H);
    const seen = lookIn(plan, built);
    const [parts, things] = [new Set(), new Set()];
    for (let y = 0; y < plan.view.h; y += 3) for (let x = 0; x < plan.view.w; x += 3) {
      const part = partAt(built, { width: plan.view.w, height: plan.view.h, turn: 0.6, ...seen }, x, y);
      if (part) parts.add(part); else things.add(thingAt(plan.view, seen, x, y));
    }
    assert.ok(parts.size >= 4, `${W} by ${H}: ${[...parts]}`);
    for (const id of things) assert.ok(id === null || THINGS.some(([each]) => each === id), id);
  }
});

test("the Garage still does everything it did", () => {
  const garage = read("nightdrive/Garage.jsx");
  for (const kept of ["<YourCars", "<Photographs", "<Shoot", "<PartTiles", "<Typed", "useEditKeys", "takePrint", "anyPlan", "clearCar", "earlierOf", "saveCar", "keepName", "takeOut", "undo", "redo", "asSaved", "putTogether", "putBack", "setUpAgain", "<EmptyFloor"]) assert.ok(garage.includes(kept), kept);
  for (const [name, kept] of [["Front", ["reduceMotion", "onCarryOn", "WITH_FRIENDS ?"]], ["Drive", ["reduceMotion", "<Controls", "<SkyChoices"]]]) for (const each of kept) if (each !== "<SkyChoices") assert.ok(read(`nightdrive/${name}.jsx`).includes(each), `${name}: ${each}`);
});
