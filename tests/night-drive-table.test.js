import test from "node:test";
import assert from "node:assert/strict";
import { MOST_ROADS, TEMPLATES, addAfter, canDrive, copyOf, putThing, reshape, roadOf } from "../src/lib/night-drive-maker.js";
import { carryOn, elsewhere, keepNight, leftText, nightsText, parseLeft, parseNights, sameNight } from "../src/lib/night-drive-nights.js";
import { findRoad } from "../src/lib/night-drive-roads.js";
import { drivesText, parseDrives } from "../src/lib/night-drive-saved.js";
import { ownOf, parseOwn, parseRoads, roads, roadsText, stepOf, wayId } from "../src/lib/night-drive-table.js";
import { createTrip } from "../src/lib/night-drive-trip.js";

const sea = () => TEMPLATES.find(({ id }) => id === "sea").plan();
const on = (table, saved = []) => roads.all(table, saved).find(({ id }) => id === table.on);
const put = (table, plan, saved, going) => roads.change(table, on(table, saved), { name: on(table, saved).name, plan }, going);

test("a new road waits on the table until it's saved, and saving keeps what was there before", () => {
  let table = roads.start(roads.empty(), [], sea());
  let saved = roads.save([], on(table), 1000);
  assert.equal(on(table, saved).saved, true);
  assert.deepEqual(parseRoads(roadsText(saved)), saved);
  table = put(table, reshape(on(table, saved).plan, 1, { side: "moor" }), saved);
  assert.equal(on(table, saved).saved, false);
  assert.equal(saved[0].plan.pieces[0].side, "houses", "the saved one hasn't changed");
  saved = roads.save(saved, on(table, saved), 2000);
  assert.equal(roads.earlierOf(saved[0]).length, 1);
  assert.equal(roads.earlierOf(parseRoads(roadsText(saved))[0])[0].plan.pieces[0].side, "houses");
});

test("undo goes back over every step, sliding is one of them, and it's all there after it's closed", () => {
  let table = roads.start(roads.empty(), [], sea());
  const first = on(table).plan;
  for (const long of [200, 220, 260]) table = put(table, reshape(on(table).plan, 1, { long }), [], long > 200);
  assert.equal(on(table).past.length, 1);
  table = put(table, putThing(on(table).plan, 1, "phone"));
  table = roads.undo(table, on(table));
  const back = roads.parse(roads.text(table, []));
  assert.deepEqual(back, table);
  assert.equal(on(roads.redo(back, on(back))).plan.pieces[0].things[0].kind, "phone");
  assert.deepEqual(on(roads.undo(back, on(back))).plan, first);
});

test("an unfinished road is kept as it is, but it's never one Just Drive can go to", () => {
  const table = roads.start(roads.empty(), [], TEMPLATES[0].plan());
  const back = roads.parse(roads.text(table, []));
  assert.deepEqual(on(back).plan, on(table).plan);
  assert.equal(canDrive(on(back).plan), false);
  assert.equal(parseOwn(on(back)), null);
  assert.equal(parseDrives(drivesText({ ...parseDrives(null), own: ownOf(on(back)) })).own, null);
});

test("there's room for twelve, and letting one go leaves the one beside it", () => {
  let table = roads.empty();
  for (let i = 0; i < MOST_ROADS + 3; i += 1) table = roads.start(table, [], sea());
  assert.equal(roads.all(table, []).length, MOST_ROADS);
  assert.ok(roads.isFull(table, []));
  assert.equal(new Set(roads.all(table, []).map(({ name }) => name)).size, MOST_ROADS);
  assert.equal(roads.clear(table, [], 5).on, 6);
  assert.equal(roads.start(roads.empty(), [], sea(), "My hill road").works[0].name, "My hill road");
});

test("twelve big roads with everything on them still fit in a browser", () => {
  const big = { ...copyOf("mast") };
  let [table, saved] = [roads.empty(), []];
  for (let i = 0; i < MOST_ROADS; i += 1) {
    table = roads.start(table, saved, big);
    for (let k = 0; k < 30; k += 1) table = put(table, reshape(on(table, saved).plan, 3, { long: 200 + k }), saved);
    for (let k = 0; k < 5; k += 1) saved = roads.save(saved, { ...on(table, saved), plan: reshape(big, 2, { long: 300 + k }) }, 1000 + k);
  }
  const size = roads.text(table, saved).length + roadsText(saved).length;
  assert.ok(size < 700000, `${size}`);
});

test("undoing says what it was and where", () => {
  const plan = sea();
  const name = "A";
  const step = (after) => stepOf({ name, plan }, { name, plan: after });
  assert.deepEqual(step(reshape(plan, 2, { side: "moor" })), { id: 2, tab: "beside", text: "what’s beside it" });
  assert.deepEqual(step(reshape(plan, 2, { long: 300 })), { id: 2, tab: "shape", text: "the shape" });
  assert.equal(step(putThing(plan, 3, "fox")).tab, "things");
  assert.equal(step(addAfter(plan, 2, "up")[0]).text, "a piece");
  assert.equal(stepOf({ name, plan }, { name: "B", plan }).text, "the name");
});

test("a night and a drive you left keep the road as it was, even once it's changed or gone", () => {
  const own = ownOf({ id: 4, name: "Otter road", plan: sea() });
  const drives = { ...parseDrives(null), own };
  assert.deepEqual(parseDrives(drivesText(drives)).own, own);
  const [night] = parseNights(nightsText(keepNight([], drives)));
  assert.deepEqual(night.own, own);
  assert.ok(sameNight([night], drives));
  assert.equal(sameNight([night], { ...drives, own: { ...own, plan: reshape(own.plan, 1, { long: 300 }) } }), null);
  assert.equal(sameNight([night], { ...drives, own: null }), null);
  const trip = createTrip({ mode: "free", road: wayId({ ...drives, back: true }), car: "wren", at: 300, time: "night", weather: "rain", rules: drives.rules });
  const left = parseLeft(leftText(trip, drives));
  assert.deepEqual([left.own, left.back, left.at], [own, true, 300]);
  assert.equal(carryOn(left).drive.road, `${roadOf(own).id}-back`);
  assert.equal(findRoad(carryOn(left).drive.road).name, "Otter road");
  const damaged = JSON.parse(leftText(trip, drives));
  assert.equal(parseLeft(JSON.stringify({ ...damaged, own: { id: 4, plan: { pieces: [] } } })), null);
  assert.equal(elsewhere(drives).own, null);
});
