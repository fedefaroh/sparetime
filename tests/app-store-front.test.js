import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_STORE_IDS, APP_STORE_PROGRAMS, APP_STORE_SECTIONS, appVerb } from "../src/lib/app-catalog.js";
import { releaseDate } from "../src/lib/app-releases.js";
import { searchApps } from "../src/lib/app-search.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";
import { SHOP_HIGH, createShop, shopSize, signLetters, windowApps } from "../src/lib/shop-front.js";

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

test("the list has a place for every app, and no moods, picks or news", () => {
  for (const { id, category } of APP_STORE_PROGRAMS) assert.ok(APP_STORE_SECTIONS.includes(category), id);
  const browse = read("src/components/sparetime/more/StoreBrowse.jsx");
  assert.doesNotMatch(browse, /Five minutes|Settle in|With a friend|New and updated|Today’s pick/);
});

test("the shop window: apps you don't have come first, and they change with the day", () => {
  const apps = APP_STORE_PROGRAMS.slice(0, 12);
  const mine = new Set(apps.slice(0, 4).map(({ id }) => id));
  const on = (day) => windowApps(apps, (id) => mine.has(id), new Date(2026, 11, day), 5).map(({ id }) => id);
  assert.deepEqual(on(28), on(28));
  assert.notDeepEqual(on(28), on(29));
  assert.equal(new Set(on(28)).size, 5);
  assert.ok(on(28).every((id) => !mine.has(id)));
  assert.equal(windowApps(apps, () => true, new Date(2026, 11, 28), 5).length, 5, "somebody with everything still has a full window");
  assert.deepEqual(windowApps([], () => false, new Date(), 5), []);
});

test("the shop front fits any width, moves, keeps still when asked, and is only gray", () => {
  for (const width of [288, 343, 560, 700, 960]) {
    const size = shopSize(width);
    assert.ok(size.width * size.scale >= width, `${width} is covered`);
    size.spots.forEach(({ x, size: side }, i) => {
      assert.ok(x > size.cat + 14 && x + side <= size.pane.x + size.pane.width, `${width}: app ${i} stands in the window`);
      if (i) assert.ok(x >= size.spots[i - 1].x + side, `${width}: none overlap`);
    });
    const sign = signLetters(size.width);
    assert.equal(sign.map(({ letter }) => letter).join(""), "APPSTORE");
    assert.ok(sign[0].x >= 2 && sign[7].x + 14 <= size.width - 2, `${width}: the whole sign fits the roof`);
    for (const part of ["morning", "day", "evening", "night"]) {
      const shop = createShop(size, part);
      const [a, b] = [new Uint32Array(shop.width * SHOP_HIGH), new Uint32Array(shop.width * SHOP_HIGH)];
      shop.frame(a, 1);
      shop.frame(b, 9);
      assert.notDeepEqual(a, b);
      assert.ok(a.every((v) => (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255) && v >>> 24 === 255));
      shop.frame(a, 1, { still: true });
      shop.frame(b, 9, { still: true });
      assert.deepEqual(a, b);
    }
  }
});

test("games say Play and everything else says Open", () => {
  for (const program of APP_STORE_PROGRAMS) assert.equal(appVerb(program), program.category === "play" || program.id === "exchange" ? "Play" : "Open", program.id);
});

test("an app is downloaded for real, then it's yours, and only then can it be opened", () => {
  const store = read("src/components/sparetime/programs/MoreProgramsProgram.jsx");
  const download = store.slice(store.indexOf("const download ="), store.indexOf("const remove ="));
  assert.ok(download.indexOf("loadProgram(program.id)") < download.indexOf("install(program.id)"));
  assert.match(download, /couldn’t be downloaded/);
  assert.match(read("src/components/sparetime/more/StoreGet.jsx"), /installed \? appVerb\(program\) : "Download"/);
});

test("dates never shift with the time zone", () => {
  assert.equal(releaseDate("2026-12-24"), "December 24, 2026");
});
