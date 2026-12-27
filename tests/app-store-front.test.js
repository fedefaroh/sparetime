import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_STORE_IDS, APP_STORE_PROGRAMS, SHELVES, appVerb, pickFor } from "../src/lib/app-catalog.js";
import { latestReleases, releaseDate, shortReleaseDate } from "../src/lib/app-releases.js";
import { searchApps } from "../src/lib/app-search.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const find = (query) => searchApps(APP_STORE_PROGRAMS, query).map((program) => program.id);
const number = (version) => version.split(".").reduce((total, part) => total * 1000 + Number(part), 0);

test("search finds apps by name, by what they do and by category, names first", () => {
  assert.deepEqual(find("chess"), ["chess"]);
  assert.deepEqual(find("  CHESS "), ["chess"]);
  for (const query of ["tic tac toe", "tic-tac-toe", "tictactoe"]) assert.deepEqual(find(query), ["tic-tac-toe"], query);
  assert.ok(find("photo").includes("camera") && find("photo")[0] === "photo-booth");
  assert.ok(find("timer").includes("clock"));
  assert.ok(find("play").includes("falcon"));
});

test("every word has to match; nothing found is empty and an empty search is everything", () => {
  assert.deepEqual(find("chess camera"), []);
  assert.deepEqual(find("zzzz"), []);
  assert.deepEqual(find(""), APP_STORE_IDS);
  assert.deepEqual(find(" .- "), APP_STORE_IDS);
});

test("every app has real releases, newest first, starting at 1.0", () => {
  for (const { id, releases, latest } of APP_STORE_PROGRAMS) {
    assert.equal(latest, releases[0], id);
    assert.equal(releases.at(-1).version, "1.0", id);
    releases.forEach((release, index) => {
      assert.match(release.date, /^\d{4}-\d{2}-\d{2}$/, id);
      assert.ok(release.notes.length > 0, id);
      if (index === 0) return;
      assert.ok(number(releases[index - 1].version) > number(release.version), id);
      assert.ok(releases[index - 1].date >= release.date, id);
    });
  }
});

test("an app's page says it saves something exactly when it does", () => {
  for (const { id, saves } of APP_STORE_PROGRAMS) assert.equal(saves !== null, Object.hasOwn(SAVED_DATA, id), id);
});

test("New and updated lists the latest releases, new apps first within a day", () => {
  const latest = latestReleases(APP_STORE_PROGRAMS, 4);
  assert.equal(latest.length, 4);
  const newest = APP_STORE_PROGRAMS.map((program) => program.latest.date).sort().at(-1);
  assert.equal(latest[0].latest.date, newest);
  latest.slice(1).forEach((item, index) => assert.ok(latest[index].latest.date >= item.latest.date));
});

test("every app sits on exactly one shelf", () => {
  assert.deepEqual(SHELVES.flatMap(({ apps }) => apps).sort(), [...APP_STORE_IDS].sort());
  for (const { name, line } of SHELVES) assert.ok(name && line);
});

test("today's pick lasts the visitor's day, changes the next, and is always one that opens", () => {
  const pick = (...when) => pickFor(new Date(...when), APP_STORE_PROGRAMS);
  assert.equal(pick(2026, 11, 26, 0, 1), pick(2026, 11, 26, 23, 59));
  for (let day = 1; day < 30; day += 1) assert.notEqual(pick(2026, 11, day), pick(2026, 11, day + 1));
  const month = new Set(Array.from({ length: 30 }, (_, day) => pick(2027, 0, day + 1).id));
  assert.equal(month.size, 14);
  assert.equal(pickFor(new Date(), APP_STORE_PROGRAMS.filter(({ id }) => id === "chess")).id, "chess");
  assert.equal(pickFor(new Date(), []), null);
});

test("games say Play and everything else says Open", () => {
  for (const program of APP_STORE_PROGRAMS) assert.equal(appVerb(program), program.category === "play" || program.id === "exchange" ? "Play" : "Open", program.id);
});

test("one press adds an app and opens it, and nothing in the store asks to install first", () => {
  const store = read("src/components/sparetime/programs/MoreProgramsProgram.jsx");
  const start = store.slice(store.indexOf("const start ="), store.indexOf("const remove ="));
  assert.ok(start.includes("install(program.id)") && start.includes("open(starting.id, starting.focus)"));
  for (const name of ["StoreTile", "StorePick", "StoreRow", "StoreBrowse", "StoreAppPage"]) assert.doesNotMatch(read(`src/components/sparetime/more/${name}.jsx`), /[">`]Install\b/, name);
});

test("dates never shift with the time zone", () => {
  assert.equal(releaseDate("2026-12-24"), "December 24, 2026");
  assert.equal(shortReleaseDate("2026-12-01"), "Dec 1");
});
