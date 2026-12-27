import test from "node:test";
import assert from "node:assert/strict";
import { step, createDrive } from "../src/lib/night-drive.js";
import { ROADS, SEG, along, findRoad, nameAt, roadId } from "../src/lib/night-drive-roads.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { Light } from "../src/lib/night-drive-light.js";
import { mastFrom } from "../src/lib/night-drive-mountain.js";
import { planTown } from "../src/lib/night-drive-town.js";
import { valleyOf } from "../src/lib/night-drive-valley.js";
import { paceRound } from "../src/lib/night-drive-pace.js";
import { TIMES, WEATHERS, airOf, worldOf } from "../src/lib/night-drive-sky.js";
import { buildCar, parsePlan } from "../src/lib/night-drive-garage.js";
import { bestOf, drivesText, parseDrives } from "../src/lib/night-drive-saved.js";
import { createTrip, stepTrip } from "../src/lib/night-drive-trip.js";
import { LONGEST_NIGHT_NAME, MOST_NIGHTS, carryOn, changeNight, elsewhere, keepNight, leftText, nightName, nightsText, parseLeft, parseNights, sameNight, tidyNightName } from "../src/lib/night-drive-nights.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const GO = { steer: 0, gas: 1, brake: 0, hand: false };
const USUAL = parseDrives(null);

test("the other way round is the same road: everything's where it was, on your other side", () => {
  for (const road of ROADS) {
    const back = findRoad(`${road.id}-back`);
    assert.equal(findRoad(`${road.id}-back`), back);
    assert.deepEqual([back.length, back.count, back.name, back.back], [road.length, road.count, road.name, true]);
    for (let metres = 0; metres < road.length; metres += 97) {
      const there = road.length - metres;
      assert.ok(Math.abs(along(back, back.bend, metres) + along(road, road.bend, there)) < 1e-6 && Math.abs(along(back, back.height, metres) - along(road, road.height, there)) < 1e-4, `${road.id} ${metres}`);
    }
    for (let i = 0; i < road.count; i += 1) {
      const was = (road.count - i) % road.count;
      assert.deepEqual([back.land[0][i], back.sea[1][i], back.beside[i], back.lamps[i]], [road.land[1][was], road.sea[0][road.count - 1 - i], road.beside[road.count - 1 - i], [0, 2, 1][road.lamps[was]]]);
      assert.deepEqual((back.landmarks[i] ?? []).map(({ kind, out }) => [kind, -out]), (road.landmarks[was] ?? []).map(({ kind, out }) => [kind, out]));
    }
    assert.equal(back.names[0][0], 0);
    assert.ok(back.about && back.about !== road.about, road.id);
    back.names.forEach(([from], i) => assert.ok(!i || from > back.names[i - 1][0], road.id));
    for (let metres = 2.5; metres < road.length; metres += SEG) assert.equal(nameAt(back, metres), nameAt(road, road.length - metres), `${road.id} ${metres}`);
    assert.equal(new Set(back.starts.map((at) => nameAt(back, at))).size, 4, `${road.id}: four different places to start`);
  }
  assert.deepEqual([findRoad("nowhere-back").id, findRoad("toString").id, findRoad().id], ["hill", "hill", "hill"]);
});

test("the town, the valleys and the mast stay where they are whichever way you come", () => {
  const [there, back] = ["town", "town-back"].map((id) => planTown(findRoad(id)));
  const { count } = findRoad("town");
  for (const side of [0, 1]) for (let i = 0; i < count; i += 1) {
    const [one, same] = [there[side][i], back[1 - side][count - 1 - i]];
    assert.deepEqual(same && [same.id, same.kind, same.eaves, same.shop, same.line], one && [one.id, one.kind, one.eaves, one.shop, one.line]);
    assert.equal(Boolean(back[side][i]), findRoad("town-back").beside[i] === "street", "a building behind every pavement");
    if (same) assert.ok(count - 1 - i >= same.from && count - 1 - i < same.from + same.bays);
  }
  for (const id of ["hill", "mast"]) {
    const [one, other] = [valleyOf(findRoad(id)), valleyOf(findRoad(`${id}-back`))];
    assert.equal(other.homes, one.homes);
    assert.deepEqual([other.x[10], other.z[10]], [one.x[one.x.length - 11], one.z[one.z.length - 11]]);
  }
  // Facing the other way from the same spot, the mast is as far off on the opposite side.
  const [mast, mastBack] = [findRoad("mast"), findRoad("mast-back")];
  for (const at of [600, 1200, 2000, 3000]) {
    const [i, was] = [at / SEG, mast.count - at / SEG];
    const ahead = mastFrom(mast, { start: at, across: 0, facing: mast.heading[i] });
    const behind = mastFrom(mastBack, { start: mast.length - at, across: 0, facing: mastBack.heading[was] });
    assert.ok(Math.hypot(ahead[0] + behind[0], ahead[1] + behind[1]) < 1, `${at}: ${ahead} ${behind}`);
  }
});

test("every road can be driven and drawn the other way, in about the same time", () => {
  const picture = new Light(120, 68);
  for (const { id } of ROADS) {
    for (const weather of ["clear", "snow"]) {
      const [usual, other] = [id, `${id}-back`].map((road) => paceRound(road, "wren", worldOf(weather), 0.5));
      assert.ok(Math.abs(usual.time - other.time) < 4000, `${id} ${weather}: ${usual.time} ${other.time}`);
    }
    const back = findRoad(`${id}-back`);
    for (let at = 0, n = 0; at < back.length; at += 131, n += 1) {
      const drive = Object.assign(createDrive(back.id, "cab", at), { moved: true, ahead: 20, ticks: at });
      const camera = { ...createCamera(), air: airOf(TIMES[n % 4].id, WEATHERS[n % 5].id) };
      follow(camera, drive, true);
      drawDrive(picture, drive, camera, { view: ["behind", "bonnet", "inside"][n % 3] });
      assert.ok(picture.level.every(Number.isFinite), `${id} ${at}`);
    }
  }
});

test("only Just Drive goes the other way: nobody's best times can", () => {
  const set = parseDrives(drivesText({ ...USUAL, road: "coast", back: true, start: 2 }));
  assert.deepEqual([set.road, set.back, set.start], ["coast", true, 2]);
  assert.deepEqual([USUAL.back, USUAL.start, parseDrives('{"version":3,"back":7,"start":9}').start], [false, 0, 0]);
  const cheat = parseDrives('{"version":3,"road":"coast-back","best":{"coast-back/wren/rain":{"time":99999}}}');
  assert.deepEqual([cheat.road, cheat.best, bestOf(cheat, "coast-back", "wren", "rain")], ["hill", {}, null]);
});

test("a night is kept whole, named for where and when, and there's room for twelve", () => {
  const tonight = { ...USUAL, road: "coast", back: true, start: 0, time: "dusk", weather: "rain", built: 3, rules: { ...USUAL.rules, gravity: "moon" } };
  assert.equal(nightName(tonight), "The harbour at dusk, in rain");
  let nights = keepNight([], tonight);
  assert.deepEqual(sameNight(nights, tonight), nights[0]);
  assert.equal(sameNight(nights, { ...tonight, back: false }), null);
  assert.equal("players" in nights[0] || "best" in nights[0], false, "nothing else about you is in it");
  assert.deepEqual(parseNights(nightsText(nights)), nights);
  nights = changeNight(nights, 1, { name: tidyNightName("  Home   by the sea ") });
  assert.equal(nights[0].name, "Home by the sea");
  assert.equal(tidyNightName("x".repeat(90)).length, LONGEST_NIGHT_NAME);
  for (let i = 0; i < 20; i += 1) nights = keepNight(nights, { ...USUAL, start: i % 4 });
  assert.deepEqual([nights.length, new Set(nights.map(({ id }) => id)).size, nights.at(-1).name], [MOST_NIGHTS, MOST_NIGHTS, "Home by the sea"], "a full list never pushes one out");
  assert.equal(new Set(ROADS.flatMap(({ id }) => [0, 1, 2, 3].map((start) => nightName({ ...USUAL, road: id, start })))).size, 24);
  for (const bad of [null, "{", "7", '{"version":2,"nights":[]}', '{"version":1,"nights":[null,{"id":1,"road":"moon","time":"dusk","weather":"rain","car":"wren"},{"id":2,"road":"hill","time":"dusk","weather":"rain","car":"toString"}]}']) assert.deepEqual(parseNights(bad), [], `${bad}`);
});

test("somewhere else is another road, and leaves your car and rules alone", () => {
  let seed = 0;
  const chance = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 200; i += 1) {
    const part = elsewhere({ road: "town" }, chance);
    assert.deepEqual(Object.keys(part), ["own", "road", "back", "start", "time", "weather"]);
    assert.ok(part.road !== "town" && [0, 1, 2, 3].includes(part.start) && parseDrives(drivesText({ ...USUAL, ...part })).weather === part.weather);
  }
});

test("a drive you left waits where you were, in the car as it was", () => {
  const plan = { id: 1, name: "The Test", plan: parsePlan({}) };
  for (const [car, back] of [["badger", false], [buildCar(plan), true]]) {
    const trip = createTrip({ mode: "free", road: roadId("coast", back), car, at: 700, weather: "fog", rules: { ...USUAL.rules, grip: "ice" } });
    for (let i = 0; i < 400; i += 1) stepTrip(trip, GO);
    trip.drive.lamps = [false, true];
    trip.hour = 1.25;
    const left = parseLeft(leftText(trip, { time: "dawn", weather: "fog", rules: { ...USUAL.rules, grip: "ice" } }));
    assert.equal(left.hour, 1.25);
    assert.deepEqual([left.road, left.back, left.time, left.weather, left.rules.grip, left.built?.plan], ["coast", back, "dawn", "fog", "ice", back ? plan.plan : undefined]);
    const { drive, hour } = carryOn(left);
    assert.equal(hour, 1.25, "as late as it was");
    assert.deepEqual([drive.at, drive.across, drive.travelled, drive.lamps, drive.ahead, drive.moved], [trip.drive.at, trip.drive.across, trip.drive.travelled, [false, true], 0, false]);
    assert.equal(drive.road, trip.drive.road);
    for (let i = 0; i < 120; i += 1) step(drive, GO);
    assert.ok(drive.travelled > trip.drive.travelled + 3, "and off you go");
  }
  const early = leftText(createTrip({ mode: "free", road: "town", car: "wren", time: "late" }), { ...USUAL, time: "late" });
  assert.deepEqual([/"hour":2,/.test(early), ...[early.replace('"hour":2,', ""), early.replace('"hour":2', '"hour":9')].map((raw) => parseLeft(raw).hour)], [true, 2, 2], "a drive left before hours were kept, or a damaged one, is at the hour you chose");
  const once = createTrip({ mode: "free", road: "town", car: "wren", at: 100, weather: "clear" });
  once.drive.at = 1624 * 2 + 50;
  assert.equal(parseLeft(leftText(once, USUAL)).at, 50, "however many times round");
  for (const bad of [null, "{", "7", '{"version":1,"road":"hill"}', leftText(once, USUAL).replace('"at":50', '"at":99999'), leftText(once, USUAL).replace('"at":50', '"at":"x"')]) assert.equal(parseLeft(bad), null, `${bad}`);
  for (const key of ["nights", "left"]) assert.ok(SAVED_DATA["night-drive"].keys.includes(`sparetime.night-drive.${key}`), key);
});
