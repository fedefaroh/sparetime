// Photographs from the Garage: any car, anywhere there is to stand it, kept as it was.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { MAX_FILE_BYTES } from "../src/lib/backup.js";
import { anyPlan, buildCar, parsePlan } from "../src/lib/night-drive-garage.js";
import { drawShot, takePrint } from "../src/lib/night-drive-develop.js";
import { Light } from "../src/lib/night-drive-light.js";
import { MOST_PRINTS, NIGHT_DRIVE_PRINTS_KEY, addPrint, pack, parsePrints, printFile, printWords, printsText, unpack } from "../src/lib/night-drive-prints.js";
import { findRoad } from "../src/lib/night-drive-roads.js";
import { FIRST_SHOT, FRAMES, LIGHTS, PLACES, REACHES, parseShot } from "../src/lib/night-drive-shoot.js";
import { TIMES, WEATHERS } from "../src/lib/night-drive-sky.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const heron = { name: "The Heron", plan: parsePlan({ shade: "silver" }) };
const car = buildCar({ id: 1, ...heron });
const drawn = (shot, more = {}, size = [160, 90]) => {
  const p = new Light(...size);
  const kept = drawShot(p, car, { ...FIRST_SHOT, ...shot }, more);
  assert.ok(p.level.every(Number.isFinite), JSON.stringify(shot));
  return { tones: p.tones().join(""), kept };
};

test("every place can be photographed in every light and under every sky, from as near, far, high and low as the camera goes", () => {
  for (const { id, road, at } of PLACES) {
    if (road) assert.ok(at < findRoad(road).length);
    for (const [light] of LIGHTS) for (const up of REACHES.up.slice(0, 2)) for (const near of REACHES.near.slice(0, 2)) drawn({ place: id, light, up, near, aside: near > 1 ? 0.3 : -0.3 });
    for (const time of TIMES) for (const weather of WEATHERS) drawn({ place: id, time: time.id, weather: weather.id });
  }
});

test("each place, light and turn of the car is a different picture, and the same one comes out the same twice", () => {
  assert.equal(new Set(PLACES.map(({ id }) => drawn({ place: id }).tones)).size, PLACES.length);
  for (const place of ["garage", "dark", "coast"]) {
    assert.equal(new Set(LIGHTS.map(([light]) => drawn({ place, light }).tones)).size, LIGHTS.length, place);
    assert.notEqual(drawn({ place, turn: 1 }).tones, drawn({ place, turn: 2 }).tones);
    assert.equal(drawn({ place, weather: "rain" }).tones, drawn({ place, weather: "rain" }).tones);
  }
});

test("the room is only drawn once while the car turns, and comes out no different", () => {
  const { kept } = drawn({ place: "garage", turn: 1 });
  assert.equal(drawn({ place: "garage", turn: 2 }, { kept }).tones, drawn({ place: "garage", turn: 2 }).tones);
});

test("a photograph is kept exactly, whatever happens to the car", async () => {
  for (const [frame, , width, height] of FRAMES) {
    const shot = { ...FIRST_SHOT, place: "coast", frame };
    const print = await takePrint(heron, shot, 1000);
    const p = new Light(width, height);
    drawShot(p, buildCar({ id: 0, ...heron }), shot);
    const [back] = parsePrints(printsText([print]));
    assert.deepEqual(back, print);
    assert.deepEqual(Buffer.from((await unpack(back)).tones), Buffer.from(p.tones()));
  }
  await assert.rejects(unpack({ picture: "AAAA", shot: FIRST_SHOT }));
  await assert.rejects(unpack({ picture: await pack(new Uint8Array(640 * 360).fill(200)), shot: FIRST_SHOT }));
});

test("a full set of photographs is small enough to keep, and is in backups", async () => {
  let prints = [];
  for (const [i, { id }] of PLACES.entries()) prints = addPrint(prints, await takePrint(heron, { ...FIRST_SHOT, place: id, weather: "snow" }, i + 1));
  assert.ok((printsText(prints).length / prints.length) * MOST_PRINTS < 1_700_000);
  assert.ok(MAX_FILE_BYTES > 5_000_000);
  assert.ok(SAVED_DATA["night-drive"].keys.includes(NIGHT_DRIVE_PRINTS_KEY));
});

test("there's room for so many, the latest first, and damage is left out", () => {
  let prints = [];
  for (let i = 1; i <= MOST_PRINTS + 3; i += 1) prints = addPrint(prints, { id: i, at: i, ...heron, shot: FIRST_SHOT, picture: "x" });
  assert.equal(prints.length, MOST_PRINTS);
  assert.equal(prints[0].id, MOST_PRINTS);
  for (const raw of [null, "", "{", "[]", '{"version":9,"photographs":[]}', '{"version":1,"photographs":[null,{"id":0},{"id":2,"at":2},{"id":3,"at":3,"picture":4}]}']) assert.deepEqual(parsePrints(raw), []);
  const [one] = parsePrints('{"version":1,"photographs":[{"id":2,"at":2,"picture":"x","shot":{"place":"moon","up":99,"near":"close"}}]}');
  assert.deepEqual(one.shot, { ...FIRST_SHOT, up: REACHES.up[1] });
  assert.deepEqual(parseShot(null), { ...FIRST_SHOT });
});

test("a photograph says where it was, and is named after the car", () => {
  assert.equal(printWords({ shot: { ...FIRST_SHOT, place: "coast", time: "dusk" } }), "Lighthouse point. Dusk, clear.");
  assert.equal(printWords({ shot: { ...FIRST_SHOT, place: "dark" } }), "Dark paper.");
  assert.equal(printFile({ name: "The Heron" }), "the-heron.png");
  assert.equal(printFile({ name: "日本" }), "night-drive.png");
});

test("any car can be photographed", () => {
  for (let i = 0; i < 40; i += 1) {
    const p = new Light(120, 80);
    drawShot(p, buildCar({ id: 1, name: "Any", plan: anyPlan() }), { ...FIRST_SHOT, place: PLACES[i % PLACES.length].id, turn: i * 0.7 });
    assert.ok(p.level.every(Number.isFinite));
  }
});

test("photographs are taken only in the Garage, and the new screens keep to Sparetime's look", () => {
  const folder = "src/components/sparetime/nightdrive";
  assert.doesNotMatch(read(`${folder}/Drive.jsx`), /[Pp]hoto|savePicture/);
  const all = readdirSync(new URL(`../${folder}`, import.meta.url)).filter((name) => /^(Garage|Workshop|Shoot|Photographs|Print|PartTiles|YourCars)\./.test(name));
  assert.equal(all.length, 7);
  for (const name of all) assert.doesNotMatch(read(`${folder}/${name}`), /[Ss]ound|border-2 |gradient|shadow|—|localStorage|fetch\(|[Bb]ulletin/, name);
});
