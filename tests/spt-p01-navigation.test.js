import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isValidDestination, openedFrom, planClose } from "../src/lib/program-history.js";
import { createActivationGuard } from "../src/lib/program-activation.js";
import { resolveProgramIn } from "../src/lib/program-resolve.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const KNOWN = new Set(["internet", "more-programs", "signal-room", "mothlight", "notes"]);
const isKnown = (id) => KNOWN.has(id);
const fromInternet = { kind: "program", programId: "internet", restore: { stack: ["third-channel"] } };

test("P01 contract: every existing inter-program link is a valid destination", () => {
  assert.equal(isValidDestination("signal-room", fromInternet, isKnown), true);
  assert.equal(isValidDestination("mothlight", { kind: "program", programId: "more-programs" }, isKnown), true);
  assert.equal(isValidDestination("more-programs", { kind: "program", programId: "signal-room" }, isKnown), true);
  assert.equal(isValidDestination("notes", { kind: "desktop", focus: "notes", scrollY: 0 }, isKnown), true);
});
test("P01 contract: unknown or malformed destinations are refused before navigation", () => {
  for (const id of ["nope", "__proto__", "Notes", "../notes", "", 7, null, undefined, "a".repeat(41)]) {
    assert.equal(isValidDestination(id, fromInternet, isKnown), false, String(id));
  }
});
test("P01 contract: an invalid origin is refused, and a program never opens itself", () => {
  for (const origin of [null, {}, { kind: "program", programId: "removed" }, "internet"]) {
    assert.equal(isValidDestination("signal-room", origin, isKnown), false, JSON.stringify(origin));
  }
  assert.equal(isValidDestination("internet", fromInternet, isKnown), false);
});
test("P01 contract: a valid destination still goes through access checks", () => {
  assert.equal(isValidDestination("mothlight", { kind: "program", programId: "more-programs" }, isKnown), true);
  const noAccess = { checking: false, canOpen: () => false, isRestricted: () => true };
  assert.equal(resolveProgramIn({ mothlight: () => null }, "mothlight", noAccess).status, "locked");
});
test("P01 recovery: a burst of activations opens once; a failure never blocks the next opening", async () => {
  const activate = createActivationGuard(700);
  const opened = [];
  await Promise.all([activate(() => opened.push(1), 0), activate(() => opened.push(2), 10), activate(() => opened.push(3), 50)]);
  assert.deepEqual(opened, [1]);
  const recover = createActivationGuard(700);
  await assert.rejects(recover(() => Promise.reject(new Error("nav")), 0));
  assert.equal(await recover(() => {}, 800), true);
});
test("P01 connectivity: every program-to-program opener validates and is guarded", () => {
  for (const file of ["src/components/sparetime/programs/MoreProgramsProgram.jsx", "src/components/sparetime/programs/InternetProgram.jsx"]) {
    const source = read(file);
    assert.match(source, /isValidDestination\(/, file);
    assert.match(source, /useState\(createActivationGuard\)/, file);
  }
  assert.match(read("src/components/sparetime/programs/SignalRoomProgram.jsx"), /useState\(createActivationGuard\)/);
  assert.match(read("src/components/sparetime/Desktop.jsx"), /useState\(createActivationGuard\)/);
});
test("P01 inheritance: a newly registered program is a valid destination and returns contextually", () => {
  const withFalcon = (id) => isKnown(id) || id === "falcon";
  assert.equal(isValidDestination("falcon", fromInternet, withFalcon), true);
  assert.equal(planClose({ key: "k", ...openedFrom({ kind: "program", programId: "falcon" }) }, withFalcon).action, "back");
});