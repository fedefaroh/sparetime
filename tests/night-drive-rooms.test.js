// Night Drive's own rooms: getting ready, the logbook and the Road Maker. What their plans and pictures must hold to at every size.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CAR_LIST } from "../src/lib/night-drive.js";
import { createBoard } from "../src/lib/night-drive-board.js";
import { createDesk } from "../src/lib/night-drive-desk.js";
import { ROADS } from "../src/lib/night-drive-roads.js";
import { BAND, planMaker, planReady, planTimes } from "../src/lib/night-drive-room.js";
import { createSill } from "../src/lib/night-drive-sill.js";
import { TIMES, TRAFFIC, WEATHERS } from "../src/lib/night-drive-sky.js";
import { TABLE } from "../src/lib/night-drive-table.js";
import { spell } from "../src/lib/home-lettering.js";
import { HEAD, PLINTH } from "../src/lib/joinery.js";

const read = (path) => readFileSync(new URL(`../src/components/sparetime/${path}`, import.meta.url), "utf8");
const SIZES = [[320, 568], [320, 640], [360, 640], [360, 720], [390, 664], [390, 700], [390, 844], [430, 932], [638, 866], [727, 1498], [768, 1024], [844, 390], [932, 430], [1024, 768], [1280, 700], [1280, 800], [1440, 789], [1599, 900], [1600, 1035], [1920, 970], [1920, 1080], [2560, 1300]];
const FREE = ["car", "road", "sky", "traffic", "nights"];
const JOB = ["job", "car", "times"];
const TOOLS = TABLE.map(([id]) => id);
const TONIGHT = { car: "wren", road: "hill", time: "night", weather: "rain", traffic: "busy" };
const inside = (a, w, h) => a.x >= 0 && a.y >= 0 && a.x + a.w <= w && a.y + a.h <= h;
const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const holds = (plan, places, size) => {
  const all = Object.entries(places).filter(([, box]) => box);
  for (const [id, box] of all) assert.ok(inside(box, plan.w, plan.h - PLINTH), `${size}: ${id} is in the room`);
  all.forEach(([a, one], i) => all.slice(i + 1).forEach(([b, two]) => assert.ok(!over(one, two), `${size}: ${a} and ${b}`)));
};
const beam = (plan, size) => {
  assert.ok(plan.w * plan.scale >= Number(size.split("x")[0]) && plan.h * plan.scale >= Number(size.split("x")[1]), `${size}: covered`);
  assert.ok(plan.back.x + plan.back.w < plan.name.x && plan.name.x + plan.name.w <= (plan.display?.x ?? plan.w), `${size}: the name fits the beam`);
  assert.ok(plan.back.w * plan.scale >= 44 && plan.back.h * plan.scale >= 44, `${size}: the way back`);
};
const keyed = (key, plan, words) => assert.ok(key.w * plan.scale >= 44 && key.h * plan.scale >= 44, words);

test("getting ready: the window, the sill, the drawer and Drive each have their own place", () => {
  for (const [w, h] of SIZES) for (const [id, things] of [["ready", FREE], ["job", JOB], ["job", JOB.slice(0, 2)], ["friends", ["drivers", "road", "sky"]]]) {
    const size = `${w}x${h}`;
    const plan = planReady(w, h, id, things);
    beam(plan, size);
    holds(plan, { view: plan.view, pane: plan.pane, go: plan.go, ...Object.fromEntries(plan.things.map((thing) => [thing.id, thing])) }, size);
    for (const thing of plan.things) keyed(thing, plan, `${size}: ${thing.id}`);
    keyed(plan.go, plan, `${size}: Drive`);
    assert.ok((plan.go.y + plan.go.h) * plan.scale <= Math.max(h, 600), `${size}: Drive is in sight`);
    assert.ok(plan.pane.h * plan.scale >= 104 && plan.view.h * plan.scale >= 120, `${size}: room for the drawer (${plan.pane.h}) and the view (${plan.view.h})`);
  }
});

test("Your times: a book of two pages with room for them, or one page at a time", () => {
  for (const [w, h] of SIZES) for (const turned of [false, true]) {
    const size = `${w}x${h}`;
    const plan = planTimes(w, h, turned);
    beam(plan, size);
    holds(plan, { book: plan.book, go: plan.go, all: plan.all }, size);
    assert.equal(plan.words.length, plan.as === "one" ? 1 : 2, size);
    assert.equal(Boolean(plan.all), plan.as === "one" && turned, `${size}: the way back to the jobs`);
    assert.ok(plan.go || !turned, `${size}: a page you've turned to can be driven again`);
    plan.words.forEach((words, i) => assert.ok(within(words, plan.pages[i]) && within(plan.pages[i], plan.book), `${size}: written on the page`));
  }
});

test("the Road Maker: the board, the tools, the drawer and the keys each have their own place", () => {
  for (const [w, h] of SIZES) {
    const size = `${w}x${h}`;
    const plan = planMaker(w, h, TOOLS);
    beam(plan, size);
    holds(plan, { board: plan.board, pane: plan.pane, ...plan.keys, ...Object.fromEntries(plan.tools.map((tool) => [tool.id, tool])) }, size);
    for (const box of [plan.rail, plan.rail.key, plan.map, plan.ruler]) if (box) assert.ok(within(box, plan.board), `${size}: on the board`);
    assert.ok(!over(plan.map, plan.rail) && (!plan.ruler || !over(plan.map, plan.ruler)), `${size}: nothing covers the map`);
    assert.ok(plan.photo.w < plan.map.w * 0.62 && plan.photo.h < plan.map.h, `${size}: the photograph leaves the map to see`);
    for (const key of [...Object.values(plan.keys), ...plan.tools, plan.rail.key]) keyed({ ...key, w: Math.max(key.w, 0) }, { ...plan }, `${size}: ${JSON.stringify(key)}`);
    assert.ok(plan.pane.h * plan.scale >= 104, `${size}: the drawer (${plan.pane.h})`);
  }
});

test("the pictures are only gray, keep still by themselves, and stay the same however often they're drawn", () => {
  for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1280, 800]]) {
    const rooms = [
      () => createSill(planReady(w, h, "ready", FREE), TONIGHT), () => createSill(planReady(w, h, "job", JOB), TONIGHT), () => createSill(planReady(w, h, "friends", ["drivers", "road", "sky"]), { ...TONIGHT, traffic: undefined }),
      () => createDesk(planTimes(w, h, false)), () => createDesk(planTimes(w, h, true)), () => createBoard(planMaker(w, h, TOOLS)),
    ];
    for (const make of rooms) {
      const [one, two] = [make(), make()];
      const [a, b] = [new Uint32Array(one.width * one.height), new Uint32Array(two.width * two.height)];
      one.frame(a);
      two.frame(b);
      assert.equal(one.steady, true, "so nothing runs that needn't");
      assert.ok(a.every((v) => v >>> 24 === 255 && (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255)));
      assert.ok(new Set(a).size > 60, "wood, not flat gray");
      assert.deepEqual(a, b);
      assert.ok(one.back.y + one.back.h < HEAD);
    }
  }
});

test("the things on the sill show how tonight is set", () => {
  const plan = planReady(1280, 800, "ready", FREE);
  const paint = (set) => {
    const room = createSill(plan, { ...TONIGHT, ...set });
    const target = new Uint32Array(room.width * room.height);
    room.frame(target);
    return Buffer.from(target.buffer).toString("base64");
  };
  for (const [part, ids] of [["car", CAR_LIST.map(({ id }) => id)], ["road", ROADS.map(({ id }) => id)], ["time", TIMES.map(({ id }) => id)], ["weather", WEATHERS.map(({ id }) => id)], ["traffic", TRAFFIC.map(([id]) => id)]]) {
    assert.equal(new Set(ids.map((id) => paint({ [part]: id }))).size, ids.length, part);
  }
  assert.ok(BAND * plan.scale >= 40, "and their names have an edge to be cut in");
});

test("each room's name can be cut in home's letters", () => {
  for (const name of ["Just Drive", "Night Shift", "Taking turns", "Your times", "Road Maker"]) for (const gap of [1, 2]) {
    const { pixels, wide } = spell(name, gap);
    assert.ok(pixels.length > 400 && pixels.every(([x, y]) => x >= 0 && x < wide && y >= 0 && y < 23), `${name}, ${gap}`);
  }
});

test("a room inside a program takes the whole computer while it's there, and its way back is a step and not the way out", () => {
  const room = read("room/Room.jsx");
  assert.match(room, /useWholeScreen\(\)/);
  assert.match(room, /if \(!step && !acceptWindowAction/, "folding a drawer never waits, and leaving can't happen twice");
  assert.match(read("room/WholeScreen.jsx"), /return \(\) => take\?\.\(false\)/, "and it always gives it back");
  assert.match(read("Desktop.jsx"), /whole && activeId \? "room" : layoutFor\(activeId\)/);
  const program = read("programs/NightDriveProgram.jsx");
  const inWindow = program.slice(program.indexOf('<ProgramWindow title="Night Drive"'));
  for (const name of ["Times", "NightShift", "JustDrive", "RoadMaker"]) assert.ok(!inWindow.includes(`<${name}`) && program.includes(`<${name}`), name);
  for (const name of ["Front", "Garage", "Drive"]) assert.ok(inWindow.includes(`<${name}`), name);
});

test("nothing you could do before the rooms were built is missing from them", () => {
  const maker = read("nightdrive/RoadMaker.jsx");
  for (const kept of ["RoadPanel", "useEditKeys", "roads.undo", "roads.redo", "saveIt", "asSaved", "letGo", "undoGone", "Earlier", "joinUp", "levelOut", "Copy this one", "New road", "RailName", "setClose", "onBend", "problems.map"]) assert.ok(maker.includes(kept), kept);
  const panel = read("nightdrive/RoadPanel.jsx");
  for (const kept of ["Put it earlier", "Put it later", "Another like it", "Take it out", "The whole road like this", "Take it away", "How far back", "Street lamps", "What it’s called"]) assert.ok(panel.includes(kept), kept);
  const shift = read("nightdrive/NightShift.jsx");
  for (const kept of ["JobHill", "callText", "job.brief", "hasBest", "onTimes", "Not done", "Late"]) assert.ok(shift.includes(kept), kept);
  for (const gone of ["Spread", "Tabs"]) assert.equal(existsSync(new URL(`../src/components/sparetime/nightdrive/${gone}.jsx`, import.meta.url)), false, gone);
});
