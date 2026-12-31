// The App Store and Settings as rooms: what their pictures and plans must hold to at every size.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SETTINGS, SETTINGS_CLOSE, capitals } from "../src/lib/home-lettering.js";
import { BELL, HEAD, PLINTH } from "../src/lib/joinery.js";
import { PixelBuffer } from "../src/lib/pixel-buffer.js";
import { createStore, planStore } from "../src/lib/store-room.js";
import { createSettings, planSettings } from "../src/lib/settings-room.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SIZES = [[320, 568], [320, 640], [360, 720], [390, 664], [390, 844], [638, 866], [844, 390], [768, 1024], [1024, 768], [1280, 700], [1440, 789], [1920, 1080], [2560, 1300]];
const PARTS = ["morning", "day", "evening", "night"];
const SET = { name: "Ada", appearance: "light", sound: true };
const inside = (a, w, h) => a.x >= 0 && a.y >= 0 && a.x + a.w <= w && a.y + a.h <= h;
const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const apart = (named, size) => {
  const all = Object.entries(named).filter(([, box]) => box);
  all.forEach(([a, one], i) => all.slice(i + 1).forEach(([b, two]) => assert.ok(!over(one, two), `${size}: ${a} and ${b}`)));
};

test("rooms: everything has its own place at every size, and fingers can press it", () => {
  for (const [cssWidth, cssHeight] of SIZES) {
    const size = `${cssWidth}x${cssHeight}`;
    const shop = planStore(cssWidth, cssHeight);
    const { look, name, line, keys, tabs, shelf, search, display } = shop;
    const places = { look, name, line, keys, tabs, shelf, search, display };
    for (const [id, box] of Object.entries(places)) if (box) assert.ok(inside(box, shop.w, shop.h), `${size}: ${id} is in the shop`);
    apart(places, size);
    assert.ok(keys.h * shop.scale >= 44 && tabs.h * shop.scale >= 44, `${size}: keys`);
    assert.ok(Math.abs(look.w / look.h - 4 / 3) < 0.03, `${size}: the picture is whole`);
    assert.ok(shelf.h >= shop.row, `${size}: a whole shelf shows`);
    assert.ok(shelf.w / shop.columns >= shop.box.w, `${size}: the pictures fit side by side`);

    const part = (shelf.h / shop.row) % 1;
    assert.ok(shelf.h < shop.row * 2 || part <= 0.72 || shop.wide, `${size}: no name left half hidden (${part})`);
    const set = planSettings(cssWidth, cssHeight);
    assert.equal(set.places.length, 7);
    apart({ ...set.places, pane: set.pane }, size);
    for (const place of set.places) assert.ok(place.x >= 0 && place.x + place.w <= set.w + 1 && place.w * set.scale >= 44, `${size}: a thing on the shelf`);
    assert.ok(inside(set.pane, set.w, set.h - PLINTH) && set.pane.h >= 80, `${size}: the drawer has room (${set.pane.h})`);
    assert.ok(shop.h * shop.scale >= cssHeight && set.h * set.scale >= cssHeight, `${size}: the window is covered`);
  }
});

test("rooms: they move, keep still when asked, and are only gray, at every hour", () => {
  for (const [w, h] of [[390, 844], [1280, 800]]) for (const part of PARTS) {
    for (const room of [createStore(planStore(w, h), part), createSettings(planSettings(w, h), part, SET)]) {
      const [a, b] = [new Uint32Array(room.width * room.height), new Uint32Array(room.width * room.height)];
      room.frame(a, 30, {});
      room.frame(b, 47, {});
      assert.notDeepEqual(a, b, `${part}: it lives`);
      assert.ok(a.every((v) => v >>> 24 === 255 && (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255)), `${part}: gray`);
      room.frame(a, 30, { still: true });
      room.frame(b, 47, { still: true });
      assert.deepEqual(a, b, `${part}: still`);
      assert.ok(inside(room.back, room.width, HEAD) && room.back.h >= 22, "the way back is in the beam");
    }
  }
});

test("rooms: the bell rings after a download, and the shelf shows how things are set", () => {
  const plan = planStore(1280, 800);
  const shop = createStore(plan, "night");
  const [a, b] = [new Uint32Array(shop.width * shop.height), new Uint32Array(shop.width * shop.height)];
  shop.frame(a, 40, { bell: 0 });
  shop.frame(b, 40, { bell: BELL - 4 });
  assert.notDeepEqual(a, b);

  const where = planSettings(1280, 800);
  const paint = (set) => {
    const room = createSettings(where, "night", { ...SET, ...set });
    const target = new Uint32Array(room.width * room.height);
    room.frame(target, 0, { still: true });
    return target;
  };
  const usual = paint({});
  for (const other of [{ name: "Bo" }, { appearance: "dark" }, { appearance: "system" }, { sound: false }]) assert.notDeepEqual(paint(other), usual, JSON.stringify(other));
  assert.doesNotThrow(() => paint({ name: "Zoë 愛 42 the Magnificent" }));
  assert.deepEqual(paint({ name: "愛" }), paint({ name: "" }), "a name these letters can't spell leaves the plate as it came");
});

test("rooms: Settings is cut in home's letters, and small capitals has all twenty-six", () => {
  assert.ok(SETTINGS.wide > SETTINGS_CLOSE.wide && SETTINGS.base === 18);
  const p = new PixelBuffer(120, 9);
  p.rect(0, 0, 120, 9, 200);
  capitals(p, 60, 2, "ABCDEFGHIJKLMNOPQRSTUVWXYZ", 13);
  for (let i = 0; i < 26; i += 1) {
    const from = Math.round(60 - 103 / 2);
    assert.ok([0, 1, 2].some((x) => p.pixels[2 * 120 + from + i * 4 + x] === 13 || p.pixels[4 * 120 + from + i * 4 + x] === 13), String(i));
  }
});

test("rooms: Escape and the key in the beam close them, Radio and a timer can still be reached, and typing isn't covered", () => {
  const room = read("src/components/sparetime/room/Room.jsx");
  assert.match(room, /event\.key !== "Escape" \|\| event\.defaultPrevented/);
  assert.match(room, /acceptWindowAction\(lastClose\.current, at\)/);
  assert.match(room, /<RadioDock \/>/);
  assert.match(room, /<ClockDock /);
  assert.match(room, /document\.hidden/);
  assert.match(room, /h < was\.h && typing\(\)/);
  for (const name of ["SettingsProgram", "MoreProgramsProgram"]) assert.match(read(`src/components/sparetime/programs/${name}.jsx`), /<Room programId=/);
});

test("App Store: the question about deleting is new each time, so keeping the app has the focus", () => {
  const counter = read("src/components/sparetime/more/StoreCounter.jsx");
  assert.match(counter, /key="question"/);
  assert.match(counter, /key="keys"/);
  assert.match(counter, /autoFocus onClick=\{confirm\.onCancel\}/);
});

test("Settings: the chosen key of a few is a real radio button, and a switch a real checkbox", () => {
  assert.match(read("src/components/sparetime/settings/Choices.jsx"), /type="radio" name=\{name\} aria-label=\{option\.label\}/);
  assert.match(read("src/components/sparetime/settings/Choice.jsx"), /type="checkbox" role="switch"/);
});

test("rooms: nothing a room puts on its walls can lie over the way back", () => {
  const css = read("src/index.css");
  const height = Number(css.match(/^\.st-room-back \{ z-index: (\d+);/m)?.[1]);
  assert.ok(height > 2, "the way back is above everything on the walls");
  // Bringing something into view inside a room must never slide the room itself, and the way back with it, off the screen.
  assert.match(css, /:is\(\.st-home-room, \.st-wheel-stage, \.st-dark-stage, \.st-sport-stage\) \{ overflow: clip !important; \}/);
  // These two are as big as the whole room, so a press on a bare part of them has to go through.
  assert.match(css, /:is\(\.st-set, \.st-kitchen, \.st-vera\) \{ pointer-events: none; \}/);
  assert.match(css, /:is\(\.st-set, \.st-kitchen, \.st-vera\) > \* \{ pointer-events: auto; \}/);
});

test("rooms: a city's clock in the Exchange always brings its prices up", () => {
  const hall = read("src/components/sparetime/programs/ExchangeProgram.jsx");
  assert.match(hall, /const goTo = \(id\) => \{ if \(slip\) show\(\{ view: "chart" \}\); setFloor\(\{ board: "markets" \}\); setCalled\(\{ id \}\); \};/);
  assert.match(read("src/components/sparetime/exchange/Quotes.jsx"), /called=\{called === market\.id\}/);
});
