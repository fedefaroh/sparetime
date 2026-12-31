import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NAME_KEY, NAME_LENGTH, cleanName, greeting, welcomeBack } from "../src/lib/person.js";
import { DAY_PARTS, GREETINGS } from "../src/lib/day-part.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";
import { savedWork } from "../src/lib/saved-work.js";
import { emptyDice } from "../src/lib/dice-logic.js";
import { advanceMarket, createSimulation } from "../src/lib/exchange-simulation.js";
import { newGame, saveText, play } from "../src/lib/ttt-logic.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const from = (data) => (key) => (Object.hasOwn(data, key) ? data[key] : null);
const work = (data) => Object.fromEntries(savedWork(from(data), Object.keys(data)).map(({ program, line }) => [program.id, line]));
const note = (id, title, deletedAt) => ({ id, title, body: "", updatedAt: 1, ...(deletedAt && { deletedAt }) });

test("name: one tidy line, kept short, and damaged text is no name", () => {
  assert.equal(cleanName("  Ada \n  Lovelace "), "Ada Lovelace");
  assert.equal([...cleanName("é".repeat(80))].length, NAME_LENGTH);
  assert.equal([...cleanName("🌙".repeat(80))].length, NAME_LENGTH, "never cuts a character in half");
  for (const empty of [null, undefined, "", "   ", 4]) assert.equal(cleanName(empty), "");
});

test("name: greetings use it, and read as before without one", () => {
  for (const part of DAY_PARTS) assert.equal(greeting(part, ""), GREETINGS[part]);
  assert.equal(greeting("evening", "Ada"), "Good evening, Ada.");
  assert.equal(greeting("night", "Ada"), "Still up, Ada?");
  assert.equal(welcomeBack(""), "Welcome back.");
  assert.equal(welcomeBack("Ada"), "Welcome back, Ada.");
});

test("name: stays in this browser, and an empty name is removed, not saved", () => {
  const provider = read("src/components/sparetime/PreferencesProvider.jsx");
  assert.equal(NAME_KEY, "sparetime.name");
  assert.match(provider, /writeStoredString\(NAME_KEY, next \|\| null\)/);
});

test("your work: nothing saved, or only a program's starting state, lists nothing", () => {
  assert.deepEqual(work({}), {});
  assert.deepEqual(work({
    "sparetime.notes.v1": JSON.stringify({ version: 1, notes: [], selectedId: null }),
    "sparetime.pixeldraw.v1": "0".repeat(1024),
    "sparetime.patternmaker.v1": JSON.stringify({ v: 1, mode: "repeat", cells: "0".repeat(64) }),
    "sparetime.exchange.simulation": JSON.stringify(createSimulation()),
    "sparetime.dice": JSON.stringify(emptyDice()),
    "sparetime.tictactoe": saveText(newGame()),
    "sparetime.hangman.stats": JSON.stringify({ wins: 0, losses: 0, streak: 0, best: 0 }),
    "sparetime.falcon.high-score": "0",
  }), {});
});

test("your work: says what is there in plain words, in the library's order", () => {
  const found = work({
    "sparetime.notes.v1": JSON.stringify({ version: 1, notes: [note("a", "One"), note("b", ""), note("c", "Gone", 5)], selectedId: "a" }),
    "sparetime.pixeldraw.v1": `1${"0".repeat(1023)}`,
    "sparetime.tictactoe": saveText(play(newGame(), 4)),
    "sparetime.exchange.simulation": JSON.stringify(advanceMarket(createSimulation(), 3)),
    "sparetime.falcon.high-score": "12",
  });
  assert.deepEqual(found, {
    notes: "1 note and 1 in Recently Deleted",
    exchange: "The valley’s market, on day 4",
    "pixel-draw": "Your drawing",
    "tic-tac-toe": "A round in progress",
    falcon: "Your best flight",
  });
  assert.deepEqual(Object.keys(found), ["notes", "exchange", "pixel-draw", "tic-tac-toe", "falcon"]);
});

test("your work: work that can't be read is still shown, and nothing damaged stops the list", () => {
  const damaged = Object.fromEntries(Object.values(SAVED_DATA).flatMap(({ keys }) => keys).map((key) => [key, "{broken"]));
  const found = work(damaged);
  assert.deepEqual(Object.keys(found), ["notes", "calendar", "pixel-draw", "pattern-maker", "plot"]);
  for (const line of Object.values(found)) assert.match(line, /can’t be read\. It is kept/);
  assert.match(work({ "sparetime.notes.backup.17": "x" }).notes, /older copy/);
  for (const text of ["null", "[]", "3", '"x"']) assert.doesNotThrow(() => work(Object.fromEntries(Object.keys(damaged).map((key) => [key, text]))), text);
});

test("your work: covers every program that saves, and only ever reads", () => {
  const source = read("src/lib/saved-work.js");
  for (const id of Object.keys(SAVED_DATA)) assert.match(source, new RegExp(`^  "?${id}"?(\\(|:)`, "m"), id);
  assert.ok(!/writeStored|setItem|removeItem|forget|deleteSaved/.test(source));
});

test("settings: seven sections, kept in the address so a refresh stays put", () => {
  const settings = read("src/components/sparetime/programs/SettingsProgram.jsx");
  assert.deepEqual([...settings.matchAll(/\{ id: "\w+", label: "([^"]+)" \}/g)].map((m) => m[1]), ["You", "Appearance", "Sound and motion", "Programs", "Privacy", "Your work", "About"]);
  assert.match(settings, /search\.section/);
  assert.match(read("src/components/sparetime/SparetimeProvider.jsx"), /if \(value === null\) writeStoredString\(KEY_REDUCE_MOTION, null\)/);
});
