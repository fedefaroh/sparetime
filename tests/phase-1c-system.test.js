import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SHELF_PROGRAMS, rainFalls } from "../src/lib/home-window.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("1C Shelf: lists the 12 programs in their usual order", () => {
  assert.deepEqual(
    SHELF_PROGRAMS.map((program) => program.name),
    ["Notes", "Camera", "Internet", "Calculator", "Clock", "Calendar", "Pixel Draw", "Radio", "Video", "Tic-Tac-Toe", "More Programs", "Settings"],
  );
  assert.match(read("src/components/sparetime/Desktop.jsx"), /SHELF_PROGRAMS\.map\(/);
});

test("1C Sill: the Shelf button uses the same close action as Close", () => {
  const frame = read("src/components/sparetime/ProgramWindow.jsx");
  assert.match(frame, /<Sill onShelf=\{requestClose\}/);
  assert.match(frame, /onClick=\{requestClose\}[^>]*>\s*Close/);
  assert.match(read("src/components/sparetime/Sill.jsx"), /onClick=\{onShelf\}/);
});

test("1C rain: reduced motion stops the rain", () => {
  assert.equal(rainFalls({ loading: true, reduceMotion: false }), true);
  assert.equal(rainFalls({ loading: true, reduceMotion: true }), false);
  assert.equal(rainFalls({ loading: false, reduceMotion: false }), false);
  const css = read("src/index.css");
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\.st-glass-falling \{ animation: none; \}/);
  assert.match(css, /\[data-reduce-motion="true"\] \.st-glass-falling \{\s*animation: none;/);
});