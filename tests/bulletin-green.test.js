import test from "node:test";
import assert from "node:assert/strict";
import { CORK, drawCork, drawGreen, hang, planGreen } from "../src/lib/bulletin-green.js";

const SIZES = [[320, 568], [391, 806], [480, 330], [844, 390], [768, 1024], [940, 560], [1024, 768], [1280, 800], [1920, 1080]];
const inside = (one, { w, h }, name) => assert.ok(one.x >= 0 && one.y >= 0 && one.x + one.w <= w && one.y + one.h <= h, name);

test("green: at every size the rail, the cork and the shelf each have their own place, with room to read and to press", () => {
  for (const [W, H] of SIZES) {
    const plan = planGreen(W, H), { rail, cork, shelf, keys, search, display, docks, scale } = plan, at = `${W}×${H}`;
    for (const [name, one] of Object.entries({ rail, cork, keys, search, display, docks })) if (one) inside(one, plan, `${name} at ${at}`);
    assert.ok(rail.y + rail.h <= cork.y && cork.y + cork.h <= shelf.y, `one under another at ${at}`);
    assert.ok(cork.h * scale >= 130, `room for a paper at ${at}`);
    assert.ok(keys.h * scale >= 44, `keys to press at ${at}`);
    if (search) assert.ok(search.x + search.w < display.x && (!docks || docks.x + docks.w < search.x), at);
  }
});

test("green: the same place in four lights, with a lamp and a moth only after dark", () => {
  const plan = planGreen(1280, 800), seen = ["morning", "day", "evening", "night"].map((part) => {
    const room = drawGreen(plan, part), frames = [0, 5].map((n) => { const target = new Uint32Array(room.width * room.height); room.frame(target, n); return target; });
    assert.ok(frames[0].some((dot, i) => dot !== frames[1][i]), `${part} is alive`);
    const [x] = plan.lamps;
    return { lamp: room.pixels.pixels[(plan.top + 18) * plan.w + x - 2], all: room.pixels.pixels.reduce((sum, gray) => sum + gray, 0) };
  });
  assert.ok(seen[3].lamp > 200 && seen[2].lamp > 200 && seen[1].lamp < 200);
  assert.ok(seen[1].all > seen[2].all && seen[2].all > seen[3].all);
  for (const part of Object.keys(CORK)) assert.equal(drawCork(part).pixels.length, 96 * 96);
});

test("green: papers hang in the shortest column, never over one another, and the newest stay at the top", () => {
  const tall = [300, 120, 180, 90, 240, 140, 60], { spots, height } = hang(tall, 3, 20);
  assert.deepEqual(spots.slice(0, 3), [0, 1, 2].map((column) => ({ column, top: 0 })));
  spots.forEach((one, i) => spots.slice(0, i).forEach((other, j) => { if (one.column === other.column) assert.ok(one.top >= other.top + tall[j] + 20); }));
  assert.equal(height, Math.max(...spots.map(({ top }, i) => top + tall[i])));
  assert.deepEqual(hang([], 3, 20), { spots: [], height: 0 });
  assert.deepEqual(hang([50, 60], 1, 10).spots.map(({ top }) => top), [0, 60]);
});
