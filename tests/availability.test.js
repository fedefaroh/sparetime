import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AVAILABILITY, PROGRAM_AVAILABILITY, closedNote, getProgramAvailability, isProgramFound, isProgramKept, isProgramLaunchable, isProgramListed, requiresInstallation, stateAllows } from "../src/lib/availability.js";
import { checkAddress, isPreviewAddress } from "../src/lib/test-access.js";
import { APP_STORE_PROGRAMS, isAppStoreProgram } from "../src/lib/app-catalog.js";
import { PROGRAM_META } from "../src/lib/machine.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const PLACES = ["store", "page", "library", "open"];
const row = (state, builder) => PLACES.filter((what) => stateAllows(state, what, builder));

test("the five release states on the live site", () => {
  assert.deepEqual(Object.values(AVAILABILITY).sort(), ["disabled", "hidden", "preview", "private", "public"]);
  assert.deepEqual(row("public", false), PLACES);
  assert.deepEqual(row("preview", false), ["store", "page"]);
  assert.deepEqual(row("private", false), []);
  assert.deepEqual(row("disabled", false), ["page", "library"]);
  assert.deepEqual(row("hidden", false), []);
});

test("the development preview also opens private and preview programs, never disabled or hidden ones", () => {
  assert.deepEqual(row("public", true), PLACES);
  assert.deepEqual(row("preview", true), PLACES);
  assert.deepEqual(row("private", true), PLACES);
  assert.deepEqual(row("disabled", true), ["page", "library"]);
  assert.deepEqual(row("hidden", true), []);
});

test("a mistyped state shows nothing, and every program's state is a real one", () => {
  for (const builder of [true, false]) assert.deepEqual(row("pubilc", builder), []);
  const known = new Set(PROGRAM_META.map((meta) => meta.id));
  for (const [id, { state }] of Object.entries(PROGRAM_AVAILABILITY)) {
    assert.ok(known.has(id), id);
    assert.ok(Object.values(AVAILABILITY).includes(state), id);
  }
});

test("the App Store and Settings are always public: every closed program leads to one of them", () => {
  for (const id of ["more-programs", "settings"]) assert.equal(getProgramAvailability(id).state, AVAILABILITY.PUBLIC);
});

test("every App Store app is public but Video, which is put away, and Sparetime Chat, Bulletin, The Sports Ground, High Street, Blackout and Plot, which like the internal test window are not on the live site", () => {
  const building = ["sparetime-chat", "bulletin", "sports-ground", "high-street", "blackout", "plot"];
  for (const id of building) assert.ok(!isProgramFound(id) && !isProgramListed(id) && !isProgramLaunchable(id), id);
  for (const { id } of APP_STORE_PROGRAMS.filter((program) => !building.includes(program.id) && program.id !== "video")) {
    assert.ok(isProgramListed(id) && isProgramLaunchable(id), id);
    assert.equal(closedNote(id), null, id);
  }
  assert.equal(isProgramFound("window-test"), false);
  assert.equal(getProgramAvailability("video").state, AVAILABILITY.HIDDEN);
  for (const builder of [false, true]) for (const what of ["store", "page", "library", "open"]) assert.ok(!stateAllows("hidden", what, builder), what);
});

test("built-in programs need no installing; the other store apps do", () => {
  assert.deepEqual(getProgramAvailability("notes"), { state: AVAILABILITY.PUBLIC, installable: false });
  assert.equal(requiresInstallation("notes"), false);
  assert.equal(isAppStoreProgram("falcon"), true);
  assert.equal(requiresInstallation("falcon"), true);
  assert.equal(getProgramAvailability("toString").state, AVAILABILITY.PUBLIC, "inherited names are not rows");
});

test("a closed program is refused by the one resolver, not only left out of lists", () => {
  const registry = read("src/lib/program-registry.js");
  assert.match(registry, /isProgramFound\(programId\) \? result : \{ status: "unknown", programId \}/);
  const resolver = read("src/hooks/useProgramResolver.js");
  assert.match(resolver, /canOpen: \(id\) => isProgramLaunchable\(id\)/);
  assert.match(resolver, /isRestricted: \(id\) => !isProgramLaunchable\(id\)/);
});

test("only Base44's own preview addresses count as a preview", () => {
  for (const host of ["preview-sandbox--6b27376fd99197a1a9b9d0b2.base44.app", "preview--sparetime.base44.app"]) assert.ok(isPreviewAddress(host), host);
  for (const host of ["sparetime.base44.app", "sparetime-preview.base44.app", "base44.app", "preview-x.base44.app.example.com", "a.preview-x.base44.app", "preview-xbase44.app", "preview-x.example.com", "localhost", ""]) assert.ok(!isPreviewAddress(host), host);
});

test("a preview address opens private programs, never hidden ones; the live address changes nothing", () => {
  assert.equal(checkAddress("sparetime.base44.app"), false);
  assert.ok(!isProgramFound("bulletin"));
  assert.equal(checkAddress("preview--sparetime.base44.app"), true); // last: it stays on, as in a page
  assert.ok(isProgramListed("bulletin") && isProgramFound("bulletin") && isProgramKept("bulletin") && isProgramLaunchable("bulletin"));
  assert.ok(!isProgramFound("video"));
});
