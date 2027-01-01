// Getting ready to drive: two ways in, one screen, and nothing lost on the way there.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { WITH_FRIENDS } from "../src/lib/night-drive-friends.js";
import { leftText, leftWords, parseLeft } from "../src/lib/night-drive-nights.js";
import { buildCar, parsePlan } from "../src/lib/night-drive-garage.js";
import { ROADS, findRoad, milesRound, roadId } from "../src/lib/night-drive-roads.js";
import { parseDrives } from "../src/lib/night-drive-saved.js";
import { evenRows } from "../src/lib/even-rows.js";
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

test("Just Drive still has everything there was to choose, and Night Shift takes only the six", () => {
  for (const name of ["JustDrive", "WithFriends"]) assert.match(part(name), /<Ready\n? /, name);
  const just = part("JustDrive");
  for (const kept of ["CarGrid", "RoadGrid", "OwnRoads", "SkyChoices", "RuleChoices", "ShownChoice", "Keeping", "elsewhere(drives)", "onGarage", "onRoads", "Set off from", "The other way round", "onCarryOn", "Show all"]) assert.ok(just.includes(kept), kept);
  const shift = part("NightShift");
  assert.doesNotMatch(shift, /garage|built|onRoads|Locked/, "built cars and made roads stay in Just Drive");
});

test("the Garage has a place of its own in Just Drive, on the shelf and in tonight's list, and the sections lead to the rooms they belong to", () => {
  const just = part("JustDrive");
  assert.match(just, /\["garage", "Garage", .*onGarage\],/);
  assert.match(just, /label: "Garage", onClick: onGarage/);
  assert.match(just, /label: "Road Maker", onClick: onRoads/);
  assert.match(part("NightShift"), /\["times", "Times", .*onTimes/, "Night Shift always has the same three things on its shelf");
});

test("a row of keys always reaches both sides, whatever's in it", () => {
  const sets = [["Dusk", "Night", "The small hours", "First light"], ["Clear", "Rain", "Storm", "Fog", "Snow"], ["Empty", "A few cars", "Busy"], ["On", "Off"], ["One"], ["A", "B", "C", "D", "E", "F", "G"], ["The time stays", "It goes by slowly"]];
  for (const labels of sets) {
    const spans = evenRows(labels);
    assert.equal(spans.length, labels.length);
    let across = 0;
    for (const span of spans) {
      assert.ok(Number.isInteger(span) && across + span <= 12, `${labels}: ${spans}`);
      across = (across + span) % 12;
    }
    assert.equal(across, 0, `${labels}: the last row is whole`);
  }
});

test("the window shows the road itself, and never one that's been put away", () => {
  const picture = part("Picture");
  assert.match(picture, /useAround\(/);
  assert.match(picture, /if \(!world\) return;/);
  assert.match(picture, /failed/, "with the painted one if it can't be made");
  assert.match(read(`${FOLDER}/useAround.js`), /state\.of === round \? state : NONE/);
});

test("the grip, the gravity and the traffic only change once the car has stopped", () => {
  const drive = part("Drive");
  const rules = drive.indexOf('id: "rules"');
  assert.ok(rules > 0 && drive.lastIndexOf("paused", rules) > 0, "Rules is a key you only have once you've pulled over");
  assert.match(drive, /<RuleChoices/);
});

test("the new screens keep to Sparetime's look", () => {
  const all = readdirSync(new URL(`../${FOLDER}`, import.meta.url)).filter((name) => /^(Front|Ready|JustDrive|NightShift|JobHill|JobEnd|Times|WithFriends)\./.test(name)).map((name) => read(`${FOLDER}/${name}`)).join();
  assert.doesNotMatch(all, /[Ss]ound|border-2 |gradient|shadow|—/);
});
