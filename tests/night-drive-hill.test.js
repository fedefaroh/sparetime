import test from "node:test";
import assert from "node:assert/strict";
import { CAR_LIST, KNOCK, createDrive, feelOf, speedOf, step } from "../src/lib/night-drive.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { buildCar, parsePlan } from "../src/lib/night-drive-garage.js";
import { Light } from "../src/lib/night-drive-light.js";
import { carryOn, leftText, parseLeft } from "../src/lib/night-drive-nights.js";
import { TEMPLATES, copyOf, roadOf } from "../src/lib/night-drive-maker.js";
import { driveLike } from "../src/lib/night-drive-pace.js";
import { HALF_ROAD, ROADS, SEG, VERGE, edgeAt, findRoad, inBay, markerAt, nameAt, postOf } from "../src/lib/night-drive-roads.js";
import { parseDrives } from "../src/lib/night-drive-saved.js";
import { airOf, worldOf } from "../src/lib/night-drive-sky.js";
import { createTrip, stepTrip } from "../src/lib/night-drive-trip.js";

const [HILL] = ROADS;
const BACK = findRoad("hill-back");
const REST = { steer: 0, gas: 0, brake: 0, hand: false };
const RULES = { ...parseDrives(null).rules, traffic: "none" };
const there = (at) => (HILL.length - at) % HILL.length;
const out = (at, more = {}, trip = {}) => {
  const made = createTrip({ mode: "free", road: "hill", car: "wren", at, weather: "clear", rules: RULES, ...trip });
  Object.assign(made.drive, { moved: true }, more);
  return made;
};
const hold = (trip, seconds, input) => {
  for (let i = 0; i < seconds * 60; i += 1) stepTrip(trip, { ...REST, ...input });
};

test("the hill has places to pull off, both ways round", () => {
  for (const road of [HILL, BACK]) {
    const opens = [0, 1].flatMap((which) => [...road.wide[which]].flatMap((wide, i) => (wide > 3 && !road.grassy[which][i] ? [[which, i]] : [])));
    for (const [which, i] of opens) {
      assert.ok(Math.abs(road.land[which][i]) < 0.2, `level at ${i * SEG}`);
      assert.equal(markerAt(road, i, which ? 1 : -1) === "post", false);
    }
    const places = new Set(opens.map(([, i]) => nameAt(road, i * SEG)));
    for (const name of ["Farm lane", "The top, by the stones", "The farm walls", "Chapel bend"]) assert.ok(places.has(name), `${road.id}: ${name}`);
    assert.equal(road.solid.length, 1);
  }
  assert.equal(HILL.solid[0].at, there(BACK.solid[0].at));
  assert.equal(HILL.solid[0].out, -BACK.solid[0].out);
  for (let i = 0; i < HILL.count; i += 1) assert.equal(HILL.wide[1][i], BACK.wide[0][(HILL.count - i) % HILL.count]);
});

test("you can pull into the lookout and stop, and what stands there is solid", () => {
  const drive = Object.assign(createDrive("hill", "wren", 1626, worldOf("clear")), { moved: true, across: 9.4, ahead: 5 });
  for (let i = 0; i < 240; i += 1) step(drive, { ...REST, gas: 1 });
  const [bench] = HILL.solid;
  assert.ok(drive.at < bench.at && drive.at > 1630, `${drive.at}`);
  assert.equal(drive.surface, "gravel");
  assert.ok(inBay(HILL, 1636, 9.4) && !inBay(HILL, 1636, -9.4) && !inBay(HILL, 1500, 6));
  assert.ok(edgeAt(HILL, 1636, 1) > 12 && edgeAt(HILL, 2600, 1) === HALF_ROAD + VERGE);
  // It backs out again.
  for (let i = 0; i < 180; i += 1) step(drive, { ...REST, brake: 1, steer: -1 });
  assert.ok(drive.at < bench.at - 5, `${drive.at}`);
});

test("stopped, Down and a direction turns you round, past the same places", () => {
  for (const steer of [-1, 1]) for (const car of ["wren", "parcel"]) {
    const trip = out(1540, {}, { car });
    hold(trip, 0.1, {});
    hold(trip, 2.6, { brake: 1, steer });
    const { drive } = trip;
    assert.deepEqual([drive.road, drive.turn], ["hill-back", null], `${steer} ${car}`);
    assert.ok(Math.abs(drive.at - there(1540)) < 12 && drive.across > 0.5 && drive.across < 3 && Math.abs(drive.facing) < 0.3, `${drive.at} ${drive.across}`);
    assert.equal(nameAt(BACK, drive.at), nameAt(HILL, 1540));
    // Round again, and it's the road you started on.
    hold(trip, 1.5, { brake: 1 });
    Object.assign(drive, { ahead: 0, side: 0 });
    hold(trip, 0.1, {});
    hold(trip, 2.6, { brake: 1, steer });
    assert.equal(drive.road, "hill");
  }
});

test("it never turns by itself: not braking into a bend, not on the verge, and not in Night Shift", () => {
  const braked = out(1540, { ahead: 12 });
  hold(braked, 2.5, { brake: 1, steer: 1 });
  assert.deepEqual([braked.drive.road, braked.drive.turn], ["hill", null], "both held before it stopped");
  const verge = out(1540, { across: -6 });
  hold(verge, 0.1, {});
  hold(verge, 1, { brake: 1, steer: 1 });
  assert.deepEqual([verge.drive.road, verge.drive.turn], ["hill", null]);
  assert.ok(verge.drive.ahead < -1, "it backs away from the edge as it always did");
  for (const [mode, road] of [["clock", "coast"], ["clock", "hill"], ["friends", "hill"]]) {
    const trip = out(300, {}, { mode, road });
    hold(trip, 0.1, {});
    hold(trip, 3, { brake: 1, steer: 1 });
    assert.deepEqual([trip.drive.road, trip.drive.turn], [road, null], mode);
  }
});

test("turning round keeps the other cars where they are, and a drive left afterwards is still going that way", () => {
  const trip = out(1540, {}, { rules: { ...RULES, traffic: "busy" } });
  const before = trip.traffic.map(({ place, across, way }) => [place, across, way]);
  hold(trip, 0.1, {});
  hold(trip, 2.6, { brake: 1, steer: 1 });
  assert.equal(trip.drive.road, "hill-back");
  trip.traffic.forEach(({ place, across, way }, i) => {
    const moved = Math.abs((((place - there(before[i][0])) % HILL.length) + HILL.length * 1.5) % HILL.length - HILL.length / 2);
    assert.ok(moved < 80 && across === -before[i][1] && way === -before[i][2], `${i}: ${moved}`);
  });
  const left = parseLeft(leftText(trip, parseDrives(null)));
  assert.deepEqual([left.back, carryOn(left).drive.road], [true, "hill-back"]);
});

test("a turn can be drawn at every moment, goes dark in the middle, and holds still with reduced motion", () => {
  for (const view of ["behind", "bonnet", "inside"]) for (const still of [false, true]) {
    const trip = out(1540);
    const camera = { ...createCamera(), air: airOf("night", "clear") };
    const picture = new Light(160, 90);
    const lights = [];
    hold(trip, 0.1, {});
    for (let i = 0; i < 170; i += 1) {
      stepTrip(trip, { ...REST, brake: i < 80 ? 1 : 0, steer: i < 80 ? 1 : 0 });
      follow(camera, trip.drive, still);
      drawDrive(picture, trip.drive, camera, { view, still });
      assert.ok(picture.level.every(Number.isFinite), `${view} ${i}`);
      lights.push(picture.level.reduce((sum, value) => sum + value, 0));
    }
    assert.equal(trip.drive.road, "hill-back");
    assert.equal(Math.min(...lights), 0);
    assert.ok(lights.at(-1) > lights[0] * 0.5);
  }
});

test("posts go down, stay down whichever way you come, and cost a little", () => {
  const i = [...Array(HILL.count).keys()].find((n) => n > 250 && Math.abs(HILL.bend[n]) < 0.001 && Math.abs(HILL.land[0][n]) < 0.1 && markerAt(HILL, n, -1) === "post");
  const drive = Object.assign(createDrive("hill", "wren", i * SEG - 3, worldOf("clear")), { moved: true, across: -(HALF_ROAD + 1.6), ahead: 20 });
  for (let k = 0; k < 24; k += 1) step(drive, REST);
  assert.deepEqual(drive.fallen, [postOf(HILL, i, -1)]);
  assert.ok(drive.ahead > 16 && drive.lamps.every(Boolean));
  const mirrored = (HILL.count - i) % HILL.count;
  assert.deepEqual([markerAt(BACK, mirrored, 1), postOf(BACK, mirrored, 1)], ["post", drive.fallen[0]]);
});

test("steel lets you slide along it, and stone doesn't", () => {
  // The same car, at the same angle, into each, and then steered off it.
  const meet = (at, side) => {
    const drive = Object.assign(createDrive("hill", "wren", at, worldOf("clear")), { moved: true, across: side * (HALF_ROAD + 0.9), facing: side * 0.4, ahead: 22 });
    for (let i = 0; i < 90; i += 1) step(drive, { ...REST, gas: 1, steer: i > 20 && Math.abs(drive.across) > HALF_ROAD + 0.2 ? -side : 0 });
    return speedOf(drive);
  };
  const [rail, stone] = [meet(800, -1), meet(800, 1)];
  assert.ok(HILL.land[0][200] < -0.9 && HILL.land[1][200] > 0.9);
  assert.ok(rail > stone + 1.5, `${rail} ${stone}`);
});

test("six cars answer the same key in their own way, and a built one from its parts", () => {
  const moves = (car) => {
    const drive = Object.assign(createDrive("hill", car, 1500, worldOf("clear")), { moved: true, across: 0, ahead: 22 });
    for (let i = 0; i < 30; i += 1) step(drive, { ...REST, steer: 1, gas: 0.4 });
    return drive.across;
  };
  const by = Object.fromEntries(CAR_LIST.map(({ id }) => [id, moves(id)]));
  const order = Object.keys(by).sort((a, b) => by[b] - by[a]);
  assert.equal(order[0], "magpie");
  assert.deepEqual(new Set(order.slice(-2)), new Set(["alderman", "parcel"]));
  assert.ok(by.magpie > by.alderman * 1.4, JSON.stringify(by));
  const car = (part) => buildCar({ id: 1, name: "x", plan: parsePlan(part) });
  const [low, tall] = [car({ shape: "coupe", height: "low", tyres: "wide" }), car({ shape: "van", height: "stilts", tyres: "truck" })];
  assert.ok(moves(low) > moves(tall) + 0.1, `${moves(low)} ${moves(tall)}`);
  assert.ok(feelOf(tall)[2] > feelOf(low)[2] + 0.5);
  for (const one of [low, tall]) assert.ok(feelOf(one).every((value) => value > 0.3 && value < 6));
});

test("someone careful gets round the hill clean in any car, either way, but nobody gets round by holding Up", () => {
  const round = (road, car, weather, input) => {
    const drive = createDrive(road, car, 0, worldOf(weather));
    let [knocks, quiet] = [0, 0];
    for (let i = 0; i < 60 * 260; i += 1) {
      const done = step(drive, input(drive));
      quiet -= 1;
      if (drive.knock > KNOCK && quiet <= 0) [knocks, quiet] = [knocks + 1, 30];
      if (done) return { knocks, time: drive.last };
    }
    return { knocks, time: Infinity };
  };
  // On or off, a tenth of a second late.
  const keys = () => {
    const late = [];
    return (drive) => {
      late.push(driveLike(drive, 0.5));
      const now = late.length > 6 ? late.shift() : late[0];
      return { ...now, steer: Math.abs(now.steer) < 0.3 ? 0 : Math.sign(now.steer) };
    };
  };
  for (const { id } of CAR_LIST) for (const [road, weather] of [["hill", "clear"], ["hill", "snow"], ["hill-back", "rain"]]) {
    const { knocks, time } = round(road, id, weather, keys());
    assert.ok(knocks === 0 && time < 200_000, `${road} ${id} ${weather}: ${knocks} ${time}`);
  }
  const held = round("hill", "wren", "clear", () => ({ ...REST, gas: 1 }));
  assert.ok(held.time > 185_000 && held.knocks > 20, `${held.time} ${held.knocks}`);
});

test("turn into a bend at a speed the tyres can hold and the car comes round, and steering away brings it off the edge", () => {
  for (const { id, half, grip } of CAR_LIST) {
    // Quick for the bend, already near the outside, with the key held into it.
    const wide = Object.assign(createDrive("hill", id, 1140, worldOf("clear")), { moved: true, across: -2, ahead: Math.sqrt((grip * 9.8 * 0.6) / 0.0091) });
    let most = 0;
    for (let i = 0; i < 90; i += 1) {
      step(wide, { ...REST, steer: 1, gas: 1 });
      most = Math.max(most, -wide.across);
    }
    assert.ok(most < HALF_ROAD + VERGE - half - 0.1 && wide.across > -most + 0.3, `${id} went ${most} wide, ${wide.across}`);
    // Against the outside of each hairpin, steering away.
    for (const [at, steer] of [[712, 1], [897, -1]]) {
      const drive = Object.assign(createDrive("hill", id, at, worldOf("clear")), { moved: true, across: -steer * (HALF_ROAD + VERGE - 0.05 - half), facing: -steer * 0.05, ahead: 12 });
      let steps = 0;
      while (steps < 400 && drive.across * steer < half - (HALF_ROAD + 1.6)) {
        step(drive, { ...REST, steer, gas: 0.6 });
        steps += 1;
      }
      assert.ok(steps < 120, `${id} took ${steps / 60} s to leave the edge at ${at}`);
    }
  }
});

test("nothing on the road says where to drive: it's as light down the lanes as between them", () => {
  for (const road of ["hill", "coast", "town", "forest"]) for (const weather of ["clear", "snow"]) {
    const picture = new Light(640, 360);
    const drive = Object.assign(createDrive(road, "wren", { hill: 1540, coast: 1440, town: 60 }[road]), { moved: true, across: 0 });
    const camera = { ...createCamera(), air: airOf("dawn", weather) };
    for (let i = 0; i < 60; i += 1) follow(camera, drive, true);
    drive.lamps = [false, false];
    drawDrive(picture, drive, camera, { view: "bonnet", still: true, shown: "nothing" });
    // A strip of road well in front, between the middle line and the edge, in eight pieces.
    const pieces = Array.from({ length: 8 }, () => [0, 0]);
    for (let y = 196; y < 214; y += 1) {
      const metre = ((y - 139) / 1.5) * 1.02;
      for (let x = 0; x < 640; x += 1) {
        const m = (x - 320) / metre;
        const which = Math.floor((m - 0.6) / 0.4);
        if (which >= 0 && which < 8) pieces[which] = [pieces[which][0] + picture.level[y * 640 + x], pieces[which][1] + 1];
      }
    }
    const tones = pieces.map(([sum, count]) => sum / count);
    // A street lamp can light one side more, but no strip stands out from the road on both sides of it.
    for (let k = 1; k < 6; k += 1) assert.ok(Math.abs(tones[k] - (tones[k - 1] + tones[k + 1]) / 2) < 0.03, `${road} ${weather}: ${tones.map((tone) => tone.toFixed(3))}`);
  }
});

const EACH_WAY = ROADS.flatMap(({ id }) => [findRoad(id), findRoad(`${id}-back`)]);

test("you can turn round on every road, and on one you've made", () => {
  const mine = roadOf({ name: "Mine", plan: TEMPLATES.find(({ id }) => id === "sea").plan() }).id;
  for (const road of [...EACH_WAY, findRoad(mine), findRoad(`${mine}-back`)]) {
    const trip = out(300, {}, { road: road.id });
    hold(trip, 0.1, {});
    hold(trip, 2.6, { brake: 1, steer: 1 });
    assert.equal(trip.drive.road, road.back ? road.from.id : `${road.id}-back`);
  }
});

test("places to pull off are level and clear of the bends' boards, and the town, the airfield and the straight road have none", () => {
  for (const road of EACH_WAY.filter(({ id }) => !id.startsWith("hill"))) {
    let widest = 0;
    for (const which of [0, 1]) for (let i = 0; i < road.count; i += 1) {
      const wide = road.wide[which][i];
      if (!road.grassy[which][i]) widest = Math.max(widest, wide);
      if (wide < 0.1 || road.grassy[which][i]) continue;
      assert.ok(Math.abs(road.land[which][i]) < 0.2, `${road.id}: level at ${i * SEG}`);
      assert.ok(!["street", "field", "bridge", "houses"].includes(road.beside[i]), `${road.id}: room at ${i * SEG}`);
    }
    assert.equal(widest > 3, !/^(town|airfield|straight)/.test(road.id), road.id);
  }
});

test("nose to something solid in a lay-by, steering away slides the car off it", () => {
  let met = 0;
  for (const road of EACH_WAY) for (const thing of road.solid ?? []) for (const { id, half } of CAR_LIST) {
    const inward = -Math.sign(thing.out);
    const edge = edgeAt(road, thing.at, thing.out) - half;
    const across = Math.sign(thing.out) * Math.min(edge, Math.abs(thing.out));
    const drive = Object.assign(createDrive(road.id, id, thing.at - 4 - thing.round, worldOf("rain")), { moved: true, across, ahead: 3 });
    for (let i = 0; i < 600 && drive.at < thing.at + 8; i += 1) step(drive, { ...REST, gas: 1, steer: Math.abs(drive.facing) < 0.9 ? inward : 0 });
    assert.ok(drive.at >= thing.at + 8, `${road.id}: ${id} stuck at ${drive.at}, ${drive.across}`);
    met += 1;
  }
  assert.ok(met >= 60, `${met}`);
});

test("on every road, turning into a bend that's a little too quick brings the car round and not into the edge", () => {
  for (const road of EACH_WAY) {
    // The tightest place on it, met at about what the tyres can hold.
    let at = 0;
    for (let i = 0; i < road.count; i += 1) if (Math.abs(road.bend[i]) > Math.abs(road.bend[at])) at = i;
    const way = Math.sign(road.bend[at]);
    for (const { id, half, grip } of CAR_LIST) {
      const drive = Object.assign(createDrive(road.id, id, (at * SEG - 12 + road.length) % road.length, worldOf("clear")), { moved: true, across: 0, ahead: Math.sqrt((grip * 9.8) / Math.abs(road.bend[at])) });
      let hardest = 0;
      for (let i = 0; i < 75; i += 1) {
        step(drive, { ...REST, steer: way, gas: 0.5 });
        if (drive.across * way < 0) hardest = Math.max(hardest, drive.knock);
      }
      assert.ok(hardest < 1.2, `${road.id}: ${id} hit the outside at ${hardest}`);
    }
  }
});
