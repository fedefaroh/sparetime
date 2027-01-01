import test from "node:test";
import assert from "node:assert/strict";
import { createDrive, laidAt, step } from "../src/lib/night-drive.js";
import { drawDrive, sceneOf } from "../src/lib/night-drive-draw.js";
import { holdOn, SURFACES } from "../src/lib/night-drive-laid.js";
import { Light } from "../src/lib/night-drive-light.js";
import {
  ADD, LEAST_LONG, MOST_LONG, MOST_PIECES, SIDES, TEMPLATES, addAfter, bendTo, canDrive, copyOf, crossingsOf, endsOf, homeward, joinUp, kindsOf, levelOut, liesFor, movePiece, namesOf, packPlan, parsePlan, problemsOf, putThing, reshape, roadOf, samePlan, takeOut, traceOf,
} from "../src/lib/night-drive-maker.js";
import { drawMap, frameOf, pieceAt, toMap, toPicture } from "../src/lib/night-drive-map.js";
import { paceRound } from "../src/lib/night-drive-pace.js";
import { ROADS, findRoad, nameAt } from "../src/lib/night-drive-roads.js";
import { airOf, worldOf } from "../src/lib/night-drive-sky.js";
import { THINGS, thingOf } from "../src/lib/night-drive-things.js";

/** The same numbers every time. */
const dice = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = (list, chance) => list[Math.floor(chance() * list.length)];
/** A road somebody might make, with a bit of everything. */
function anyRoad(seed) {
  const chance = dice(seed * 7919 + 13);
  let plan = parsePlan({ pieces: [{ long: 150 }] });
  for (let i = 0; i < 4 + Math.floor(chance() * 9); i += 1) {
    const [next, id] = addAfter(plan, plan.pieces.at(-1).id, pick(ADD, chance)[0]);
    const side = pick(Object.keys(SIDES), chance);
    plan = reshape(next, id, { side, kind: kindsOf(side) ? pick(Object.keys(kindsOf(side)), chance) : null, left: pick(liesFor(side), chance), right: pick(liesFor(side), chance), laid: pick(Object.keys(SURFACES), chance) });
    plan = putThing(plan, id, pick(THINGS, chance).kind);
  }
  return joinUp(levelOut(plan));
}

test("a copy of a valley road is that road, to the metre, and the road itself never changes", () => {
  const before = JSON.stringify(ROADS);
  for (const road of ROADS.filter(({ endless }) => !endless)) {
    const plan = copyOf(road.id);
    assert.deepEqual(problemsOf(plan), []);
    const copy = roadOf({ name: "Mine", plan });
    assert.equal(copy.count, road.count);
    // The forest is bent the least bit all round to come home. A copy's as it was written, and comes home by its own pieces.
    const up = copy.height[0] - road.height[0]; // the whole of it may stand higher, to be clear of the water, but never one part more than another
    assert.ok(road.height.every((value, i) => Math.abs(copy.height[i] - value - up) < 0.02), `${road.id} height`);
    for (const part of ["bend", ...(road.meets ? [] : ["heading"])]) assert.ok(road[part].every((value, i) => Math.abs(value - copy[part][i]) < (road.meets && part === "bend" ? 0.003 : 0.02)), `${road.id} ${part}`);
    for (const part of ["beside", "lamps"]) assert.deepEqual(copy[part], road[part], `${road.id} ${part}`);
    // The hill's gateways stand back from the road; a copy has the gates but not the gateways.
    const places = ({ landmarks }) => Object.entries(landmarks).map(([i, all]) => [i, all.map(({ kind, out }) => [kind, ["gate", "lantern"].includes(kind) ? Math.sign(out) : out])]);
    assert.deepEqual(places(copy), places(road), `${road.id} landmarks`);
    assert.ok(samePlan(parsePlan(JSON.parse(JSON.stringify(packPlan(plan)))), plan), "saved and read back");
    const changed = roadOf({ name: "Mine", plan: reshape(plan, plan.pieces[2].id, { laid: "dirt" }) });
    assert.notEqual(changed.id, copy.id);
    assert.equal(findRoad(copy.id), copy, "the one before is still there for whoever's on it");
  }
  assert.equal(JSON.stringify(ROADS), before);
});

test("every road to begin with comes home, but for the one piece", () => {
  for (const { id, plan: make } of TEMPLATES) {
    const plan = make();
    assert.equal(canDrive(plan), id !== "blank", id);
    if (id !== "blank") assert.equal(crossingsOf(plan).length, 0, id);
    assert.ok(samePlan(parsePlan(packPlan(plan)), plan), id);
  }
});

test("whatever's been made, joining it up brings the ends together, facing the same way and level", () => {
  let joined = 0;
  for (let seed = 1; seed <= 300; seed += 1) {
    const plan = anyRoad(seed);
    const { gap, askew } = homeward(plan);
    if (plan.pieces.some(({ join }) => join)) {
      joined += 1;
      assert.ok(gap < 0.5 && askew < 0.05, `${seed}: ${gap} apart, ${askew} askew`);
    }
    assert.ok(problemsOf(plan).every(({ id }) => id === "short"), `${seed}: ${JSON.stringify(problemsOf(plan))}`);
    for (const { long, turn, climb } of plan.pieces) assert.ok(long >= LEAST_LONG - 0.01 && long <= MOST_LONG + 0.01 && Math.abs(climb) * 1.5 / long <= 0.21 && (!turn || (long * 0.72) / Math.abs((turn * Math.PI) / 180) > 14.9), `${seed}: ${long} ${turn} ${climb}`);
  }
  assert.ok(joined > 280, `${joined} of 300`);
});

test("a joined road stays joined whatever's changed, until you bend one of the pieces that join it", () => {
  let plan = TEMPLATES.find(({ id }) => id === "sea").plan();
  for (const change of [(now) => reshape(now, 3, { turn: 40 }), (now) => addAfter(now, 2, "left")[0], (now) => takeOut(now, 4), (now) => movePiece(now, 2, 1), (now) => reshape(now, 1, { long: 400 })]) {
    const next = change(plan);
    assert.notEqual(next, plan);
    assert.ok(canDrive(next), JSON.stringify(problemsOf(next)));
    plan = next;
  }
  const join = plan.pieces.find((piece) => piece.join);
  const looks = reshape(plan, join.id, { side: "moor" });
  assert.ok(looks.pieces.some((piece) => piece.join) && canDrive(looks), "what's beside it is yours to change");
  assert.equal(looks.pieces.find(({ id }) => id === join.id).side, "moor");
  assert.equal(reshape(looks, 1, { long: 300 }).pieces.find(({ id }) => id === join.id).side, "moor", "and it stays when the road moves");
  assert.ok(!reshape(plan, join.id, { long: join.long + 100 }).pieces.some((piece) => piece.join));
});

test("a piece can be dragged to anywhere it can reach", () => {
  const plan = TEMPLATES.find(({ id }) => id === "hills").plan();
  const { ends } = traceOf(plan);
  for (const [x, z] of [[60, 120], [-80, 90], [150, -20], [5, 260]]) {
    const [from, to] = [ends[3], [ends[3].x + x, ends[3].z + z]];
    const next = reshape({ ...plan, pieces: plan.pieces.map(({ join: _, ...piece }) => piece) }, plan.pieces[3].id, bendTo(plan, plan.pieces[3].id, ...to));
    const end = endsOf(next)[4];
    const bearing = Math.abs((((Math.atan2(x, z) * 180) / Math.PI - from.facing + 540) % 360) - 180);
    if (bearing < 125) assert.ok(Math.hypot(end.x - to[0], end.z - to[1]) < 6, `${x}, ${z}: ${end.x - to[0]}, ${end.z - to[1]}`);
  }
});

test("what's in the way is said plainly, and nothing unfinished can be driven", () => {
  const blank = TEMPLATES[0].plan();
  assert.deepEqual(problemsOf(blank).map(({ id }) => id), ["apart", "short"]);
  const loop = TEMPLATES[1].plan();
  const high = { ...loop, pieces: loop.pieces.map((piece) => ({ ...piece, climb: 14 })) };
  assert.deepEqual(problemsOf(high).map(({ id }) => id), ["climb"]);
  assert.deepEqual(problemsOf(levelOut(high)), []);
  const over = joinUp(parsePlan({ pieces: [{ long: 400 }, { long: 160, turn: 120 }, { long: 300 }, { long: 160, turn: 120 }, { long: 400 }, { long: 160, turn: -90 }, { long: 200 }] }));
  assert.ok(crossingsOf(over).length > 0);
});

test("roads people make can be driven all the way round, in any weather, and drawn from both ends", () => {
  const picture = new Light(120, 70);
  let driven = 0;
  for (let seed = 1; seed <= 24; seed += 1) {
    const plan = anyRoad(seed);
    const road = roadOf({ name: `Road ${seed}`, plan });
    if (canDrive(plan)) {
      const weather = ["clear", "rain", "storm", "fog", "snow"][seed % 5];
      const round = paceRound(road.id, "wren", worldOf(weather), 0.8);
      assert.ok(round, `${seed} in ${weather}`);
      driven += 1;
    }
    for (const id of [road.id, `${road.id}-back`]) {
      assert.equal(findRoad(id).id, id);
      assert.equal(new Set(findRoad(id).starts).size, 4);
      for (let at = 0; at < road.length; at += road.length / 7) {
        const { drive, camera } = sceneOf(id, "wren", at, airOf("dusk", "rain"));
        drawDrive(picture, { ...drive, ticks: 9 }, camera, { still: true });
        assert.ok(picture.level.every(Number.isFinite), `${seed} at ${at}`);
      }
    }
  }
  assert.ok(driven > 12, `${driven} driven`);
});

test("the ends of a made road meet where it's drawn, and turned round everything's on the other side", () => {
  const road = roadOf({ name: "Loop", plan: TEMPLATES.find(({ id }) => id === "woods").plan() });
  const turned = road.bend.reduce((sum, bend) => sum + bend * 4, 0);
  assert.ok(Math.abs(turned - Math.PI * 2) < 0.01);
  const back = findRoad(`${road.id}-back`);
  assert.deepEqual([...back.laid].reverse(), [...road.laid]);
  const there = ({ landmarks }) => Object.values(landmarks).flat().map(({ kind, out }) => `${kind} ${Math.abs(out)}`);
  assert.deepEqual(there(back).sort(), there(road).sort());
  // An airfield is the same land from both ends, to the last metre.
  const field = roadOf({ name: "Field", plan: parsePlan({ pieces: [{ long: 101 }, { long: 203, side: "field" }, { long: 155, side: "field", kind: "tower" }, { long: 99 }] }) });
  for (const one of [field, findRoad(`${field.id}-back`)]) one.beside.forEach((side, i) => assert.equal(side === "field", one.plots.some(({ from, to }) => from <= i * 4 && i * 4 < to), `${i}`));
});

test("what it's laid with changes how it holds and rolls, and rough-road cars mind least", () => {
  const [dry, wet] = [worldOf("clear"), worldOf("rain")];
  const [low, tall] = [{ rough: 0.25 }, { rough: 0.97 }];
  assert.equal(holdOn("tar", low, wet), 1);
  for (const id of ["cobbles", "gravel", "dirt"]) {
    assert.ok(holdOn(id, low, dry) < holdOn(id, tall, dry) && holdOn(id, tall, dry) < 1, id);
    assert.ok(holdOn(id, low, wet) < holdOn(id, low, dry), id);
  }
  // Off the gas, how far each lets you roll in five seconds.
  const rolls = (laid) => {
    const road = roadOf({ name: laid, plan: parsePlan({ pieces: Array.from({ length: 4 }, () => ({ long: 250, laid })) }) });
    assert.equal(laidAt(road, 40), laid);
    const drive = createDrive(road.id, "wren", 0, dry);
    Object.assign(drive, { moved: true, ahead: 18 });
    for (let i = 0; i < 300; i += 1) step(drive, { steer: 0, gas: 0, brake: 0, hand: false });
    assert.equal(drive.surface, laid === "tar" ? "road" : laid);
    return drive.at;
  };
  const [tar, stones, gravel, dirt] = ["tar", "cobbles", "gravel", "dirt"].map(rolls);
  assert.ok(tar > stones && stones > gravel && gravel > dirt, `${[tar, stones, gravel, dirt]}`);
  assert.ok(ROADS.every((road) => laidAt(road, 100) === "tar"));
});

test("names say where you are, and yours come first", () => {
  const plan = parsePlan({ pieces: [{ long: 100, side: "bridge" }, { long: 100 }, { long: 100, side: "bridge" }, { long: 100, name: "  Otter   bend " }, { long: 200, side: "wood", kind: "birch", things: [{ kind: "cabin", at: 100, out: 14, name: "The old hut" }] }] });
  assert.deepEqual(namesOf(plan), ["The bridge", "The open road", "The second bridge", "Otter bend", "The birches"]);
  const road = roadOf({ name: "Names", plan });
  assert.equal(nameAt(road, 495), "The old hut");
  assert.equal(nameAt(road, 590), "The birches");
});

test("damaged plans are put right, and never more than there's room for", () => {
  for (const bad of [null, {}, { pieces: "no" }, { pieces: [null, 3] }, { pieces: [{ long: "x", turn: 9e9, side: "moon", laid: 4, left: "sea", things: [{ kind: "dragon" }, null, { kind: "fox", at: 1e9, out: 1e9 }] }] }]) {
    const plan = parsePlan(bad);
    assert.ok(plan.pieces.length === 1 && problemsOf(plan).length > 0);
    assert.ok(roadOf({ name: "Bad", plan }).count > 0);
  }
  const many = parsePlan({ pieces: Array.from({ length: 200 }, () => ({ id: 1, long: 50, things: Array.from({ length: 30 }, () => ({ kind: "fox", at: 5, out: 9 })) })) });
  assert.equal(many.pieces.length, MOST_PIECES);
  assert.equal(new Set(many.pieces.map(({ id }) => id)).size, MOST_PIECES);
  assert.equal(many.pieces.flatMap(({ things }) => things).length, 80);
  const two = parsePlan({ pieces: [1, 2].map(() => ({ long: 100, right: "sea", things: [{ kind: "lighthouse", at: 50, out: 38 }] })) });
  assert.equal(two.pieces.flatMap(({ things }) => things).length, 1, "there's one lighthouse");
});

test("things only go where they belong, and leave when it isn't there any more", () => {
  let plan = parsePlan({ pieces: [{ long: 200 }, { long: 200, right: "sea" }] });
  assert.equal(putThing(plan, 1, "boat"), plan, "no sea there");
  plan = putThing(putThing(plan, 2, "boat"), 2, "fox");
  assert.deepEqual(plan.pieces[1].things.map(({ kind, out }) => [kind, out > 0]), [["boat", true], ["fox", false]]);
  assert.deepEqual(reshape(plan, 2, { right: "level" }).pieces[1].things.map(({ kind }) => kind), ["fox"]);
  assert.equal(reshape(plan, 2, { long: 400 }).pieces[1].things[0].at, 200, "half way is still half way");
  for (const { kind, near, far, out } of THINGS) assert.ok(near <= out && out <= far && thingOf(kind), kind);
});

test("the map shows the road, and pressing it picks the right piece", () => {
  const plan = TEMPLATES.find(({ id }) => id === "town").plan();
  const [width, height] = [300, 220];
  const picture = new Light(width, height);
  drawMap(picture, plan, { chosen: 2, thing: 0 });
  assert.ok(picture.level.every(Number.isFinite));
  const trace = traceOf(plan);
  const frame = frameOf(trace, width, height);
  plan.pieces.forEach((_, i) => {
    const middle = trace.points.filter(({ piece }) => piece === i).at(Math.floor(trace.points.filter(({ piece }) => piece === i).length / 2));
    const [x, y] = toPicture(frame, width, height)(middle.x, middle.z);
    assert.equal(pieceAt(trace, frame, width, height, x, y), i);
    const back = toMap(frame, width, height)(x, y);
    assert.ok(Math.hypot(back[0] - middle.x, back[1] - middle.z) < 0.01);
  });
  assert.equal(pieceAt(trace, frame, width, height, 150, 100), null, "nothing in the middle of the field");
});
