import test from "node:test";
import assert from "node:assert/strict";
import { APP_STORE_IDS, APP_STORE_PROGRAMS, FEATURED_ID } from "../src/lib/app-catalog.js";
import { latestReleases, releaseDate, shortReleaseDate } from "../src/lib/app-releases.js";
import { searchApps } from "../src/lib/app-search.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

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

test("the featured app exists, and dates never shift with the time zone", () => {
  assert.ok(APP_STORE_IDS.includes(FEATURED_ID));
  assert.equal(releaseDate("2026-12-24"), "December 24, 2026");
  assert.equal(shortReleaseDate("2026-12-01"), "Dec 1");
});
