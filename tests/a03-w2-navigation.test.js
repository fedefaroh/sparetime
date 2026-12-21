import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { OPENED_IN_APP, openedFrom, originOf, planClose, readOrigin, wasOpenedInApp } from "../src/lib/program-history.js";
import { clearReturn, peekReturn, stageReturn, takeReturn } from "../src/lib/program-return.js";
import { readInternetSnapshot } from "../src/lib/internet-snapshot.js";
import { resolveProgramIn } from "../src/lib/program-resolve.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const KNOWN = new Set(["notes", "internet", "more-programs", "signal-room", "mothlight"]);
const isKnown = (id) => KNOWN.has(id);
// What a TanStack history entry looks like after a push with our state.
const entry = (state) => ({ key: "k1", __TSR_index: 3, ...state });

test("origin recording: openedFrom keeps the Wave I mark and adds the origin", () => {
  const state = openedFrom({ kind: "desktop", focus: "notes", scrollY: 40 });
  assert.equal(wasOpenedInApp(entry(state)), true);
  assert.deepEqual(state.sparetimeOrigin, { kind: "desktop", focus: "notes", scrollY: 40 });
});
test("origin validation: desktop origin is sanitized", () => {
  assert.deepEqual(readOrigin({ kind: "desktop", focus: "notes", scrollY: 12 }, isKnown), { kind: "desktop", focus: "notes", scrollY: 12 });
  assert.deepEqual(readOrigin({ kind: "desktop", focus: "<img>", scrollY: -5 }, isKnown), { kind: "desktop", focus: null, scrollY: 0 });
  assert.deepEqual(readOrigin({ kind: "desktop", scrollY: Infinity }, isKnown), { kind: "desktop", focus: null, scrollY: 0 });
});
test("origin validation: program origin must be a registered id", () => {
  assert.equal(readOrigin({ kind: "program", programId: "more-programs" }, isKnown).programId, "more-programs");
  for (const programId of ["nope", "__proto__", "Notes", "../notes", 7, undefined]) {
    assert.equal(readOrigin({ kind: "program", programId }, isKnown), null, String(programId));
  }
  for (const raw of [null, undefined, "desktop", [], { kind: "elsewhere" }, { kind: "program" }]) assert.equal(readOrigin(raw, isKnown), null);
});
test("origin validation: oversized or non-object restore payloads are dropped", () => {
  assert.equal(readOrigin({ kind: "program", programId: "internet", restore: { q: "x".repeat(5000) } }, isKnown).restore, null);
  assert.equal(readOrigin({ kind: "program", programId: "internet", restore: [1, 2] }, isKnown).restore, null);
  assert.deepEqual(readOrigin({ kind: "program", programId: "internet", restore: { stack: ["a"] } }, isKnown).restore, { stack: ["a"] });
});
test("contextual return: desktop-opened program steps back with its desktop origin", () => {
  const plan = planClose(entry(openedFrom({ kind: "desktop", focus: "notes", scrollY: 0 })), isKnown);
  assert.deepEqual(plan, { action: "back", origin: { kind: "desktop", focus: "notes", scrollY: 0 } });
});
test("contextual return: More Programs origin steps back to the storefront with its place", () => {
  const restore = { scrollTop: 320, focus: "open-mothlight" };
  const plan = planClose(entry(openedFrom({ kind: "program", programId: "more-programs", restore })), isKnown);
  assert.equal(plan.action, "back");
  assert.deepEqual(plan.origin, { kind: "program", programId: "more-programs", restore });
});
test("contextual return: Internet article origin steps back with the article snapshot", () => {
  const restore = { stack: ["third-channel"], query: "radio", positions: { "third-channel": 200 } };
  const plan = planClose(entry(openedFrom({ kind: "program", programId: "internet", restore })), isKnown);
  assert.equal(plan.origin.programId, "internet");
  assert.deepEqual(plan.origin.restore, restore);
});
test("direct URL / new tab fallback: unmarked or missing state goes to the desktop", () => {
  for (const state of [undefined, null, {}, { key: "a", __TSR_index: 0 }]) assert.deepEqual(planClose(state, isKnown), { action: "desktop" });
});
test("invalid origin fallback: a marked entry with a bad origin goes to the desktop, never back", () => {
  for (const origin of [null, "x", { kind: "program", programId: "removed-program" }, { kind: "space" }]) {
    assert.deepEqual(planClose(entry(openedFrom(origin)), isKnown), { action: "desktop" }, JSON.stringify(origin));
  }
});
test("history marker compatibility: a Wave I mark without an origin still steps back", () => {
  assert.deepEqual(planClose(entry(OPENED_IN_APP), isKnown), { action: "back", origin: null });
  assert.equal(originOf(entry(OPENED_IN_APP), isKnown), null);
});
test("refresh-safe: the decision depends only on serializable history state", () => {
  const state = openedFrom({ kind: "program", programId: "more-programs", restore: { scrollTop: 10, focus: "open-notes" } });
  const afterRefresh = JSON.parse(JSON.stringify(entry(state)));
  assert.deepEqual(planClose(afterRefresh, isKnown), planClose(entry(state), isKnown));
});
test("Back/Forward integrity: the same entry gives the same Close decision every time", () => {
  const state = entry(openedFrom({ kind: "desktop", focus: "clock", scrollY: 0 }));
  const first = planClose(state, isKnown);
  for (let i = 0; i < 5; i += 1) assert.deepEqual(planClose(state, isKnown), first);
});
test("no duplicate entries: Close steps back and only the fallback navigates", () => {
  const source = read("src/hooks/useCloseProgram.js");
  assert.equal((source.match(/history\.back\(\)/g) ?? []).length, 1);
  assert.equal((source.match(/navigate\(/g) ?? []).length, 1);
  assert.match(source, /navigate\(\{ to: "\/desktop" \}\)/);
  assert.ok(!source.includes("replace: true"));
});
test("pending return: staged once, taken once, only by its own program", () => {
  stageReturn("more-programs", { scrollTop: 5 });
  assert.equal(takeReturn("internet"), null);
  assert.deepEqual(peekReturn("more-programs"), { scrollTop: 5 });
  assert.deepEqual(takeReturn("more-programs"), { scrollTop: 5 });
  assert.equal(takeReturn("more-programs"), null);
  stageReturn("internet", { stack: [] });
  clearReturn();
  assert.equal(takeReturn("internet"), null);
});
test("safe with missing state: no staged return means a fresh program", () => {
  clearReturn();
  assert.equal(peekReturn("internet"), null);
  assert.equal(readInternetSnapshot(null, {}), null);
});
test("Internet snapshot: only known pages, bounded query, numeric positions", () => {
  const pages = { "third-channel": {}, about: {} };
  const snap = readInternetSnapshot({ stack: ["about", "gone", "__proto__", "third-channel"], query: "q".repeat(300), positions: { about: 10, gone: 5, home: 3, "third-channel": "x" } }, pages);
  assert.deepEqual(snap.stack, ["about", "third-channel"]);
  assert.equal(snap.query.length, 200);
  assert.deepEqual(snap.positions, { about: 10, home: 3 });
});
test("access gating preserved: origins never resolve programs, the route resolver still locks", () => {
  const registry = { mothlight: () => null };
  const noAccess = { checking: false, canOpen: () => false, isRestricted: () => true };
  const origin = readOrigin({ kind: "program", programId: "mothlight", restore: { owned: true } }, isKnown);
  assert.equal(origin.kind, "program");
  assert.equal(resolveProgramIn(registry, "mothlight", noAccess).status, "locked");
  for (const file of ["src/lib/program-history.js", "src/lib/program-return.js", "src/hooks/useCloseProgram.js"]) {
    const source = read(file);
    assert.ok(!/canOpen|useProgramAccess|ownership/i.test(source.replace(/^\s*\/\/.*$/gm, "")), file);
  }
});
test("every in-app opening records an origin; the old in-memory article return is gone", () => {
  for (const file of [
    "src/components/sparetime/Desktop.jsx",
    "src/components/sparetime/programs/MoreProgramsProgram.jsx",
    "src/components/sparetime/programs/InternetProgram.jsx",
    "src/components/sparetime/programs/SignalRoomProgram.jsx",
  ]) assert.match(read(file), /state: openedFrom\(/, file);
  assert.ok(!existsSync(new URL("../src/lib/internet-return.js", import.meta.url)));
  assert.ok(!read("src/components/sparetime/programs/InternetProgram.jsx").includes("replace: true"));
});
test("future program inheritance: a new registered id is a valid origin with no extra code", () => {
  const withFalcon = (id) => isKnown(id) || id === "falcon";
  assert.equal(planClose(entry(openedFrom({ kind: "program", programId: "falcon" })), withFalcon).action, "back");
  assert.deepEqual(planClose(entry(openedFrom({ kind: "program", programId: "falcon" })), isKnown), { action: "desktop" });
});