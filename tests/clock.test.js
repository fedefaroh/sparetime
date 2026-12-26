import assert from "node:assert/strict";
import test from "node:test";
import { CLOCK_KEY, EMPTY, GRACE_MS, alarmDue, clockSaveText, daysText, nextDue, nextRing, parseClock, quieten, settle, stopwatchNow, timerLeft } from "../src/lib/clock-core.js";
import { clockText, exactly, formatHms, roughly } from "../src/lib/clock-format.js";
import { PLACES, findPlace, searchPlaces, timeThere, wallTime } from "../src/lib/clock-places.js";
import { savedWork } from "../src/lib/saved-work.js";

const at = (...parts) => new Date(...parts).getTime();
const NOON = at(2026, 11, 26, 12, 0); // a Saturday
const alarm = (more) => ({ id: "a", time: "12:30", name: "", days: [], on: true, since: NOON, again: null, ringing: null, missed: null, ...more });
const timer = (more) => ({ id: "t", name: "Tea", durationMs: 60_000, status: "running", endAt: NOON + 60_000, remainingMs: 60_000, ringing: false, ...more });

test("places: every city has its own name and a zone this computer knows", () => {
  assert.equal(new Set(PLACES.map(({ key }) => key)).size, PLACES.length);
  assert.ok(PLACES.length > 300);
  for (const { key, zone } of PLACES) assert.ok(wallTime(zone, NOON), key);
});

test("places: found by name, country, accents or an older name", () => {
  const first = (text) => searchPlaces(text)[0]?.key;
  assert.deepEqual(["tok", "japan", "sao paulo", "NYC", "bombay", "st johns", "paris fr"].map(first), ["Tokyo, Japan", "Tokyo, Japan", "São Paulo, Brazil", "New York, New York", "Mumbai, India", "St. John’s, Canada", "Paris, France"]);
  assert.equal(searchPlaces("  ").length, 0);
  assert.ok(!searchPlaces("tokyo", ["Tokyo, Japan"]).length);
});

test("places: the time there follows its own clock changes, half hours and days", () => {
  const here = { year: 2026, month: 11, day: 26, hour: 12, minute: 0 }; // noon in Chicago
  const moment = Date.UTC(2026, 11, 26, 18, 0);
  const there = (key, when = moment, mine = here) => timeThere(findPlace(key), when, mine);
  assert.deepEqual([there("Tokyo, Japan").hour, there("Tokyo, Japan").day, there("Tokyo, Japan").apart], [3, "Tomorrow", "15 hours ahead"]);
  assert.equal(there("Delhi, India").apart, "11½ hours ahead");
  assert.equal(there("Kathmandu, Nepal").apart, "11¾ hours ahead");
  assert.equal(there("Denver, Colorado").apart, "1 hour behind");
  assert.equal(there("Houston, Texas").apart, "Same time as you");
  // London is 6 hours ahead of Chicago all winter, and 5 while only Chicago has changed its clocks.
  assert.equal(there("London, United Kingdom", Date.UTC(2027, 2, 20, 17, 0), { year: 2027, month: 2, day: 20, hour: 12, minute: 0 }).apart, "5 hours ahead");
});

test("alarms: once, on chosen days, and never at the moment they were set", () => {
  assert.equal(nextRing(alarm(), NOON), at(2026, 11, 26, 12, 30));
  assert.equal(nextRing(alarm({ time: "12:00" }), NOON), at(2026, 11, 27, 12, 0));
  assert.equal(nextRing(alarm({ days: [1, 2, 3, 4, 5] }), NOON), at(2026, 11, 28, 12, 30));
  assert.equal(nextRing(alarm({ days: [6], time: "09:00" }), NOON), at(2027, 0, 2, 9, 0));
  assert.equal(alarmDue(alarm({ on: false })), null);
  assert.equal(alarmDue(alarm({ on: false, again: NOON + 5 })), NOON + 5);
  assert.deepEqual([[], [0, 6], [1, 2, 3, 4, 5], [2], [1, 3, 5], [0, 1, 2, 3, 4, 5, 6]].map(daysText), ["Once", "Weekends", "Weekdays", "Tuesdays", "Mon, Wed and Fri", "Every day"]);
});

test("ringing: what comes due rings once, and what is long past is only told", () => {
  const clock = { ...EMPTY, alarms: [alarm(), alarm({ id: "b", days: [6] })], timers: [timer()] };
  assert.equal(nextDue(clock), NOON + 60_000);
  assert.equal(settle(clock, NOON).clock, clock);
  const due = at(2026, 11, 26, 12, 30);
  const rung = settle(clock, due + 500);
  assert.equal(rung.rang, true);
  assert.deepEqual(rung.clock.alarms.map(({ on, ringing }) => [on, ringing]), [[false, due], [true, due]]);
  assert.deepEqual([rung.clock.timers[0].status, rung.clock.timers[0].ringing], ["done", false], "the timer ended half an hour before");
  assert.equal(settle(rung.clock, due + 1000).rang, false);
  const late = settle(clock, due + GRACE_MS + 1);
  assert.equal(late.rang, false);
  assert.deepEqual(late.clock.alarms.map(({ on, ringing, missed }) => [on, ringing, missed]), [[false, null, due], [true, null, null]]);
  assert.equal(quieten(rung.clock, due + 3_600_000).alarms[0].ringing, null);
  assert.equal(quieten(rung.clock, due + 60_000), rung.clock);
});

test("timers and the stopwatch are read from moments, not counted", () => {
  assert.equal(timerLeft(timer(), NOON + 20_000), 40_000);
  assert.equal(timerLeft(timer(), NOON + 99_999), 0);
  assert.equal(timerLeft(timer({ status: "paused", remainingMs: 5 }), NOON), 5);
  assert.equal(stopwatchNow({ status: "running", startedAt: NOON, accumulatedMs: 100 }, NOON + 50), 150);
});

test("saving: everything comes back, and nonsense is left out", () => {
  const clock = { ...EMPTY, places: ["Tokyo, Japan"], alarms: [alarm({ name: "Bread" })], timers: [timer()], stopwatch: { status: "running", startedAt: NOON, accumulatedMs: 3, laps: [1, 2] }, hour24: true, sound: false };
  assert.deepEqual(parseClock(clockSaveText(clock)), clock);
  for (const raw of [null, "", "{", "[]", "3", "null", '{"places":3,"alarms":[null,{"id":"x","time":"25:00"}],"timers":[{"id":"x"}],"stopwatch":{"status":"running"}}', '{"places":["Nowhere"]}']) assert.deepEqual(parseClock(raw), EMPTY, String(raw));
});

test("words: digits, lengths and what Settings says", () => {
  assert.deepEqual([clockText(0, 5), clockText(12, 0), clockText(21, 5), clockText(9, 5, true)], ["12:05 AM", "12:00 PM", "9:05 PM", "09:05"]);
  assert.deepEqual([formatHms(65), formatHms(3661)], ["1:05", "1:01:01"]);
  assert.deepEqual([roughly(1000), roughly(65 * 60_000), roughly(3 * 86_400_000)], ["1 minute", "1 hour and 5 minutes", "3 days"]);
  assert.deepEqual([exactly(6000), exactly(3_690_000)], ["6 seconds", "1 hour, 1 minute, 30 seconds"]);
  const line = (clock) => savedWork((key) => (key === CLOCK_KEY ? clockSaveText({ ...EMPTY, ...clock }) : null))[0]?.line;
  assert.equal(line({}), undefined);
  assert.equal(line({ places: ["Tokyo, Japan"] }), "1 place");
  assert.equal(line({ places: ["Tokyo, Japan", "Paris, France"], alarms: [alarm()], timers: [timer()] }), "2 places, 1 alarm and 1 timer");
});

