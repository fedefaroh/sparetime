import test from "node:test";
import assert from "node:assert/strict";
import { drawSite, foundOn, spotsOn, thingsIn } from "../src/lib/internet-draw.js";
import { PAGES, SITES } from "../src/lib/internet-pages.js";
import { SOCKETS, drawCord, drawLine, planLine, startle } from "../src/lib/line-room.js";

const SIZES = [[320, 568], [375, 667], [391, 806], [600, 960], [768, 1024], [844, 390], [667, 375], [940, 600], [1024, 768], [1280, 700], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

test("The line room: at every size its glass, keys, sockets and drawer are all in the room, and none is over another", () => {
  for (const [w, h] of SIZES) {
    const plan = planLine(w, h), parts = { glass: plan.screen, bar: plan.bar, keys: plan.keys, drawer: plan.drawer, win: plan.win, ...Object.fromEntries(plan.sockets.map((s, i) => [SOCKETS[i], s])) };
    const there = Object.entries(parts).filter(([, box]) => box);
    for (const [name, box] of there) {
      assert.ok(box.x >= 0 && box.y >= 34 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${w}×${h}: ${name} is out of the room`);
      if (!["win", "glass"].includes(name)) assert.ok(box.h * plan.scale >= 44, `${w}×${h}: ${name} is too small to press`);
      for (const [other, its] of there) if (other !== name) assert.ok(apart(box, its), `${w}×${h}: ${name} is over ${other}`);
    }
    assert.ok(plan.screen.w >= 140 && plan.screen.h >= 100, `${w}×${h}: there's no room to read`);
    assert.ok(plan.drawer || plan.keys, "the kept pages can always be reached");
  }
});

test("The line room: there's a socket for the directory and for every site, and a plug pushed in one covers it and no other", () => {
  assert.deepEqual([...SOCKETS].sort(), ["directory", ...Object.keys(SITES)].sort());
  for (const [w, h] of SIZES) {
    const plan = planLine(w, h), drawn = (to, plugged) => { const pixels = new Map(); drawCord((x, y, gray) => pixels.set(`${x},${y}`, gray), () => {}, plan, to, plugged); return pixels; };
    plan.jacks.forEach((jack) => {
      const cord = drawn(jack, true);
      plan.jacks.forEach((one) => assert.equal(cord.get(`${one.x - 2},${one.y - 2}`) === 247, one === jack, `${w}×${h}`));
    });
    const loose = drawn(plan.loose, false);
    for (const { x, y } of plan.jacks) assert.ok(!loose.has(`${x},${y}`), `${w}×${h}: a loose plug lies over a socket`);
  }
});

test("The line room: the birds go when they're startled and come back, and stay put when nothing moves", () => {
  const plan = planLine(1280, 800), room = drawLine(plan, "day", [true, true, false, true]), target = new Uint32Array(plan.w * plan.h);
  const at = (n, still = false) => { room.frame(target, n, { still, bell: 0, look: null }); return Uint32Array.from(target); };
  const resting = at(0, true);
  startle();
  assert.deepEqual(at(1, true), resting);
  at(2); startle(); at(3);
  assert.notDeepEqual(at(60, false), at(60, true));
  at(400);
  assert.deepEqual(at(401, true), resting);
});

test("The line room: everything that can be touched is in its picture, big enough to press, and changes it", () => {
  for (const w of [142, 178, 283, 416, 800]) for (const [site, least] of [["alder", 2], ["tern", 2], ["wren", 3]]) {
    const things = thingsIn(site, w, 78), look = { part: "day", open: true, time: new Date(2027, 1, 1, 9, 20) }, before = drawSite(site, w, 78, look, 9).pixels;
    assert.ok(things.length >= least, `${site} at ${w}`);
    for (const { id, name, x, y, w: wide, h: tall } of things) {
      assert.ok(name && wide >= 22 && tall >= 22 && x >= 0 && y >= 0 && x + wide <= w + 4 && y + tall <= 78, `${site}: ${id} at ${w}`);
      assert.notDeepEqual(drawSite(site, w, 78, { ...look, touched: { [id]: { count: 1, n: 0 } } }, 9).pixels, before, `${site}: ${id} does nothing`);
    }
  }
});

test("The line room: the map marks only the places left out of the directory, and has room for all of them", () => {
  const left = Object.values(PAGES).filter(({ unlisted }) => unlisted).map(({ id }) => id).sort();
  for (const [w, h] of [[142, 117], [178, 117], [416, 132], [800, 132]]) {
    assert.deepEqual(Object.keys(foundOn(w, h)).sort(), left);
    const all = [...Object.values(foundOn(w, h)), ...Object.values(spotsOn(w, h))];
    for (const a of all) for (const b of all) if (a !== b) assert.ok(Math.abs(a.x - b.x) > 36 || Math.abs(a.y - b.y) > 22, `${w}: two places in one`);
  }
});

test("The line room: every site's picture fills its place in any light, and each place on the map is on the map", () => {
  for (const [w, h] of [[142, 78], [178, 78], [416, 88], [800, 88]]) for (const part of ["morning", "day", "evening", "night"]) for (const id of ["directory", "alder", "tern", "wren"]) for (const open of [true, false]) {
    const { pixels } = drawSite(id, w, h, { part, open }, 40);
    assert.ok(!pixels.includes(0), `${id} at ${w}×${h}, ${part}`);
  }
  for (const [w, h] of [[142, 117], [416, 132]]) for (const [id, { x, y }] of Object.entries(spotsOn(w, h))) assert.ok(SITES[id] && x > 20 && x < w - 20 && y > 22 && y + 32 <= h, `${id} at ${w}`);
});
