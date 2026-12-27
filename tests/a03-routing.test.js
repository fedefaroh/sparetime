import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { MORE_PROGRAMS, RESERVED_PROGRAMS, SETTINGS_PROGRAM, TEST_ACCESS_PROGRAMS, TEST_PROGRAM } from "../src/lib/programs.js";
import { PAID_PROGRAMS } from "../src/lib/paid-catalog.js";
import { resolveProgramIn } from "../src/lib/program-resolve.js";
import { createActivationGuard } from "../src/lib/program-activation.js";
import { OPENED_IN_APP, wasOpenedInApp } from "../src/lib/program-history.js";

// The registry imports JSX components, so read its entries from source.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const registrySource = read("src/lib/program-registry.js");
const imports = Object.fromEntries(
  [...registrySource.matchAll(/^const (\w+) = lazyProgram\(\(\) => import\("@\/(components\/sparetime\/programs\/\w+)"\)\);$/gm)].map((m) => [m[1], m[2]]),
);
const block = registrySource.match(/PROGRAM_COMPONENTS = \{([\s\S]*?)\};/)[1];
const entries = [...block.matchAll(/^\s*"?([a-z0-9-]+)"?:\s*(\w+),\s*$/gm)].map((m) => [m[1], m[2]]);
const registryIds = entries.map(([id]) => id);
const desktopCatalog = [...RESERVED_PROGRAMS, MORE_PROGRAMS, SETTINGS_PROGRAM, ...TEST_ACCESS_PROGRAMS, TEST_PROGRAM];

test("registry has 26 programs with unique ids", () => {
  assert.equal(entries.length, 26);
  assert.equal(new Set(registryIds).size, 26);
});
test("every registry entry maps to an existing program component file", () => {
  for (const [id, name] of entries) {
    assert.ok(imports[name], `${id}: ${name} is not fetched by the registry`);
    assert.ok(existsSync(new URL(`../src/${imports[name]}.jsx`, import.meta.url)), `${id}: component file missing`);
  }
});
test("every desktop catalog entry resolves to a registry entry", () => {
  for (const program of desktopCatalog) assert.ok(registryIds.includes(program.id), `${program.id} missing from registry`);
});
test("every paid catalog entry resolves to a registry entry", () => {
  for (const program of PAID_PROGRAMS) assert.ok(registryIds.includes(program.id), `${program.id} missing from registry`);
});
test("desktop catalog ids are unique", () => {
  const ids = desktopCatalog.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});
test("test-access entries carry the paid catalog name and icon", () => {
  for (const program of TEST_ACCESS_PROGRAMS) {
    const paid = PAID_PROGRAMS.find((p) => p.id === program.id);
    assert.deepEqual({ name: program.name, icon: program.icon }, { name: paid.name, icon: paid.icon });
  }
});
test("desktop icons never import or open program components directly", () => {
  for (const file of ["src/components/sparetime/Desktop.jsx", "src/components/sparetime/ProgramIcon.jsx"]) {
    const source = read(file);
    assert.ok(!source.includes("components/sparetime/programs/"), file);
    assert.ok(!source.includes("PROGRAM_COMPONENTS"), file);
  }
});

const Free = () => null;
const Paid = () => null;
const registry = { notes: Free, mothlight: Paid };
const access = (overrides) => ({ checking: false, canOpen: () => false, isRestricted: (id) => id === "mothlight", ...overrides });

test("resolver: free program resolves with its component", () => {
  assert.deepEqual(resolveProgramIn(registry, "notes", access()), { status: "resolved", programId: "notes", component: Free });
});
test("resolver: unknown and malformed ids are unknown", () => {
  for (const id of ["nope", "", "Notes", "../notes", "notes/", "__proto__", "constructor", "toString", "a".repeat(41), null, undefined, 7]) {
    assert.equal(resolveProgramIn(registry, id, access()).status, "unknown", String(id));
  }
});
test("resolver: restricted program is locked and pending while access is checked", () => {
  assert.deepEqual(resolveProgramIn(registry, "mothlight", access({ checking: true, canOpen: () => true })), { status: "locked", programId: "mothlight", pending: true });
});
test("resolver: restricted program without access is locked", () => {
  assert.deepEqual(resolveProgramIn(registry, "mothlight", access()), { status: "locked", programId: "mothlight", pending: false });
});
test("resolver: restricted program with access resolves", () => {
  assert.equal(resolveProgramIn(registry, "mothlight", access({ canOpen: () => true })).component, Paid);
});
test("resolver: identity-only check never grants access, it only confirms the id", () => {
  assert.equal(resolveProgramIn(registry, "mothlight").status, "resolved");
  assert.equal(resolveProgramIn(registry, "missing").status, "unknown");
});

test("activation guard: simultaneous activations produce one action", async () => {
  const activate = createActivationGuard();
  let runs = 0;
  const action = () => new Promise((done) => setTimeout(() => { runs += 1; done(); }, 5));
  const results = await Promise.all([activate(action, 1000), activate(action, 1001), activate(action, 1002)]);
  assert.deepEqual(results, [true, false, false]);
  assert.equal(runs, 1);
});
test("activation guard: repeat within cooldown is ignored after the first settles", async () => {
  const activate = createActivationGuard(700);
  let runs = 0;
  await activate(() => { runs += 1; }, 0);
  assert.equal(await activate(() => { runs += 1; }, 699), false);
  assert.equal(await activate(() => { runs += 1; }, 700), true);
  assert.equal(runs, 2);
});
test("history mark: only an entry Sparetime opened steps back on close", () => {
  assert.equal(wasOpenedInApp({ ...OPENED_IN_APP, key: "a", __TSR_index: 2 }), true);
  for (const state of [undefined, null, {}, { key: "a" }, { sparetimeOpenedInApp: "true" }]) assert.equal(wasOpenedInApp(state), false);
});
test("every in-app program opening marks its history entry", () => {
  for (const file of ["src/components/sparetime/Desktop.jsx", "src/components/sparetime/programs/MoreProgramsProgram.jsx"]) {
    // A03-W2: the mark now carries its origin (openedFrom spreads OPENED_IN_APP).
    assert.match(read(file), /programId[^)]*state: openedFrom\(/, file);
  }
  assert.ok(!read("src/hooks/useCloseProgram.js").includes("wasOpenedFromDesktop"));
});
test("resolver: a registry entry added later inherits resolution without route changes", () => {
  const future = () => null;
  assert.equal(resolveProgramIn({ ...registry, falcon: future }, "falcon", access()).component, future);
});
test("activation guard: a different destination after the cooldown opens normally", async () => {
  const activate = createActivationGuard(700);
  const opened = [];
  await activate(() => opened.push("notes"), 0);
  await activate(() => opened.push("clock"), 750);
  assert.deepEqual(opened, ["notes", "clock"]);
});
test("activation guard: a failed navigation releases the guard", async () => {
  const activate = createActivationGuard(0);
  await assert.rejects(activate(() => Promise.reject(new Error("nav")), 0));
  assert.equal(await activate(() => {}, 1), true);
});
