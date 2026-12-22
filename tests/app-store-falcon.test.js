import test from "node:test";
import assert from "node:assert/strict";
import { APP_STORE_IDS, APP_STORE_PROGRAMS } from "../src/lib/app-catalog.js";
import { libraryPrograms } from "../src/lib/machine.js";

const ids = (list) => list.map((program) => program.id);

test("App Store catalog has Falcon as an installable private-preview program", () => {
  assert.deepEqual(APP_STORE_IDS, ["falcon"]);
  assert.equal(APP_STORE_PROGRAMS[0].name, "Falcon");
  assert.equal(APP_STORE_PROGRAMS[0].category, "play");
});

test("Falcon stays hidden until installed, while built-in programs remain visible", () => {
  const before = ids(libraryPrograms({ installed: new Set() }));
  assert.ok(!before.includes("falcon"));
  assert.ok(before.includes("calendar"));
  assert.ok(before.includes("more-programs"));

  const after = ids(libraryPrograms({ installed: new Set(["falcon"]) }));
  assert.ok(after.includes("falcon"));
  assert.ok(after.includes("calendar"));
});

test("Falcon removal does not alter the registered program catalog", () => {
  assert.equal(APP_STORE_IDS.includes("falcon"), true);
  assert.deepEqual(ids(libraryPrograms({ installed: new Set() })).includes("falcon"), false);
});
