import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { layoutFor } from "../src/lib/machine.js";
import { Light, MOST_TONES, toneGray } from "../src/lib/night-drive-light.js";
import { INKS, drawPot, growPlant } from "../src/lib/sill-plants.js";
import { PACKETS, TOOLS, drawSillRoom, planSill } from "../src/lib/sill-room.js";
import { drawPacket, drawPressed, drawTool } from "../src/lib/sill-things.js";
import { createWindow, isDusk, visitorAt } from "../src/lib/sill-window.js";
import { POTS, facesOf, firstSill, move, parseSill } from "../src/lib/windowsill.js";
import { weatherOn } from "../src/lib/windowsill-draw.js";
import { PLANTS } from "../src/lib/windowsill-plants.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SIZES = [[1280, 800], [1024, 700], [1440, 900], [1920, 1080], [1600, 1035], [1024, 768], [768, 1024], [820, 1180], [600, 960], [391, 806], [375, 667], [320, 568], [430, 932], [844, 390], [667, 375], [932, 430], [740, 360]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const dayOf = (kind, hour) => { for (let d = 1; d < 90; d += 1) { const date = new Date(2026, 5, d, hour); if (weatherOn(date) === kind) return date; } throw new Error(kind); };
const looks = (date, more = {}) => ({ views: PLANTS.slice(0, POTS).map(({ id }) => ({ kind: id, along: 1, lean: 0, dry: false, full: true })), faces: [0, 1, 2, 3, 4], date, part: "day", lampOn: false, opened: false, still: true, given: [], ...more });
const sheet = (plan) => new Uint32Array(plan.scene.w * plan.scene.h);

test("Windowsill is a room of its own, and the old page is gone", () => {
  assert.equal(layoutFor("windowsill"), "room");
  for (const gone of ["PotTools", "SillView", "Sprig"]) assert.equal(existsSync(new URL(`../src/components/sparetime/windowsill/${gone}.jsx`, import.meta.url)), false);
  assert.doesNotMatch(read("src/components/sparetime/programs/WindowsillProgram.jsx"), /ProgramWindow/);
});

test("everything has its own place at every size, big enough to press, with no scrolling", () => {
  for (const [W, H] of SIZES) {
    const plan = planSill(W, H), page = { x: 0, y: 0, w: plan.w, h: plan.h }, name = `${W}x${H}`, big = (box, tall = 44) => assert.ok(box.w * plan.scale >= 44 && box.h * plan.scale >= tall, `${name} ${JSON.stringify(box)}`);
    assert.ok(plan.h * plan.scale - H <= 4, `${name} scrolls`);
    const sets = [[plan.says, ...plan.tools], [plan.read, plan.keys, ...plan.packs], [plan.says, ...Object.values(plan.ask)], [plan.book.leaf, plan.book.keys]];
    for (const set of sets) for (const [i, box] of set.entries()) { assert.ok(within(box, page), `${name} ${JSON.stringify(box)}`); for (const other of set.slice(i + 1)) assert.ok(apart(box, other), `${name} ${JSON.stringify([box, other])}`); }
    assert.equal(plan.tools.length, TOOLS.length); assert.equal(plan.packs.length, PACKETS); assert.equal(PACKETS, PLANTS.length);
    for (const box of [...plan.pots, ...plan.tools, ...plan.packs, plan.keys, plan.ask.yes, plan.ask.no, plan.book.keys]) big(box);
    for (const box of plan.pots) assert.ok(within(box, plan.scene) && within(box.plate, box));
    assert.ok(apart(plan.book.sprig, plan.book.words) && within(plan.book.sprig, plan.book.leaf) && within(plan.book.words, plan.book.leaf), name);
    for (const at of ["tools", "seeds", "ask", "book"]) { const room = drawSillRoom(plan, "night", at), target = new Uint32Array(plan.w * plan.h); room.frame(target); assert.ok(target.every(Boolean), `${name} ${at}`); }
  }
});

test("the window shows the hour and the weather, in Sparetime's grays, and holds still when asked", () => {
  const plan = planSill(1280, 800), grays = new Set(Array.from({ length: MOST_TONES }, (_, i) => toneGray(i))), seen = [];
  for (const [kind, hour] of [["clear", 13], ["rain", 13], ["cloud", 8], ["clear", 23]]) {
    const glass = createWindow(plan), date = dayOf(kind, hour), [a, b] = [sheet(plan), sheet(plan)];
    assert.equal(glass.paint(a, 1, looks(date)), false); glass.paint(b, 9, looks(date)); assert.deepEqual(a, b);
    for (const value of new Set(a)) assert.ok(grays.has(value & 255), `${value & 255}`);
    seen.push(a.join());
  }
  assert.equal(new Set(seen).size, 4);
  const [day, night] = [13, 23].map((hour) => { const target = sheet(plan); createWindow(plan).paint(target, 1, looks(dayOf("clear", hour))); return target.reduce((sum, value) => sum + (value & 255), 0) / target.length; });
  assert.ok(day > night + 60);
});

test("what's done is seen being done, the window opens, and the lamp comes on", () => {
  const plan = planSill(1280, 800), date = dayOf("cloud", 23), before = sheet(plan), after = sheet(plan), glass = createWindow(plan), view = looks(date, { still: false });
  glass.paint(before, 1, view); glass.show(1, "water", 1); assert.equal(glass.paint(after, 1.6, view), true); assert.notDeepEqual(before, after);
  const lit = sheet(plan), open = sheet(plan); createWindow(plan).paint(lit, 1, looks(date, { lampOn: true })); createWindow(plan).paint(open, 1, looks(date, { opened: true })); createWindow(plan).paint(before, 1, looks(date));
  assert.ok(lit.reduce((sum, value) => sum + (value & 255), 0) > before.reduce((sum, value) => sum + (value & 255), 0)); assert.notDeepEqual(open, before);
  assert.equal(isDusk(date), true); assert.equal(isDusk(dayOf("clear", 13)), false);
  assert.deepEqual([visitorAt(dayOf("clear", 13), false), visitorAt(dayOf("rain", 13), false), visitorAt(date, true), visitorAt(date, false)], ["robin", "snail", "moth", null]);
});

test("every plant is drawn at every age, in every pot, and only the moonflower waits for dark", () => {
  const piece = () => { const p = new Light(120, 220); p.level.fill(-1); return p; }, drawn = (p) => p.level.filter((v) => v >= 0).length;
  for (const { id } of PLANTS) {
    const [day, night] = [false, true].map((dark) => { const p = piece(); growPlant(p, id, 60, 210, 2, { along: 1, night: dark, ink: INKS.day }); return p.level.join(); });
    assert.equal(day !== night, id === "moonflower", id);
    let last = -1; for (const along of [0.12, 0.5, 1]) { const p = piece(); growPlant(p, id, 60, 210, 2, { along }); assert.ok(drawn(p) > last, `${id} ${along}`); last = drawn(p); }
    for (const draw of [(p) => drawPacket(p, 120, 80, id), (p) => drawPressed(p, 120, 220, id, false), (p) => drawPressed(p, 120, 220, id, true)]) { const p = piece(); draw(p); assert.ok(drawn(p) > 40, id); }
  }
  assert.equal(new Set([0, 1, 2, 3, 4].map((face) => { const p = piece(); drawPot(p, face, 60, 100, 2); return p.level.join(); })).size, 5);
  assert.equal(new Set(TOOLS.map((id) => { const p = piece(); drawTool(p, 120, 100, id); assert.ok(p.level.every((v) => !Number.isNaN(v))); return p.level.join(); })).size, TOOLS.length);
});

test("two pots change places, each with what's in it, and it's remembered", () => {
  const first = firstSill(); assert.deepEqual(facesOf(first), [0, 1, 2, 3, 4]);
  const moved = move(first, 1, 4); assert.equal(moved.pots[4].kind, "geranium"); assert.equal(moved.pots[1], null); assert.deepEqual(moved.faces, [0, 4, 2, 3, 1]);
  assert.deepEqual(facesOf(parseSill(JSON.stringify(moved))), [0, 4, 2, 3, 1]); assert.equal(parseSill(JSON.stringify(moved)).pots[4].kind, "geranium");
  assert.deepEqual(move(moved, 4, 1).pots, first.pots);
  for (const bad of [[0, 0, 1, 2, 3], [0, 1], "x", [0, 1, 2, 3, 9]]) assert.deepEqual(facesOf(parseSill(JSON.stringify({ ...first, faces: bad }))), [0, 1, 2, 3, 4]);
});

test("everything that can be carried can also be pressed, and pots move by keyboard", () => {
  const sill = read("src/components/sparetime/windowsill/Sill.jsx");
  for (const how of [/onPointerDown=\{[^}]*carry\(event, id, "tool"\)/, /onPointerDown=\{[^}]*carry\(event, id, "packet"\)/, /use\(id, chosen\)/, /pressPacket\(id\)/, /ArrowLeft/, /shiftKey/]) assert.match(sill, how);
});
