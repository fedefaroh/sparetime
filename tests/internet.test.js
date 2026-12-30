import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanShare } from "../src/lib/bulletin.js";
import { readInternetSnapshot } from "../src/lib/internet-snapshot.js";
import { HOME, LISTED, PAGES, SITES, SUBJECTS, rowsOf } from "../src/lib/internet-pages.js";
import { INTERNET_KEY, parseInternet } from "../src/lib/internet-store.js";
import { START, addressOf, forToday, goBack, goForward, hourText, isOpenAt, isPlace, linksFrom, onNow, packed, placeFor, placeOf, plainWords, readWords, search, somewhere, visit, wordsOn } from "../src/lib/internet-web.js";

const all = Object.values(PAGES);
const at = (hour, day = 1) => new Date(2027, 1, 7 + day, hour, 30); // February 7, 2027 is a Sunday
const everyWord = (page) => [...wordsOn(page), ...page.body.flatMap((block) => [...(block.days ?? []), block.open ?? "", block.closed ?? ""])];

test("internet: every page has its own address, and every link leads to a page", () => {
  const addresses = [HOME.address, ...all.map(({ address }) => address)];
  assert.equal(new Set(addresses).size, addresses.length);
  for (const page of all) {
    assert.ok(page.address.startsWith(page.site.address), page.id);
    assert.equal(placeFor(page.address), page.id);
    for (const words of everyWord(page)) {
      for (const part of readWords(words)) if ("id" in part) assert.ok(part.id, `${page.id}: ${part.text}`);
      assert.ok(!/\[\[|\]\]/.test(plainWords(words)), page.id);
      assert.ok(!/['"]/.test(words), `${page.id} has a straight quote: ${words}`);
    }
    for (const id of page.related ?? []) assert.ok(PAGES[id], id);
  }
});

test("internet: no page is a dead end, every site leads to the others, and anything listed can be walked to", () => {
  for (const page of all) assert.ok(linksFrom(page).filter((id) => id !== page.id).length >= 2, page.id);
  for (const site of Object.values(SITES)) {
    const out = new Set(all.filter((page) => page.site === site).flatMap(linksFrom).map((id) => PAGES[id].site.id));
    for (const other of Object.keys(SITES)) assert.ok(out.has(other), `${site.id} to ${other}`);
    for (const id of site.nav) assert.ok(PAGES[id].nav, id);
  }
  const reached = new Set(["about", ...SUBJECTS.flatMap(({ site, pages }) => [site, ...pages])]);
  for (const id of reached) for (const next of [...linksFrom(PAGES[id]), ...PAGES[id].site.nav]) reached.add(next);
  const hidden = all.filter(({ id }) => !reached.has(id)).map(({ id }) => id);
  assert.deepEqual(hidden, ["back-room"]); // its address is on a receipt, to be typed in
  assert.ok(wordsOn(PAGES["tern-found"]).includes(PAGES["back-room"].address));
});

test("internet: pages that were here before keep their names, so what was shared still opens", () => {
  for (const id of ["missing-noon", "third-channel", "place-memory", "market-closed", "war-vintage", "directory-letter", "about"]) assert.ok(PAGES[id], id);
  for (const id of LISTED) assert.deepEqual(cleanShare({ kind: "article", id, title: "", text: "" })?.id, id);
  for (const id of ["third-channel", "night", "back-room"]) assert.equal(cleanShare({ kind: "article", id, title: "", text: "" }), null);
});

test("internet: the bar takes an address however it's written, and words are looked for", () => {
  for (const text of ["ternstreet.valley/found", " HTTP://www.TernStreet.valley/found/ "]) assert.equal(placeFor(text), "tern-found");
  assert.equal(placeFor("directory.valley"), "home");
  assert.equal(placeFor("  "), null);
  assert.equal(placeFor("Plum cake"), "?Plum cake");
  assert.equal(placeFor("https://nowhere.valley/"), "?nowhere.valley");
  assert.equal(addressOf("?Plum cake"), "Plum cake");
  assert.equal(addressOf("home"), HOME.address);
  assert.ok(isPlace(placeFor("x".repeat(500))));
  for (const text of ["constructor", "__proto__"]) assert.equal(placeFor(text), `?${text}`);
});

test("internet: a search finds what is there, and always leads somewhere", () => {
  assert.equal(search("clock").found[0].id, "wren-clocks");
  assert.deepEqual(search("plum cake").found.map(({ id }) => id), ["tern-found"]);
  assert.match(search("plum cake").found[0].line, /plum cake/);
  assert.equal(search("the missing noon").found[0].id, "missing-noon");
  for (const words of ["zebra", "wrenlane.valey", "???", "the", "日本"]) {
    const { found, near } = search(words);
    assert.ok(found.length || near.length === 3, words);
  }
  assert.ok(search("wrenlane.valey").near.every(({ id }) => PAGES[id].site.id === "wren"));
  for (const page of all) for (const { line } of search(page.title).found) assert.ok(line && !line.includes("[["));
});

test("internet: a page the directory leaves out is found only by someone who has been there", () => {
  const ids = (words, been) => { const { found, near } = search(words, been); return [...found, ...near].map(({ id }) => id); };
  assert.ok(!ids("suitcase curtain", []).includes("back-room"));
  assert.ok(ids("suitcase curtain", ["back-room"]).includes("back-room"));
  for (let chance = 0; chance < 1; chance += 0.02) assert.ok(!PAGES[somewhere([], "home", chance)].unlisted);
});

test("internet: take me somewhere goes to a page not read yet, while there is one, and never nowhere", () => {
  const [last, ...rest] = LISTED.filter((id) => id !== "about");
  assert.equal(somewhere(rest, "home", 0.99), last);
  assert.ok(PAGES[somewhere(LISTED, "alder", 0)]);
  assert.notEqual(somewhere(LISTED, "alder", 0), "alder");
});

test("internet: Back and Forward go where they should, and a new page ends Forward", () => {
  let trail = visit(visit(START, "alder"), "?rain");
  trail = goBack(goBack(trail));
  assert.deepEqual(trail, { past: ["home"], ahead: ["alder", "?rain"] });
  assert.equal(goBack(trail), trail);
  trail = goForward(trail);
  assert.equal(placeOf(trail), "alder");
  assert.equal(visit(trail, "alder"), trail);
  assert.deepEqual(visit(trail, "wren").ahead, []);
  for (let i = 0; i < 60; i += 1) trail = visit(trail, i % 2 ? "alder" : "wren");
  assert.equal(trail.past.length, 20);
});

test("internet: where someone is always fits in the browser's history, and comes back whole", () => {
  const long = (n) => `?${`${n} \u{1F56F}`.repeat(30)}`.slice(0, 101);
  let trail = START;
  for (let i = 0; i < 20; i += 1) trail = visit(trail, long(i));
  for (let i = 0; i < 9; i += 1) trail = goBack(trail);
  const positions = Object.fromEntries([...trail.past, ...trail.ahead].map((place) => [place, 1234.5678]));
  const kept = packed(trail, positions);
  assert.ok(JSON.stringify(kept).length <= 4000);
  assert.equal(kept.stack.at(-1), placeOf(trail));
  const back = readInternetSnapshot(JSON.parse(JSON.stringify(kept)), PAGES);
  assert.deepEqual([back.stack, back.ahead, back.positions], [kept.stack, kept.ahead, kept.positions]);
});

test("internet: what is on, what is open and what is in the window follow the clock", () => {
  const rows = rowsOf(PAGES["alder-schedule"].body.find(({ type }) => type === "schedule"));
  for (let hour = 0; hour < 24; hour += 1) assert.equal(rows.filter((_, index) => onNow([rows[index]], at(hour)) === 0).length, 1, String(hour));
  assert.equal(rows[onNow(rows, at(12))][2], "Noon");
  assert.equal(rows[onNow(rows, at(3))][2], "The open line");
  assert.deepEqual([16, 17, 23, 1, 2].map((hour) => isOpenAt({ from: 17, to: 2 }, at(hour))), [false, true, true, true, false]);
  assert.deepEqual([0, 6, 12, 23, 24].map(hourText), ["Midnight", "6 AM", "Noon", "11 PM", "Midnight"]);
  for (const { id, body } of all) for (const { days } of body) if (days) assert.equal(days.length, 7, id);
  const { days } = PAGES.wren.body.find(({ type }) => type === "today");
  assert.equal(forToday(days, at(12, 0)), days[0]);
  assert.equal(forToday(days, at(12, 6)), days[6]);
});

test("internet: only pages that are there come out of what was saved", () => {
  assert.deepEqual(parseInternet(JSON.stringify({ kept: ["alder", "alder", "gone", 4, "constructor"], been: ["wren"] })), { kept: ["alder"], been: ["wren"] });
  for (const raw of [null, "{", "4", "null", '{"kept":{}}']) assert.deepEqual(parseInternet(raw), { kept: [], been: [] });
  assert.equal(INTERNET_KEY, "sparetime.internet");
});

test("internet: it's a small web of its own; nothing in it reaches the real one", () => {
  for (const page of all) assert.ok(!/https?:|www\.|\.com\b/.test(everyWord(page).join(" ")), page.id);
  for (const file of ["Bar", "Blocks", "Cord", "Directory", "Drawer", "Link", "Results", "SitePage", "SitePicture"]) {
    const source = readFileSync(new URL(`../src/components/sparetime/internet/${file}.jsx`, import.meta.url), "utf8");
    assert.ok(!/fetch\(|iframe|target=/.test(source), file);
  }
});
