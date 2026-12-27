// Getting ready to drive: two ways in, one screen, and nothing lost on the way there.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { WITH_FRIENDS } from "../src/lib/night-drive-friends.js";
import { leftText, leftWords, parseLeft } from "../src/lib/night-drive-nights.js";
import { buildCar, parsePlan } from "../src/lib/night-drive-garage.js";
import { ROADS, findRoad, milesRound, roadId } from "../src/lib/night-drive-roads.js";
import { parseDrives } from "../src/lib/night-drive-saved.js";
import { createTrip } from "../src/lib/night-drive-trip.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const FOLDER = "src/components/sparetime/nightdrive";
const part = (name) => read(`${FOLDER}/${name}.jsx`);
const USUAL = parseDrives(null);
const leftAt = (road, at, car = "wren") => parseLeft(leftText(createTrip({ mode: "free", road, car, at }), USUAL));

test("the drive you left is put in words that read properly anywhere on any road", () => {
  assert.equal(leftWords(leftAt("coast", 1100)), "You left the Wren on the coast road, at Lighthouse point.");
  assert.equal(leftWords(leftAt("coast", 1100), true), "You left the Wren at Lighthouse point.");
  const heron = buildCar({ id: 1, name: "The Heron", plan: parsePlan(null) });
  assert.match(leftWords(leftAt("town", 5, heron)), /^You left the Heron in the town, at the square\.$/);
  for (const { id } of ROADS) for (const back of [false, true]) {
    const way = roadId(id, back);
    for (let at = 0; at < findRoad(way).length; at += 40) assert.doesNotMatch(leftWords(leftAt(way, at)), /at (Above|By|Down|Into|Over|Under) |[a-z] The /, `${way} ${at}`);
  }
  assert.equal(milesRound(findRoad("hill")), "2.2");
});

test("Night Drive opens on two ways to drive, and With Friends is put away without losing anything", () => {
  assert.equal(WITH_FRIENDS, false);
  const front = part("Front");
  assert.match(front, /"Night Shift"/);
  assert.match(front, /"Just Drive"/);
  assert.match(front, /WITH_FRIENDS \?/);
  assert.ok(SAVED_DATA["night-drive"].keys.includes("sparetime.night-drive.match"), "a match under way is still saved and backed up");
});

test("both ways get ready on the same screen, and everything there was to choose is still there", () => {
  for (const name of ["JustDrive", "NightShift", "WithFriends"]) assert.match(part(name), /<Ready\n? /, name);
  const just = part("JustDrive");
  for (const kept of ["CarGrid", "RoadGrid", "OwnRoads", "SkyChoices", "RuleChoices", "ShownChoice", "Keeping", "elsewhere(drives)", "onGarage", "onRoads", "Set off from", "The other way round", "onCarryOn", "Show all"]) assert.ok(just.includes(kept), kept);
  const shift = part("NightShift");
  for (const kept of ["CarBars", "RoadGrid", "SkyChoices", "hasGhost", "PACERS", "onTimes"]) assert.ok(shift.includes(kept), kept);
  assert.doesNotMatch(shift, /garage|built|onRoads/i, "built cars and made roads stay in Just Drive");
});

test("the grip, the gravity and the traffic only change once the car has stopped", () => {
  assert.match(part("Drive"), /half === "rules" && driving\) pause\(\)/);
});

test("the new screens keep to Sparetime's look", () => {
  const all = readdirSync(new URL(`../${FOLDER}`, import.meta.url)).filter((name) => /^(Front|Ready|JustDrive|NightShift|WithFriends)\./.test(name)).map((name) => read(`${FOLDER}/${name}`)).join();
  assert.doesNotMatch(all, /[Ss]ound|border-2 |gradient|shadow|—/);
});
