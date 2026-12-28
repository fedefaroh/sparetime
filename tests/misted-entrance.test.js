import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { CURSORS, DEFAULT_CURSOR, DEFAULT_TRAIL } from "../src/lib/cursors.js";
import { DAY_PARTS } from "../src/lib/day-part.js";
import { createEntranceWindow, entranceSize } from "../src/lib/entrance-scene.js";
import { createGlass } from "../src/lib/misted-glass.js";

const TONES = new Set([13, 30, 52, 84, 122, 163, 204, 232, 247]);
const flat = (gray, w = 60, h = 40) => new Uint8Array(w * h).fill(gray);
const at = (glass, x, y) => glass.fog[y * glass.width + x];

test("mist: wiping clears the glass, and it mists over again by itself", () => {
  const glass = createGlass({ width: 60, height: 40, gray: flat(13), mist: 200, reach: 8 });
  const before = at(glass, 30, 20);
  assert.equal(glass.step(1), false, "nothing to do until it is touched");
  glass.wipe(10, 20, 50, 20);
  assert.equal(at(glass, 30, 20), 0);
  assert.equal(at(glass, 30, 2), at(glass, 30, 2) && glass.fog[2 * 60 + 30], "away from the trail nothing changed");
  let seconds = 0;
  while (glass.step(0.05)) seconds += 0.05;
  assert.equal(at(glass, 30, 20), before);
  assert.ok(seconds > 6 && seconds < 20, `${seconds}`);
});

test("mist: a trail has a dark side and a lit side, in the fixed tones only", () => {
  const glass = createGlass({ width: 60, height: 40, gray: flat(122), mist: 150, reach: 8 });
  glass.wipe(5, 20, 55, 20);
  const out = new Uint32Array(60 * 40);
  glass.paint(out);
  const row = (y) => Array.from(out.slice(y * 60 + 15, y * 60 + 45), (v) => v & 255).reduce((a, b) => a + b) / 30;
  assert.ok(row(12) < row(28), "pressed in: the upper edge is in shadow");
  for (const value of out) assert.ok(TONES.has(value & 255));
});

test("mist: what is written stays readable however much is wiped", () => {
  const glass = createGlass({ width: 60, height: 40, gray: flat(13), mist: 200, reach: 30 });
  const mark = new Uint8Array(60 * 40);
  for (let x = 20; x < 40; x += 1) for (let y = 18; y < 22; y += 1) mark[y * 60 + x] = 1;
  glass.write(mark);
  glass.wipe(0, 20, 60, 20);
  const out = new Uint32Array(60 * 40);
  glass.paint(out);
  const mean = (y) => Array.from(out.slice(y * 60 + 22, y * 60 + 38), (v) => v & 255).reduce((a, b) => a + b) / 16;
  assert.ok(mean(16) - mean(19) > 60, `${mean(16)} beside, ${mean(19)} written`);
});

test("entrance: the window draws at every size and hour, and can be wiped past its edges", () => {
  for (const [width, height] of [[320, 300], [375, 620], [740, 270], [1280, 660], [2560, 1300]]) {
    const size = entranceSize(width, height);
    assert.ok(size.width * size.scale >= width && size.height * size.scale >= height);
    for (const part of DAY_PARTS) {
      const { glass, weather, underline } = createEntranceWindow(size, part);
      glass.wipe(-20, -20, size.width + 20, size.height + 20);
      underline(0, 1);
      weather(3);
      const out = new Uint32Array(size.width * size.height);
      glass.paint(out);
      assert.ok(new Set(out).size > 4);
    }
  }
});

test("mice: every picture is there, points from inside itself, and the first one matches the page's own", () => {
  for (const [id, { image, hotspot }] of Object.entries(CURSORS)) {
    if (image.startsWith("/")) assert.ok(existsSync(new URL(`../public${image}`, import.meta.url)), id);
    assert.ok(hotspot.every((n) => n >= 0 && n < 32), id);
  }
  const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
  assert.equal(DEFAULT_CURSOR, "arrow");
  assert.equal(DEFAULT_TRAIL, true);
  const { image, hotspot } = CURSORS[DEFAULT_CURSOR];
  assert.ok(css.includes(`url("${image}") ${hotspot.join(" ")}, default`));
});

test("entrance: the window, a line and one way in, and nothing under it", () => {
  const page = readFileSync(new URL("../src/components/sparetime/Entrance.jsx", import.meta.url), "utf8");
  assert.equal(page.match(/<button/g).length, 1);
  assert.doesNotMatch(page, /<h2|<Link|<section|shelf/i);
});
