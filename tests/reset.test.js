import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SAVED_DATA, isMade, resetsInside } from "../src/lib/saved-data.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("reset: every game and simulation resets from its own Menu; what a person made only from Settings", () => {
  const inside = Object.keys(SAVED_DATA).filter(resetsInside);
  assert.deepEqual(inside.sort(), ["blackout", "calculator", "cards", "chess", "clock", "dice", "exchange", "falcon", "hangman", "high-street", "internet", "lamplight", "mothlight", "night-drive", "night-post", "plot", "roundhouse", "signal-room", "sports-ground", "tic-tac-toe"]);
  assert.deepEqual(Object.keys(SAVED_DATA).filter(isMade), ["notes", "calendar", "pixel-draw", "pattern-maker", "music-box", "windowsill", "sparetime-chat", "bulletin"]);
  for (const id of ["settings", "calendar", "more-programs", "toString"]) assert.equal(resetsInside(id), false, id);
});

test("reset: the program closes before its work is cleared, so it can't save itself back", () => {
  const source = read("src/components/sparetime/ProgramReset.jsx");
  assert.match(source, /\{clearing \? null : <Program key=\{round\} \/>\}/);
  assert.match(source, /if \(!clearing\) return;\s*setOutcome\(deleteSavedData\(programId\)/);
});

test("reset: always asked first, with keeping as the focused answer and a backup offered", () => {
  const question = read("src/components/sparetime/ResetQuestion.jsx");
  assert.match(question, /autoFocus onClick=\{onKeep\}/);
  assert.match(question, /Back up first/);
  assert.match(question, /can’t be undone/);
  assert.match(read("src/components/sparetime/ProgramWindow.jsx"), /onSelect: \(\) => setAsking\(true\)/);
  assert.match(read("src/components/sparetime/settings/WorkSettings.jsx"), /onClick=\{\(\) => setAsking\(program\.id\)\}/);
});

test("reset: opening a program's Menu pauses a running game", () => {
  assert.match(read("src/components/sparetime/ProgramWindow.jsx"), /dispatchEvent\(new Event\(AWAY_EVENT\)\)/);
  assert.match(read("src/hooks/useGameLoop.js"), /window\.addEventListener\(AWAY_EVENT, away\)/);
});
