import test from "node:test";
import assert from "node:assert/strict";
import { drawHome, heightOf } from "../src/lib/lamp-homes.js";
import { THING_NAMES, createHouse, drawOutside, drawThing, thingsIn } from "../src/lib/lamp-house.js";
import { createLane } from "../src/lib/lamp-lane.js";
import { drawLaneRoom, drawOpenRoom, planLane, planOpen } from "../src/lib/lamp-room.js";
import { HOUSES, PLACES } from "../src/lib/lamplight-houses.js";
import { LAMP, ROOM, emptyHouse, lookAt, openHouse, setMark, solve } from "../src/lib/lamplight.js";
import { Light } from "../src/lib/night-drive-light.js";

const SIZES = [[320, 568], [360, 640], [375, 667], [391, 806], [414, 896], [667, 375], [768, 1024], [844, 390], [932, 430], [940, 600], [1024, 700], [1280, 720], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const lane = (w, h, place) => planLane(w, h, { ids: place.houses.map(({ id }) => id), hotel: place.id === "hotel" });
function check(name, plan, parts) {
  for (const [part, box] of Object.entries(parts)) {
    assert.ok(box.x >= 0 && box.y >= 34 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${name}: ${part} is off the edge ${JSON.stringify(box)}`);
    if (/key|house|place|hold/.test(part)) assert.ok(Math.min(box.w, box.h) * plan.scale >= (/house/.test(part) ? 36 : 40), `${name}: ${part} is too small to press ${JSON.stringify(box)}`);
    for (const [other, its] of Object.entries(parts)) if (other !== part) assert.ok(apart(box, its), `${name}: ${part} is over ${other}`);
  }
}

test("The lane: at every size the six houses, the words and the five places each have their own room", () => {
  for (const [w, h] of SIZES) for (const place of PLACES) {
    const plan = lane(w, h, place), parts = { says: plan.says };
    plan.homes.forEach((one, i) => { parts[`house ${i}`] = one; assert.ok(one.plate.h * plan.scale >= 18, `${place.id} at ${w}×${h}: the name is ${one.plate.h * plan.scale} high`); });
    plan.places.forEach((one, i) => { parts[`place ${i}`] = one; });
    check(`${place.name} at ${w}×${h}`, plan, parts);
    if (place.id !== "hotel") for (const { id, foot, line } of plan.homes) assert.ok(foot - heightOf(id) * plan.k >= line * plan.row - 1, `${id} at ${w}×${h} is taller than its row`);
  }
});

test("The open house: at every size its rooms, the words and the keys keep apart, and a room is big enough to press", () => {
  for (const [w, h] of SIZES) for (const { size } of PLACES) {
    const plan = planOpen(w, h, { n: size }), name = `${size} rooms at ${w}×${h}`, parts = { board: plan.board, says: plan.says };
    plan.holds.forEach((one, i) => { parts[`hold ${i}`] = one; }); plan.keys.forEach((one, i) => { parts[`key ${i}`] = one; }); if (plan.rules) parts.rules = plan.rules;
    check(name, plan, parts);
    assert.equal(plan.keys.length, plan.rules ? 3 : 4, `${name}: the rules are written out or there's a key for them`);
    assert.ok(plan.cell * plan.scale >= 30, `${name}: a room is ${plan.cell * plan.scale} across`);
    const done = { board: plan.board, says: plan.says }; plan.pair.forEach((one, i) => { done[`key ${i}`] = one; }); check(`${name}, lit`, plan, done);
  }
});

test("Every house is drawn as itself, and lights its own windows", () => {
  const draw = (id, on) => { const p = new Light(120, 120); drawHome(p, id, 60, 110, 1.7, { on }); return p.tones(); }, seen = new Set();
  for (const { id } of HOUSES) { const [dark, lit] = [draw(id, 0), draw(id, true)], bright = (one) => one.filter((tone) => tone > 14).length; assert.ok(bright(lit) > bright(dark) + 10, `${id} lights up`); seen.add(dark.join()); }
  assert.equal(seen.size, 30);
});

test("Every thing in a room is there to see, and no two neighbours have the same", () => {
  for (const name of THING_NAMES) for (const s of [15, 19, 32, 48]) assert.ok(drawThing(name, s).filter(Boolean).length > s * s * 0.05, `${name} at ${s}`);
  for (const { id, plan, place } of HOUSES) { const house = openHouse(plan), things = thingsIn(house, place, id); things.forEach((thing, at) => { assert.equal(thing === null, plan[at] !== ROOM); if (thing) { if (at % house.size) assert.notEqual(thing, things[at - 1]); assert.notEqual(thing, things[at - house.size]); } }); }
});

test("The picture shows what the rules say: lit rooms are bright, dark ones dark, and everyone's home at the end", () => {
  for (const entry of [HOUSES[0], HOUSES[9], HOUSES[29]]) for (const [w, h] of [[391, 806], [1280, 800]]) {
    const house = openHouse(entry.plan), plan = planOpen(w, h, { n: house.size }), night = drawOutside(plan, entry.id, []), scene = createHouse({ plan, house, place: entry.place, id: entry.id, ...night }), { area } = scene, target = new Uint32Array(area.w * area.h);
    assert.ok(drawOpenRoom(plan, night.out).pixels.pixels.length === plan.w * plan.h);
    const answer = solve(house).marks, first = answer.indexOf(LAMP), some = setMark(emptyHouse(house), first, LAMP);
    for (const marks of [emptyHouse(house), some]) {
      const look = lookAt(house, marks); scene.set(marks, look, 0, true); scene.paint(target, 1, true);
      for (const at of house.rooms) { let sum = 0; for (let y = 1; y < plan.cell - 1; y += 1) for (let x = 1; x < plan.cell - 1; x += 1) sum += target[(plan.board.y - area.y + Math.floor(at / house.size) * plan.cell + y) * area.w + plan.board.x - area.x + (at % house.size) * plan.cell + x] & 255; const mean = sum / (plan.cell - 2) ** 2; assert.ok(look.lit.has(at) ? mean > 140 : mean < 75, `${entry.name} at ${w}: room ${at} is ${Math.round(mean)}`); }
    }
    assert.equal(house.rooms.some((at) => scene.home(at)), false);
    const all = [...answer].map((mark) => (mark === LAMP ? LAMP : ROOM)).join(""); scene.set(all, lookAt(house, all), 2, true); scene.paint(target, 3, true);
    assert.ok(house.rooms.filter((at) => scene.home(at)).length >= 3 && house.rooms.every((at) => !scene.home(at) || all[at] !== LAMP));
  }
});

test("The lane draws at every place, and the lamplighter gets where they're sent, or is there at once when nothing moves", () => {
  for (const place of PLACES) for (const [w, h] of [[391, 806], [844, 390], [1280, 800]]) {
    const plan = lane(w, h, place), target = new Uint32Array(plan.scene.w * plan.scene.h), make = () => createLane(plan, { state: () => "", lights: [], at: place.houses[0].id });
    assert.equal(drawLaneRoom(plan).pixels.pixels.length, plan.w * plan.h);
    const quick = make(), slow = make(); quick.paint(target, 0, true); slow.paint(target, 0, false); quick.go(place.houses[5].id); slow.go(place.houses[5].id); quick.paint(target, 1, true);
    assert.ok(target.every(Boolean)); assert.ok(Math.abs(quick.who.y - plan.homes[5].foot) < 1);
    let steps = 0; do { steps += 1; } while (slow.paint(target, steps * 0.05, false) && steps < 200);
    assert.ok(steps < 60, `${place.id}: a walk of ${steps * 0.05} seconds`); assert.ok(Math.abs(slow.who.x - quick.who.x) < 1 && Math.abs(slow.who.y - quick.who.y) < 1);
  }
});
