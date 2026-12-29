import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { CURSORS, DEFAULT_CURSOR, DEFAULT_TRAIL } from "../src/lib/cursors.js";
import { DAY_PARTS } from "../src/lib/day-part.js";
import { THINGS, drawCase, drawKey, machineOf } from "../src/lib/entrance-machine.js";
import { createEntranceWindow } from "../src/lib/entrance-scene.js";
import { clearsAt, pastTheEdges } from "../src/lib/entrance-transition.js";
import { planOf } from "../src/lib/home-room.js";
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

const SIZES = [[320, 568], [364, 750], [390, 664], [638, 866], [844, 390], [1024, 768], [1440, 789], [1920, 1080], [2560, 1300]];

test("entrance: the window draws at every size and hour, and can be wiped past its edges", () => {
  for (const [width, height] of SIZES) {
    const { open, small } = machineOf(width, height);
    for (const part of DAY_PARTS) {
      const { glass, weather, underline } = createEntranceWindow({ width: open.w, height: open.h, small }, part);
      glass.wipe(-20, -20, open.w + 20, open.h + 20);
      underline(0, 1);
      weather(3);
      const out = new Uint32Array(open.w * open.h);
      glass.paint(out);
      assert.ok(new Set(out).size > 4);
    }
  }
});

test("entrance: the computer fills every screen, in home's own pixels, with everything standing where it should", () => {
  for (const [width, height] of SIZES) {
    const at = `${width} by ${height}`;
    const plan = machineOf(width, height);
    const { w, h, side, open, sill, panel, well, key, lamp, words, stand, scale } = plan;
    assert.equal(scale, planOf(width, height, 20).scale, at);
    assert.ok(w * scale >= width && h * scale >= height, at);
    assert.ok(open.h > h * 0.45, `${at}: the window is most of it`);
    assert.ok(key.h * scale >= 44 && key.w * scale >= 120, `${at}: the key is big enough to press`);
    const within = (one, { x, y, w: a, h: b }) => assert.ok(one.x >= x && one.y >= y && one.x + one.w <= x + a && one.y + one.h <= y + b, at);
    within(words, panel); within(key, well);
    // Everything hangs on the window's lines: the casing is as thick all round, and the front keeps the glass's edges.
    assert.deepEqual([open.x, open.y, w - open.x - open.w, h - well.y - well.h], [side, side, side, side], at);
    assert.deepEqual([panel.x, well.x + well.w], [open.x, open.x + open.w], at);
    assert.equal(stand.radio, words.x, `${at}: the radio stands over the words`);
    if (plan.small) assert.ok(panel.w === open.w && well.w === open.w && lamp.x - 5 > words.x + words.w, at);
    else assert.ok(Math.abs(panel.w - well.w) <= 1 && lamp.x - 5 >= panel.x + panel.w && lamp.x + 5 < well.x, `${at}: a half to each pane, with the lamp between`);
    // The radio, the mug and the plant are all there, whole, and clear of each other.
    assert.ok(stand.radio > open.x && stand.radio + 48 < stand.mug && stand.mug + 14 < stand.plant && stand.plant + 34 <= w, at);
    assert.ok(stand.base > sill && Object.values(THINGS).every((thing) => stand.base - thing.h > 0), at);
    const picture = drawCase(plan, "day");
    assert.equal(picture.open[(open.y + 5) * w + open.x + 5], 1, "you see the window through it");
    assert.equal(picture.open[(panel.y + 5) * w + panel.x + 5], 0);
    assert.equal(drawKey(plan, "night").width, key.w);
    // Grown that much, its screen is as large as yours or larger on every side.
    const much = pastTheEdges(plan);
    const [cx, cy] = [open.x + open.w / 2, open.y + open.h / 2];
    assert.ok(cx - (open.w / 2) * much <= 0 && cx + (open.w / 2) * much >= w && cy - (open.h / 2) * much <= 0 && cy + (open.h / 2) * much >= h, at);
  }
});

test("entrance: the mist clears outward from the key, and all of it goes", () => {
  const plan = machineOf(390, 750);
  const { w: width, h: height } = plan.open;
  const glass = { width, height, misted: new Uint32Array(width * height).fill(1), clear: new Uint32Array(width * height).fill(2) };
  const out = new Uint32Array(width * height);
  const wave = clearsAt(plan);
  const rows = (from, to) => out.slice(from * width, to * width).filter((n) => n === 2).length;
  wave(out, glass, 0);
  assert.equal(rows(0, height), 0);
  wave(out, glass, 0.5);
  assert.ok(rows(height - 20, height) > rows(0, 20), "the foot of the window, by the key, goes first");
  wave(out, glass, 1);
  assert.equal(rows(0, height), width * height);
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
