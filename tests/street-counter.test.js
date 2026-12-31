import assert from "node:assert/strict";
import test from "node:test";
import { nameFor } from "../src/lib/making-room.js";
import { NAMES, drawCounter, planCounter } from "../src/lib/street-counter.js";
import { HOUR } from "../src/lib/wood.js";

const SIZES = [[320, 568], [360, 640], [375, 667], [391, 806], [414, 896], [667, 375], [768, 1024], [844, 390], [932, 430], [1024, 700], [1280, 720], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const ways = [{}, { before: true }, { reading: true }, { reading: true, before: true }];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

test("everything on the counter has its own place, inside the room, at every size", () => {
  for (const [W, H] of SIZES) for (const way of ways) {
    const plan = planCounter(W, H, way), where = `${W}×${H} ${JSON.stringify(way)}`;
    const things = way.reading ? { town: plan.town, page: plan.page, ...(plan.shape === "wide" ? { purses: plan.purses } : {}) } : { town: plan.town, map: plan.map, front: plan.front, radio: plan.radio, talk: plan.talk, purses: plan.purses, ...Object.fromEntries(plan.keys.map((key, i) => [`key ${i}`, key])) };
    const list = Object.entries(things).filter(([, box]) => box);
    for (const [name, box] of list) assert.ok(box.x >= 0 && box.y >= 34 && box.w > 0 && box.h > 0 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${name} is in the room at ${where}: ${JSON.stringify(box)}`);
    list.forEach(([a, one], i) => list.slice(i + 1).forEach(([b, two]) => assert.ok(apart(one, two), `${a} and ${b} are apart at ${where}`)));
  }
});

test("there's room for a finger on every key, and for what's said", () => {
  for (const [W, H] of SIZES) for (const way of ways) {
    const { keys, talk, purses, page, scale, shape } = planCounter(W, H, way);
    for (const key of keys) assert.ok(key.w * scale >= 40 && key.h * scale >= 40, `${W}×${H}`);
    assert.ok(talk.w * scale >= 280 && talk.h * scale >= 180, `${W}×${H}: ${talk.w * scale} by ${talk.h * scale}`);
    assert.ok(shape === "wide" ? (purses.h * scale) / 4 >= 48 : purses.h * scale >= 48, `${W}×${H}`);
    if (page) assert.ok(page.h * scale >= 260, `${W}×${H}`);
  }
});

test("on a computer the whole town is in the window, and the name fits in the beam everywhere", () => {
  for (const [W, H] of [[1280, 800], [1440, 900], [1920, 1080], [2560, 1440]]) assert.equal(planCounter(W, H).whole, true, `${W}×${H}`);
  for (const [W, H] of SIZES) { const { w } = planCounter(W, H), space = w - (w < 230 ? 40 : 68) - (w >= 470 ? 124 : 0); assert.ok(nameFor(NAMES, w).wide <= space, `${W}`); }
});

test("the counter is drawn in every light, and reading lays a page on it", () => {
  for (const part of Object.keys(HOUR)) for (const [W, H] of [[391, 806], [844, 390], [1280, 800]]) for (const way of ways) {
    const plan = planCounter(W, H, way), room = drawCounter(plan, part), target = new Uint32Array(plan.w * plan.h);
    room.frame(target);
    assert.ok(target.every((pixel) => pixel >>> 24 === 255), `${part} ${W}`);
    if (plan.page) assert.ok(room.pixels.pixels[(plan.page.y + 40) * plan.w + plan.page.x + 40] > 190);
  }
});
