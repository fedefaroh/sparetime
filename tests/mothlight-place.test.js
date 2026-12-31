import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { LANTERNS, createPorch, drawBulb, drawPorchRoom, planPorch } from "../src/lib/moth-porch.js";
import { createFlight } from "../src/lib/mothlight-draw.js";
import { createRun, press, release, step } from "../src/lib/mothlight-engine.js";
import { ENDLESS, NIGHTS } from "../src/lib/mothlight-nights.js";
import { Light, MOST_TONES, toneGray } from "../src/lib/night-drive-light.js";
import { layoutFor } from "../src/lib/machine.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SIZES = [[1280, 800], [1024, 700], [1440, 900], [1920, 1080], [1600, 1035], [1024, 768], [768, 1024], [820, 1180], [600, 960], [391, 806], [375, 667], [320, 568], [430, 932], [844, 390], [667, 375], [932, 430], [740, 360]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const routes = [...NIGHTS.map(({ id }) => id), ENDLESS];

test("mothlight's place: every lantern and key is whole, apart and big enough to press at every size", () => {
  for (const [W, H] of SIZES) {
    const plan = planPorch(W, H), { scene, foot, lanterns, hold, pause, row, says, fly, about, chime, scale } = plan, at = `${W}x${H}`;
    assert.equal(lanterns.length, LANTERNS); assert.equal(LANTERNS, routes.length);
    for (const box of lanterns) { assert.ok(within(box, scene), `${at} lantern`); assert.ok(box.w * scale >= 40 && box.h * scale >= 44, `${at} lantern ${box.w * scale}x${box.h * scale}`); }
    lanterns.forEach((a, i) => lanterns.slice(i + 1).forEach((b) => assert.ok(apart(a, b), `${at} lanterns meet`)));
    if (chime) lanterns.forEach((one) => assert.ok(apart(one, chime), `${at} chimes`));
    for (const one of [hold, pause, row, says, fly, about]) assert.ok(within(one, foot), `${at} foot`);
    for (const set of [[hold, pause, row, says], [fly, about]]) set.forEach((a, i) => set.slice(i + 1).forEach((b) => assert.ok(apart(a, b), `${at} foot meets`)));
    for (const key of [hold, pause, fly]) assert.ok(key.h * scale >= 44 && key.w * scale >= 88, `${at} key ${key.w * scale}x${key.h * scale}`);
    assert.ok(apart(scene, foot), `${at} the picture is whole`); assert.ok(plan.h <= Math.ceil(H / scale), `${at} nothing to scroll in a flight`);
  }
});

test("mothlight's place: the porch draws every state of a lantern, and the moth goes where it's sent", () => {
  const plan = planPorch(1280, 800), { scene } = plan, room = drawPorchRoom(plan), target = new Uint32Array(plan.w * plan.h), picture = new Uint32Array(scene.w * scene.h);
  room.frame(target); assert.ok(target.every(Boolean));
  const porch = createPorch(plan, { lit: (i) => ({ flame: i / 7, rays: i === 6 }), at: 0 }), start = porch.who.x;
  assert.equal(porch.paint(picture, 1, false), false);
  porch.go(4); assert.equal(porch.paint(picture, 1.05, false), true); assert.ok(porch.who.x > start);
  for (let i = 0; i < 200; i += 1) porch.paint(picture, 1.1 + i * 0.05, false);
  assert.ok(Math.abs(porch.who.x - (plan.lanterns[4].cx - scene.x)) < plan.lanterns[4].body);
  porch.go(0); assert.equal(porch.paint(picture, 20, true), false); assert.equal(porch.who.x, start, "with less motion it's simply there");
});

test("mothlight's place: every night draws at every size, in the machine's own grays, and drawing never changes the flight", () => {
  const grays = new Set(Array.from({ length: MOST_TONES }, (_, i) => toneGray(i)));
  for (const [W, H] of [[1280, 800], [391, 806], [844, 390], [320, 568]]) for (const id of routes) {
    const { scene } = planPorch(W, H), flight = createFlight(scene, id), run = createRun(id, () => 0.5), target = new Uint32Array(scene.w * scene.h);
    press(run); for (let i = 0; i < 30; i += 1) { if (i === 20) release(run); step(run, () => 0.5); }
    const before = JSON.stringify(run); flight.paint(target, run, false); flight.paint(target, run, true); assert.equal(JSON.stringify(run), before);
    assert.ok(target.every((pixel) => grays.has(pixel & 255)), `${W} ${id}`);
    assert.ok(scene.w / flight.k >= 103, `${W} there's far enough to see ahead`); assert.ok(97 * flight.k <= scene.h + 1, `${W} the whole height is in the picture`);
  }
});

test("mothlight's place: a lamp of the row looks different ahead, next, lit and bright", () => {
  const seen = ["ahead", "next", "lit", "bright"].map((state) => { const p = new Light(20, 26); drawBulb(p, 20, 26, state); return p.level.join(); });
  assert.equal(new Set(seen).size, 4);
});

test("mothlight's place: nothing is laid over the middle of the picture, and it's a room", () => {
  const flight = read("src/components/sparetime/mothlight/Flight.jsx"), program = read("src/components/sparetime/programs/MothlightProgram.jsx");
  assert.ok(!/GameOverlay|ProgramWindow/.test(flight + program)); assert.match(program, /<Room /);
  assert.ok(!existsSync(new URL("../src/components/sparetime/mothlight/NightList.jsx", import.meta.url)));
  assert.equal(layoutFor("mothlight"), "room");
});
