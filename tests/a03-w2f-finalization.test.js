import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { desktopReturnOf, openedFrom, planClose, readEntryReturn, withReturn } from "../src/lib/program-history.js";
import { readInternetSnapshot } from "../src/lib/internet-snapshot.js";
import { resolveProgramIn } from "../src/lib/program-resolve.js";
import { createActivationGuard } from "../src/lib/program-activation.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const isKnown = (id) => ["notes", "internet", "more-programs", "signal-room"].includes(id);
// A desktop entry as TanStack stores it, then serialized as a refresh would.
const refresh = (state) => JSON.parse(JSON.stringify(state));

test("F01: the left entry keeps router keys and gains its return target", () => {
  const state = withReturn({ key: "k1", __TSR_index: 3 }, { focus: "notes", scrollY: 120 });
  assert.deepEqual(state, { key: "k1", __TSR_index: 3, sparetimeReturn: { focus: "notes", scrollY: 120 } });
});
test("F01: desktop return survives refresh and maps to the opening icon", () => {
  const state = refresh(withReturn({ key: "k1" }, { focus: "notes", scrollY: 120 }));
  assert.deepEqual(desktopReturnOf(readEntryReturn(state)), { id: "notes", scrollY: 120 });
});
test("F01: malformed desktop return falls back to the shell, never another icon", () => {
  assert.equal(desktopReturnOf(null), null);
  assert.deepEqual(desktopReturnOf({ focus: "../notes", scrollY: -5 }), { id: null, scrollY: 0 });
  assert.deepEqual(desktopReturnOf({ focus: 7, scrollY: "x" }), { id: null, scrollY: 0 });
});
test("F02: Internet article snapshot survives refresh on the left entry", () => {
  const pages = { "missing-noon": {}, "third-channel": {} };
  const restore = { stack: ["missing-noon", "third-channel"], query: "", positions: { "third-channel": 640 } };
  const snapshot = readInternetSnapshot(readEntryReturn(refresh(withReturn({ key: "i" }, restore))), pages);
  assert.deepEqual(snapshot.stack, ["missing-noon", "third-channel"]);
  assert.equal(snapshot.positions["third-channel"], 640);
});
test("entry return: missing, malformed or oversized is ignored", () => {
  for (const state of [undefined, null, {}, [], { sparetimeReturn: "x" }, { sparetimeReturn: [1] }]) {
    assert.equal(readEntryReturn(state), null);
  }
  assert.equal(readEntryReturn({ sparetimeReturn: { big: "a".repeat(5000) } }), null);
});
test("F03: an entry return never changes Close planning or the in-app mark", () => {
  const opened = openedFrom({ kind: "desktop", focus: "notes", scrollY: 0 });
  assert.deepEqual(planClose(withReturn(opened, { focus: "clock" }), isKnown), planClose(opened, isKnown));
  assert.equal(planClose(withReturn({ key: "a" }, { focus: "notes" }), isKnown).action, "desktop");
});
test("F03: rewriting the entry replaces the previous target, so it never goes stale", () => {
  const first = withReturn({ key: "d" }, { focus: "notes" });
  assert.deepEqual(readEntryReturn(withReturn(first, { focus: "clock" })), { focus: "clock" });
});
test("entry return is written only by replacing the current entry, never by pushing", () => {
  const source = read("src/lib/program-return.js");
  assert.match(source, /history\.replaceState\(/);
  assert.ok(!source.includes("pushState"));
});
test("every opening that records an origin also marks the entry it leaves", () => {
  for (const file of [
    "src/components/sparetime/Desktop.jsx",
    "src/components/sparetime/programs/MoreProgramsProgram.jsx",
    "src/components/sparetime/programs/InternetProgram.jsx",
  ]) assert.match(read(file), /markCurrentEntry\([\s\S]*state: openedFrom\(/, file);
});
test("history state is read for Internet and Signal Room only after hydration", () => {
  for (const file of ["src/components/sparetime/programs/InternetProgram.jsx", "src/components/sparetime/programs/SignalRoomProgram.jsx"]) {
    assert.match(read(file), /useHydrated\(\)/, file);
  }
});
test("access preserved: an entry return never resolves a program", () => {
  const noAccess = { checking: false, canOpen: () => false, isRestricted: () => true };
  readEntryReturn(withReturn({}, { programId: "mothlight", owned: true }));
  assert.equal(resolveProgramIn({ mothlight: () => null }, "mothlight", noAccess).status, "locked");
});
test("F04: Space keydown then keyup on one icon opens once", async () => {
  const activate = createActivationGuard();
  let opened = 0;
  await activate(() => { opened += 1; }, 1000); // keydown
  await activate(() => { opened += 1; }, 1120); // keyup
  assert.equal(opened, 1);
});
test("F04: held keys are ignored at the icon", () => {
  const source = read("src/components/sparetime/ProgramIcon.jsx");
  assert.match(source, /if \(!event\.repeat\) onOpen\(program\)/);
  assert.match(source, /event\.repeat && event\.key === "Enter"/);
});