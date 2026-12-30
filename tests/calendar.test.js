import assert from "node:assert/strict";
import test from "node:test";
import { backupData, readBackup, backupText, restoreBackup, reviewBackup } from "../src/lib/backup.js";
import { dayKey, howFar, longDay, moveDay, readDay } from "../src/lib/calendar-days.js";
import { buildWeeks } from "../src/lib/calendar-grid.js";
import { drawMonth } from "../src/lib/calendar-pictures.js";
import { drawCalendarRoom, planCalendar } from "../src/lib/calendar-room.js";
import { CALENDAR_KEY, calendarText, countDays, earlierYears, findNotes, firstWords, notesOn, parseCalendar } from "../src/lib/calendar-store.js";
import { whatIsWaiting } from "../src/lib/home-waiting.js";
import { moonsIn, phaseAt } from "../src/lib/moon-days.js";
import { savedWork } from "../src/lib/saved-work.js";

const note = (id, day, text, at = 1) => ({ id, day, text, createdAt: at, updatedAt: at });
const storage = (start = {}) => {
  const map = new Map(Object.entries(start));
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, text) => map.set(key, text), removeItem: (key) => map.delete(key) };
};

test("days: only days that exist are read", () => {
  assert.deepEqual(readDay("2028-02-29"), { year: 2028, month: 1, day: 29 });
  for (const bad of ["2027-02-29", "2026-13-01", "2026-04-31", "0000-01-01", "2026-1-1", "", null, undefined, 20261226]) assert.equal(readDay(bad), null, String(bad));
  assert.deepEqual(readDay("0050-03-04"), { year: 50, month: 2, day: 4 });
});

test("days: moving crosses months, years and leap days, and stops at the ends", () => {
  assert.equal(moveDay("2026-12-31", { days: 1 }), "2027-01-01");
  assert.equal(moveDay("2026-01-31", { months: 1 }), "2026-02-28");
  assert.equal(moveDay("2026-01-15", { months: -1 }), "2025-12-15");
  assert.equal(moveDay("2028-02-29", { months: 12 }), "2029-02-28");
  assert.equal(moveDay("0001-01-01", { days: -1 }), "0001-01-01");
  assert.equal(moveDay("9999-12-31", { days: 1 }), "9999-12-31");
  assert.equal(moveDay("9999-12-31", { months: 1 }), "9999-12-31");
  // Across both clock changes, one day is one day.
  let day = "2026-01-01";
  for (let i = 0; i < 365; i += 1) day = moveDay(day, { days: 1 });
  assert.equal(day, "2027-01-01");
});

test("days: how far away, in words", () => {
  const today = "2026-12-26";
  const far = { "2026-12-26": "Today", "2026-12-27": "Tomorrow", "2026-12-25": "Yesterday", "2027-01-05": "In 10 days", "2026-12-16": "10 days ago", "2027-03-26": "In 3 months", "2025-12-26": "1 year ago", "2025-12-27": "11 months ago", "2036-12-26": "In 10 years" };
  for (const [day, words] of Object.entries(far)) assert.equal(howFar(day, today), words, day);
  assert.equal(longDay(today), "Saturday, December 26, 2026");
});

test("month: starts on the right weekday, in any year", () => {
  assert.equal(buildWeeks(2026, 11)[0].indexOf(1), 2);
  assert.equal(buildWeeks(2028, 1).flat().filter(Boolean).length, 29);
  assert.equal(buildWeeks(50, 1).flat().filter(Boolean).length, 28);
  assert.equal(dayKey(50, 1, 3), "0050-02-03");
});

test("saving: damaged or newer text is refused, and empty notes aren't kept", () => {
  const good = calendarText([note("a", "2026-12-26", "Snow"), note("b", "2026-12-26", "  ")]);
  assert.deepEqual(parseCalendar(good).map(({ id }) => id), ["a"]);
  const bad = [null, "", "{", "[]", '{"version":2,"notes":[]}', '{"version":1}', calendarText([note("a", "2026-02-30", "x")]), calendarText([note("a", "2026-01-01", "x"), note("a", "2026-01-02", "y")]), '{"version":1,"notes":[null]}'];
  for (const raw of bad) assert.equal(parseCalendar(raw), null, String(raw));
});

test("reading: a day's notes, marks, earlier years and finding", () => {
  const notes = [note("a", "2026-12-26", "Second", 2), note("b", "2026-12-26", "First snow", 1), note("c", "2024-12-26", "Old snow"), note("d", "2025-12-26", "Last year"), note("e", "2027-12-26", "Next snow"), note("f", "2025-11-26", "Snow too")];
  assert.deepEqual(notesOn(notes, "2026-12-26").map(({ id }) => id), ["b", "a"]);
  assert.equal(countDays(notes)["2026-12-26"], 2);
  assert.deepEqual(earlierYears(notes, "2026-12-26").map(({ id }) => id), ["d", "c"]);
  const found = findNotes(notes, ["snow"], "2026-12-26");
  assert.deepEqual([found.ahead, found.before].map((list) => list.map(({ id }) => id)), [["b", "e"], ["f", "c"]]);
});

test("backup: calendar notes join the ones here, and the later version wins", () => {
  const theirs = { [CALENDAR_KEY]: calendarText([note("a", "2026-01-01", "Newer", 9), note("b", "2026-01-02", "Added", 1)]) };
  const file = readBackup(backupText(backupData((key) => theirs[key] ?? null, Object.keys(theirs)), new Date()));
  const mine = storage({ [CALENDAR_KEY]: calendarText([note("a", "2026-01-01", "Older", 1), note("c", "2026-01-03", "Mine", 1)]) });
  const item = reviewBackup(file.data, mine.getItem, [CALENDAR_KEY]).find(({ id }) => id === "calendar");
  assert.deepEqual([item.state, item.added, item.updated], ["add", 1, 1]);
  assert.equal(restoreBackup(file.data, ["calendar"], mine), true);
  assert.deepEqual(parseCalendar(mine.getItem(CALENDAR_KEY)).map(({ text }) => text), ["Newer", "Mine", "Added"]);
});

test("backup: calendar text here that can't be read is set aside", () => {
  const data = { [CALENDAR_KEY]: calendarText([note("a", "2026-01-01", "Kept")]) };
  const mine = storage({ [CALENDAR_KEY]: "{broken" });
  assert.equal(restoreBackup(data, ["calendar"], mine, 500), true);
  assert.equal(mine.getItem("sparetime.calendar.backup.500"), "{broken");
  assert.equal(parseCalendar(mine.getItem(CALENDAR_KEY)).length, 1);
});

test("your work and home: Calendar says what is there, and only speaks up for today", () => {
  const now = new Date();
  const today = dayKey(now.getFullYear(), now.getMonth(), now.getDate());
  const read = (...notes) => (key) => (key === CALENDAR_KEY ? calendarText(notes) : null);
  assert.equal(savedWork(read(note("a", today, "x"), note("b", today, "y")))[0].line, "2 notes on 1 day");
  assert.equal(savedWork(read()).length, 0);
  const programs = [{ id: "calendar", name: "Calendar" }];
  assert.equal(whatIsWaiting("morning", programs, read(note("a", today, "x"))).line, "A note for today.");
  assert.equal(whatIsWaiting("morning", programs, read(note("a", moveDay(today, { days: 1 }), "x"))), null);
});

test("your words: the first line of a day's first note is what its square shows", () => {
  const notes = [note("a", "2026-12-26", "Second", 2), note("b", "2026-12-26", "  First\nand more", 1), note("c", "2026-12-27", "   ")];
  assert.deepEqual(firstWords(notes), { "2026-12-26": "First" });
});

test("moon: phases fall when they really do, and nothing is claimed far away", () => {
  // Published times (UTC), months counted from January 2000's new moon.
  for (const [k, when] of [[321.5, "2026-01-03T10:03Z"], [323, "2026-02-17T12:01Z"], [333.5, "2026-12-24T01:28Z"], [0, "2000-01-06T18:14Z"]]) assert.ok(Math.abs(phaseAt(k) - Date.parse(when)) < 15 * 60000, `${when}: ${new Date(phaseAt(k)).toISOString()}`);
  for (let month = 0; month < 12; month += 1) assert.ok([4, 5].includes(Object.keys(moonsIn(2026, month)).length), String(month));
  assert.deepEqual([moonsIn(50, 1), moonsIn(9999, 11)], [{}, {}]);
});

const SIZES = [[320, 568], [391, 806], [480, 330], [600, 900], [768, 1024], [844, 390], [932, 430], [1024, 700], [1280, 720], [1280, 800], [1920, 1080]];
test("calendar room: at every size the month and the day hang inside the wall, apart, with squares big enough to press", () => {
  for (const [W, H] of SIZES) {
    const plan = planCalendar(W, H), { cal, leaf, grid, day, scale } = plan, size = `${W}x${H}`;
    const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
    for (const part of [cal, leaf]) assert.ok(within(part, { x: 0, y: 0, w: plan.w, h: plan.h }), size);
    assert.ok(cal.x + cal.w <= leaf.x || cal.y + cal.h <= leaf.y, `${size}: apart`);
    assert.ok(within(grid, cal) && within(day, leaf), `${size}: on their paper`);
    assert.ok((grid.w / 7) * scale >= 40 && (grid.h / 6) * scale >= 32, `${size}: ${(grid.w / 7) * scale} by ${(grid.h / 6) * scale}`);
    if (plan.picture) assert.ok(within(plan.picture, cal) && plan.picture.y + plan.picture.h <= plan.page.y, `${size}: picture`);
  }
});

test("calendar room: twelve pictures, each its own and always the same, in few enough grays", () => {
  const seen = new Set();
  for (let month = 0; month < 12; month += 1) {
    const { pixels } = drawMonth(month, 300, 112);
    assert.deepEqual(pixels, drawMonth(month, 300, 112).pixels);
    assert.ok(new Set(pixels).size <= 16, `${month}: ${new Set(pixels).size}`);
    seen.add(pixels.join());
  }
  assert.equal(seen.size, 12);
});

test("calendar room: only the pencil moves, and not with reduced motion", () => {
  const plan = planCalendar(1280, 800), room = drawCalendarRoom(plan, "day", 4);
  const shot = (n, still) => { const target = new Uint32Array(room.width * room.height); room.frame(target, n, { still }); return target; };
  assert.deepEqual(shot(0, true), shot(26, true));
  const [a, b] = [shot(0, false), shot(26, false)];
  assert.notDeepEqual(a, b);
  a.forEach((gray, i) => { const x = i % room.width; if (x < plan.cal.x + plan.cal.w || x >= plan.leaf.x) assert.equal(gray, b[i]); });
  assert.equal(drawCalendarRoom(planCalendar(391, 806), "day", 4).steady, true);
});
