import test from "node:test";
import assert from "node:assert/strict";
import { ROADS } from "../src/lib/night-drive-roads.js";
import { MOST_ATTEMPTS, addAttempt, attemptsText, dayText, parseAttempts } from "../src/lib/night-drive-attempts.js";
import { addRound, addTime, bestOf, bestParts, drivesText, keepDrive, keptDrive, parseDrives, partTimes, timesOn } from "../src/lib/night-drive-saved.js";
import { paceRound } from "../src/lib/night-drive-pace.js";
import { worldOf } from "../src/lib/night-drive-sky.js";
import { createTrip, interrupt, stepTrip } from "../src/lib/night-drive-trip.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const GO = { steer: 0, gas: 1, brake: 0, hand: false };
const SPLITS = [30_000, 60_000, 90_000];

test("every road has three named parts, long enough to matter, and they add up to the whole", () => {
  for (const { id, parts, checks, length } of ROADS) {
    assert.equal(new Set(parts.names).size, 3, id);
    const [first, second] = parts.at.map((i) => checks[i]);
    for (const long of [first, second - first, length - second]) assert.ok(long > length * 0.18 && long < length * 0.53, `${id} ${long}`);
    const round = paceRound(id, "wren", worldOf("clear"), 0.5);
    const times = partTimes(id, round);
    assert.ok(times.every((time) => time > 5000), `${id} ${times}`);
    assert.equal(times.reduce((sum, time) => sum + time, 0), round.time);
  }
});

test("a part says how long it took, next to your best there, wherever one ends", () => {
  for (const { id, parts, checks } of ROADS) {
    const trip = createTrip({ mode: "clock", road: id, car: "wren", weather: "clear", parts: [1000, 1000, 1000] });
    const ends = [];
    trip.drive.moved = true;
    for (const [i, metres] of checks.entries()) {
      Object.assign(trip.drive, { at: metres - 0.01, ahead: 10, across: -1.7, time: 20 * (i + 1) });
      let passed = null;
      for (let n = 0; n < 5 && !passed; n += 1) ({ passed } = stepTrip(trip, GO));
      assert.equal(passed.metres, metres);
      if (passed.part) ends.push([passed.part, i]);
    }
    assert.deepEqual(ends.map(([, i]) => i), parts.at, id);
    assert.deepEqual(ends.map(([{ name }]) => name), parts.names.slice(0, 2));
    assert.equal(ends.reduce((sum, [{ time }]) => sum + time, 0), trip.splits[parts.at[1]], id);
    for (const [part] of ends) assert.equal(part.gap, part.time - 1000);
  }
});

test("pausing once you've set off means it can't count, and nowhere but against the clock", () => {
  const trip = createTrip({ mode: "clock", road: "town", car: "wren", weather: "clear" });
  interrupt(trip);
  assert.equal(trip.paused, false, "the clock hasn't started");
  for (let i = 0; i < 30; i += 1) stepTrip(trip, GO);
  interrupt(trip);
  assert.equal(trip.paused, true);
  const done = createTrip({ mode: "clock", road: "town", car: "wren" });
  Object.assign(done, { time: 60_000 }).drive.moved = true;
  interrupt(done);
  assert.equal(done.paused, false, "it was already over");
  for (const mode of ["free", "friends"]) {
    const other = createTrip({ mode, road: "town", car: "wren" });
    other.drive.moved = true;
    interrupt(other);
    assert.equal(other.paused, false, mode);
  }
  const left = { trip: createTrip({ mode: "clock", road: "town", car: "wren" }) };
  left.trip.drive.moved = true;
  keepDrive(left);
  assert.ok(keptDrive() === left && left.trip.paused, "closing the window is a pause too");
  keepDrive(null);
});

test("best parts come from any drive, and from a best kept before there were parts", () => {
  const old = parseDrives('{"version":3,"best":{"hill/wren/rain":{"time":120000,"splits":[30000,60000,90000]},"hill/cab/rain":{"time":119000}}}');
  assert.deepEqual(bestParts(old, "hill", "wren", "rain"), [30_000, 30_000, 60_000]);
  assert.deepEqual([bestParts(old, "hill", "cab", "rain"), bestParts(old, "town", "wren", "rain")], [null, null]);
  // Slower round, but quicker through the first part.
  const next = addRound(old, "hill", "wren", "rain", 125_000, [28_000, 62_000, 95_000]);
  assert.deepEqual(bestOf(next, "hill", "wren", "rain"), bestOf(old, "hill", "wren", "rain"));
  assert.deepEqual(bestParts(next, "hill", "wren", "rain"), [28_000, 30_000, 60_000]);
  assert.equal(addRound(next, "hill", "wren", "rain", 130_000, [31_000, 65_000, 95_000]), next, "nothing better, nothing changes");
  const quick = addRound(next, "hill", "wren", "rain", 110_000, [29_000, 56_000, 85_000]);
  assert.deepEqual([bestOf(quick, "hill", "wren", "rain").time, bestParts(quick, "hill", "wren", "rain")], [110_000, [28_000, 27_000, 54_000]]);
  assert.deepEqual(parseDrives(drivesText(quick)), quick);
  assert.deepEqual(timesOn(quick, "hill").map(({ car, time }) => [car, time]), [["wren", 110_000], ["cab", 119_000]]);
  assert.equal(addRound(old, "hill", "wren", "rain", 900, [1, 2, 3]), old);
  const damaged = parseDrives('{"version":3,"best":{},"parts":{"hill/wren/rain":[1,2],"moon/wren/rain":[1,2,3],"town/wren/rain":[1,-2,3],"town/cab/fog":[5,6,7]}}');
  assert.deepEqual(damaged.parts, { "town/cab/fog": [5, 6, 7] });
});

test("times round are remembered newest first, a hundred at most, and losing one never loses a best", () => {
  let attempts = [];
  let drives = parseDrives(null);
  for (let i = 0; i < 130; i += 1) {
    const time = 100_000 + i;
    attempts = addAttempt(attempts, { road: "hill", car: "wren", weather: "snow", time, splits: SPLITS, at: 1_000_000 + i, best: i === 0 });
    drives = addTime(drives, "hill", "wren", "snow", time, SPLITS);
  }
  assert.deepEqual([attempts.length, attempts[0].time, attempts.some(({ best }) => best)], [MOST_ATTEMPTS, 100_129, false]);
  assert.equal(bestOf(drives, "hill", "wren", "snow").time, 100_000);
  assert.deepEqual(parseAttempts(attemptsText(attempts)), attempts);
  const [paused] = addAttempt([], { road: "town", car: "cab", weather: "fog", time: 60_000, splits: [1, 2], at: 5, paused: true, best: true });
  assert.deepEqual([paused.paused, paused.best, paused.parts], [true, false, null], "a paused one is never a best");
  assert.deepEqual(addAttempt([], { road: "town", car: "cab", weather: "fog", time: 9, splits: [], at: 5 }), []);
  for (const bad of [null, "{", "7", "null", '{"version":2,"attempts":[]}', '{"version":1,"attempts":7}', '{"version":1,"attempts":[null,7,{"round":"moon/wren/rain","time":60000,"at":5},{"round":"town/wren/rain","time":4,"at":5},{"round":"town/wren/rain","time":60000,"at":"x"}]}']) assert.deepEqual(parseAttempts(bad), [], `${bad}`);
  assert.ok(SAVED_DATA["night-drive"].keys.includes("sparetime.night-drive.attempts"), "deleting the app's saved work deletes these");
});

test("the day a time was set is said in words", () => {
  const now = new Date(2026, 11, 27, 0, 30).getTime();
  assert.deepEqual([new Date(2026, 11, 27, 0, 5), new Date(2026, 11, 26, 23, 50), new Date(2026, 11, 20), new Date(2025, 5, 2)].map((day) => dayText(day.getTime(), now)), ["Today", "Yesterday", "December 20", "June 2, 2025"]);
});
