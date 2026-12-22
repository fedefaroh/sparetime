import test from "node:test";
import assert from "node:assert/strict";
import { AVAILABILITY, getProgramAvailability, isProgramLaunchable, isProgramListed, requiresInstallation } from "../src/lib/availability.js";
import { isAppStoreProgram } from "../src/lib/app-catalog.js";

test("availability defaults existing programs to public without changing their registry", () => {
  assert.deepEqual(getProgramAvailability("notes"), { state: AVAILABILITY.PUBLIC, listed: true, installable: false });
  assert.equal(isProgramListed("notes"), true);
  assert.equal(isProgramLaunchable("notes"), true);
  assert.equal(requiresInstallation("notes"), false);
});

test("Falcon is a private installable release while retaining its implementation", () => {
  assert.deepEqual(getProgramAvailability("falcon"), { state: AVAILABILITY.PRIVATE, listed: true, installable: true });
  assert.equal(isAppStoreProgram("falcon"), true);
  assert.equal(isProgramListed("falcon"), true);
  assert.equal(isProgramLaunchable("falcon"), true);
  assert.equal(requiresInstallation("falcon"), true);
});

test("unknown future programs remain public by default until configured", () => {
  assert.equal(isProgramListed("future-program"), true);
  assert.equal(isProgramLaunchable("future-program"), true);
});
