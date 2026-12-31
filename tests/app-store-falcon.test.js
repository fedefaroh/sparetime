import test from "node:test";
import assert from "node:assert/strict";
import { APP_STORE_IDS, APP_STORE_PROGRAMS, BUILT_IN_ID_SET } from "../src/lib/app-catalog.js";
import { existsSync } from "node:fs";
import { CATEGORIES, libraryPrograms, programEntry } from "../src/lib/machine.js";
import { APP_STORE_SECTIONS } from "../src/lib/app-catalog.js";
import { hasOpenAccess, requiresInstallation } from "../src/lib/availability.js";
import { PAID_IDS } from "../src/lib/paid-catalog.js";
import { MORE_PROGRAMS, RESERVED_PROGRAMS } from "../src/lib/programs.js";

const ids = (list) => list.map((program) => program.id);
const BUILT_INS = ids(RESERVED_PROGRAMS);
const OPTIONAL = APP_STORE_IDS.filter((id) => !BUILT_IN_ID_SET.has(id));

test("App Store catalog has the private-preview programs, every paid-catalog program and every built-in", () => {
  assert.deepEqual(APP_STORE_IDS.slice(0, 16), ["falcon", "hangman", "dice", "cards", "lamplight", "night-post", "music-box", "windowsill", "night-drive", "high-street", "blackout", "plot", "sports-ground", "chess", "roundhouse", "exchange"]);
  assert.deepEqual(OPTIONAL.slice(16).sort(), [...PAID_IDS, "bulletin", "sparetime-chat"].sort());
  assert.deepEqual([...BUILT_IN_ID_SET].sort(), [...BUILT_INS].sort());
  assert.equal(APP_STORE_PROGRAMS[0].name, "Falcon");
  assert.equal(APP_STORE_PROGRAMS[0].category, "play");
  assert.equal(APP_STORE_PROGRAMS[1].name, "Hangman");
  assert.equal(APP_STORE_PROGRAMS[2].name, "Dice");
  assert.equal(APP_STORE_PROGRAMS[15].name, "Sparetime Exchange");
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

test("the store is named App Store and keeps its stable id", () => {
  assert.deepEqual([MORE_PROGRAMS.id, MORE_PROGRAMS.name], ["more-programs", "App Store"]);
});

test("every store app has what its page needs, and sits in one store section", () => {
  assert.ok(APP_STORE_SECTIONS.every((id) => CATEGORIES[id]?.label));
  for (const program of APP_STORE_PROGRAMS) {
    assert.ok(program.name && program.blurb && program.note && program.details.length > 0, program.id);
    assert.ok(program.steps.length >= 2 && program.steps.length <= 3, `${program.id} says how in two or three steps`);
    const others = Object.entries(program.goesWith);
    assert.ok(others.length >= 1 && others.length <= 2, `${program.id} goes well with one or two apps`);
    for (const [other, reason] of others) assert.ok(other !== program.id && APP_STORE_IDS.includes(other) && reason, `${program.id} with ${other}`);
    assert.ok(APP_STORE_SECTIONS.includes(program.category), program.id);
    assert.equal(program.category, programEntry(program.id).category, `${program.id} category matches the library`);
    for (const file of [program.icon, program.cover, program.inside]) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  }
});

test("every released optional app appears once installed, for guests too, and hides when removed", () => {
  for (const id of OPTIONAL.filter((one) => !["sparetime-chat", "bulletin", "sports-ground", "high-street", "blackout", "plot"].includes(one))) {
    assert.ok(ids(libraryPrograms({ installed: new Set([id]) })).includes(id), id);
    assert.ok(!ids(libraryPrograms({ owned: new Set(PAID_IDS), installed: new Set() })).includes(id), id);
  }
});

test("the free release opens every paid-catalog program", () => {
  assert.deepEqual(APP_STORE_IDS.filter(hasOpenAccess).sort(), ["mothlight", "pattern-maker", "signal-room"]);
  assert.equal(hasOpenAccess("notes"), false);
  // The Third Channel article opens Signal Room without installing it.
  assert.deepEqual(OPTIONAL.filter((id) => !requiresInstallation(id)), ["signal-room"]);
});
