import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CATEGORIES,
  LAYOUTS,
  PROGRAM_META,
  emptySlots,
  layoutFor,
  libraryPrograms,
  previewProgram,
  slotCount,
} from "../src/lib/machine.js";
import { OPENED_IN_APP, openedFrom, planClose, switchedState } from "../src/lib/program-history.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const isKnown = (id) => PROGRAM_META.some((meta) => meta.id === id);
const ids = (list) => list.map((program) => program.id);
const ALL_PAID = new Set(["signal-room", "mothlight", "photo-booth", "pattern-maker", "last-kick"]);

// ---------- Program Library ----------

test("1D library: default order with every program visible", () => {
  assert.deepEqual(ids(libraryPrograms({ owned: ALL_PAID, testAccess: true })), [
    "notes", "calendar", "clock", "calculator", "internet",
    "camera", "pixel-draw", "photo-booth", "pattern-maker",
    "tic-tac-toe", "mothlight", "last-kick", "signal-room",
    "radio", "video",
    "more-programs", "settings",
  ]);
});

test("1D library: every program has a valid layout, category and color, and is registered", () => {
  const registry = read("src/lib/program-registry.js");
  for (const meta of PROGRAM_META) {
    assert.ok(LAYOUTS.includes(meta.layout), meta.id);
    assert.ok(CATEGORIES[meta.category], meta.id);
    assert.match(CATEGORIES[meta.category].color, /^var\(--st-cat-/);
    assert.ok(registry.includes(`${meta.id.includes("-") ? `"${meta.id}"` : meta.id}:`), `${meta.id} is registered`);
  }
  for (const program of libraryPrograms({ owned: ALL_PAID, testAccess: true })) {
    assert.ok(program.name && program.icon && program.description, program.id);
  }
});

test("1D library: paid programs follow the existing rule (owned, or test access for test programs)", () => {
  const guest = ids(libraryPrograms());
  assert.equal(guest.length, 12);
  for (const id of ALL_PAID) assert.ok(!guest.includes(id), id);
  const testing = ids(libraryPrograms({ testAccess: true }));
  assert.equal(testing.length, 16);
  assert.ok(!testing.includes("signal-room"));
  assert.ok(ids(libraryPrograms({ owned: new Set(["signal-room"]) })).includes("signal-room"));
});

test("1D library: Window Test never appears but keeps its route", () => {
  assert.ok(!ids(libraryPrograms({ owned: ALL_PAID, testAccess: true })).includes("window-test"));
  assert.match(read("src/lib/program-registry.js"), /"window-test": WindowTestProgram/);
});

test("1D library: slots complete the last group of six", () => {
  assert.equal(slotCount(12), 12);
  assert.equal(slotCount(16), 18);
  assert.equal(slotCount(17), 18);
  assert.equal(slotCount(0), 0);
  assert.equal(emptySlots(17), 1);
  assert.equal(emptySlots(12), 0);
});

test("1D library: empty slots are quiet, hidden and not controls; positions never reorder", () => {
  const source = read("src/components/sparetime/ProgramLibrary.jsx");
  assert.match(source, /<li key=\{`empty-\$\{i\}`\} aria-hidden="true" className="st-tile-slot">\s*<span /);
  assert.match(source, /programs\.map\(\(program, index\)/);
  assert.match(source, /active=\{program\.id === activeId\}/);
  assert.ok(!/programs\.filter/.test(source));
  const icon = read("src/components/sparetime/ProgramIcon.jsx");
  assert.match(icon, /if \(active\) \{\s*return \(\s*<div/);
});

test("1D library: icon-only tiles keep an accessible name and a tooltip", () => {
  const icon = read("src/components/sparetime/ProgramIcon.jsx");
  assert.match(icon, /title=\{compact \? program\.name : undefined\}/);
  assert.match(icon, /compact \? "sr-only" : "st-tile-label"/);
});

// ---------- Navigation ----------

test("1D switching: a home opening keeps Back on home and focuses the program switched to", () => {
  const opened = { key: "k", ...openedFrom({ kind: "desktop", focus: "notes", scrollY: 0 }) };
  const next = switchedState(opened, "clock", isKnown);
  assert.deepEqual(next.sparetimeOrigin, { kind: "desktop", focus: "clock", scrollY: 0 });
  assert.deepEqual(planClose(next, isKnown), { action: "back", origin: { kind: "desktop", focus: "clock", scrollY: 0 } });
});

test("1D switching: a direct entry stays unmarked, so Close still goes to /desktop", () => {
  const next = switchedState({ key: "direct" }, "clock", isKnown);
  assert.deepEqual(next, {});
  assert.deepEqual(planClose(next, isKnown), { action: "desktop" });
  assert.deepEqual(switchedState({ ...OPENED_IN_APP, sparetimeOrigin: { kind: "bogus" } }, "clock", isKnown), {});
});

test("1D switching: a program origin is kept", () => {
  const fromInternet = openedFrom({ kind: "program", programId: "internet", restore: { page: "a" } });
  assert.deepEqual(switchedState(fromInternet, "notes", isKnown).sparetimeOrigin, { kind: "program", programId: "internet", restore: { page: "a" } });
});

test("1D switching replaces the entry; opening from home pushes one", () => {
  const desktop = read("src/components/sparetime/Desktop.jsx");
  assert.match(desktop, /switchedState\(router\.state\.location\.state, program\.id, isRegisteredProgram\)/);
  assert.match(desktop, /params: \{ programId: program\.id \}, replace: true, state \}/);
  assert.match(desktop, /params: \{ programId: program\.id \}, state: openedFrom\(origin\) \}/);
  assert.match(desktop, /if \(program\.id === activeId \|\| resolve\(program\.id\)\.status === "unknown"\) return;/);
  // Programs control on small screens uses the existing close action.
  assert.match(desktop, /onPrograms=\{activeId \? closeProgram : undefined\}/);
});

test("1D routes: the program route keeps its guard and renders inside the environment", () => {
  const route = read("src/routes/program.$programId.jsx");
  assert.match(route, /resolveProgram\(params\.programId\)\.status === "unknown"\) throw redirect\(\{ to: "\/desktop" \}\)/);
  assert.match(route, /<Desktop activeId=\{programId\}>/);
  assert.match(route, /<AccessGate programId=\{programId\} pending=\{result\.pending\} \/>/);
});

// ---------- Workspace and accessibility ----------

test("1D layouts: home, pocket, page and stage", () => {
  assert.equal(layoutFor(null), "home");
  assert.equal(layoutFor("clock"), "pocket");
  assert.equal(layoutFor("settings"), "pocket");
  assert.equal(layoutFor("notes"), "page");
  assert.equal(layoutFor("signal-room"), "page");
  assert.equal(layoutFor("pixel-draw"), "stage");
  assert.equal(layoutFor("video"), "stage");
  assert.equal(layoutFor("unlisted"), "page");
});

test("1D program window: part of the environment, not a modal; nested dialogs keep Escape and Tab", () => {
  const frame = read("src/components/sparetime/ProgramWindow.jsx");
  const markup = frame.replace(/querySelectorAll\([^)]*\)/g, "");
  assert.ok(!/role="dialog"/.test(markup));
  assert.ok(!/aria-modal/.test(markup));
  assert.match(frame, /data-sparetime-program-window/);
  assert.match(frame, /if \(nested \|\| event\.repeat\) return;/);
  assert.match(frame, /if \(event\.key !== "Tab" \|\| !nested\) return;/);
  assert.match(frame, /onClick=\{requestClose\}[^>]*>\s*Close/);
  assert.ok(!frame.includes("Eject"));
  assert.match(read("src/components/sparetime/Machine.jsx"), /<main className="st-machine-work/);
});

test("1D home preview: remembered program when visible, else Notes", () => {
  const visible = libraryPrograms();
  assert.equal(previewProgram("clock", visible).id, "clock");
  assert.equal(previewProgram("mothlight", visible).id, "notes");
  assert.equal(previewProgram(null, visible).id, "notes");
  assert.equal(previewProgram(null, []), null);
});

test("1D loading and motion: the count is the visible count; reduced motion keeps the rain still", () => {
  const desktop = read("src/components/sparetime/Desktop.jsx");
  assert.match(desktop, /`Loading \$\{Math\.min\(shown, programs\.length\)\} of \$\{programs\.length\}`/);
  assert.match(desktop, /rainFalling=\{!reduceMotion\}/);
  const css = read("src/index.css");
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\.st-glass-falling \{ animation: none; \}/);
  assert.match(css, /\[data-reduce-motion="true"\] \.st-glass-falling \{\s*animation: none;/);
});

// ---------- Preservation ----------

test("1D preservation: type, held-key guard, radio dock and storage keys", () => {
  const root = read("src/routes/__root.jsx");
  assert.match(root, /family=Anybody/);
  assert.match(root, /Atkinson\+Hyperlegible\+Next/);
  assert.ok(!/Pixelify|Courier\+Prime/.test(root));
  const icon = read("src/components/sparetime/ProgramIcon.jsx");
  assert.match(icon, /if \(!event\.repeat\) onOpen\(program\)/);
  assert.match(read("src/components/sparetime/RadioDock.jsx"), /from "@\/lib\/playback"/);
  assert.match(read("src/hooks/useHomePreview.js"), /"sparetime\.home-preview"/);
  const provider = read("src/components/sparetime/SparetimeProvider.jsx");
  assert.match(provider, /"sparetime\.entered"/);
  assert.match(provider, /"sparetime\.reduce-motion"/);
});