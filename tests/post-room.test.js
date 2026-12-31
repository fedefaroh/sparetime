import assert from "node:assert/strict";
import test from "node:test";
import { Light } from "../src/lib/night-drive-light.js";
import { holesOf } from "../src/lib/night-post.js";
import { NIGHTS } from "../src/lib/night-post-letters.js";
import { drawDesk, drawOffice, drawRoundRoom, planDesk, planOffice, planRound } from "../src/lib/post-room.js";
import { createRound, stopsOf } from "../src/lib/post-round.js";
import { drawEnvelope, drawSack, drawSmall } from "../src/lib/post-things.js";

const SIZES = [[320, 568], [360, 640], [375, 667], [391, 806], [414, 896], [667, 375], [768, 1024], [844, 390], [932, 430], [940, 600], [1024, 700], [1280, 720], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
/** Every part is on the screen, clear of the others, and big enough to press. */
function check(name, plan, parts) {
  for (const [part, box] of Object.entries(parts)) {
    assert.ok(box.x >= 0 && box.y >= 34 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${name}: ${part} is off the edge ${JSON.stringify(box)}`);
    if (part !== "says") assert.ok(Math.min(box.w, box.h) * plan.scale >= (/letter/.test(part) ? 36 : 40), `${name}: ${part} is too small to press ${JSON.stringify(box)}`);
    for (const [other, its] of Object.entries(parts)) if (other !== part) assert.ok(apart(box, its), `${name}: ${part} is over ${other}`);
  }
}
const named = (word, list) => Object.fromEntries(list.map((box, i) => [`${word} ${i + 1}`, box]));
const desk = (w, h, night) => planDesk(w, h, { count: night.letters.length, holes: holesOf(night).length });
const inked = (w, h, draw) => { const p = new Light(w, h); p.level.fill(-1); draw(p); return Array.from(p.level); };

test("ten sacks, the cat, the words and the key each have their place in the sorting room", () => {
  for (const [w, h] of SIZES) { const plan = planOffice(w, h); assert.equal(plan.sacks.length, NIGHTS.length); check(`the sorting room at ${w}×${h}`, plan, { ...named("sack", plan.sacks), says: plan.says, key: plan.key, ...(plan.cat && { cat: plan.cat }) }); }
});
test("every night's letters, pigeonholes and keys fit on the desk", () => {
  for (const [w, h] of SIZES) for (const night of NIGHTS) {
    const plan = desk(w, h, night), name = `night ${night.id} at ${w}×${h}`, still = { ...named("letter", plan.tray), ...named("hole", plan.holes), envelope: plan.envelope, says: plan.says };
    assert.equal(plan.tray.length, night.letters.length); assert.equal(plan.holes.length, holesOf(night).length);
    check(name, plan, { ...still, ...named("key", plan.keys) }); check(`${name}, looking in a hole`, plan, { ...still, ...named("key", plan.keys.slice(0, 2)), put: plan.put }); check(`${name}, sorted`, plan, { ...still, send: plan.send });
  }
});
test("the round's stops and keys fit, whatever the night", () => {
  for (const [w, h] of SIZES) for (const { id, letters } of NIGHTS) { const plan = planRound(w, h, { count: letters.length }); assert.equal(plan.stops.length, letters.length); check(`the round for night ${id} at ${w}×${h}`, plan, { ...named("letter", plan.stops), ...named("key", plan.keys), says: plan.says }); }
});
test("the three places are drawn at every size", () => {
  for (const [w, h] of [[391, 806], [844, 390], [1280, 800]]) for (const room of [drawOffice(planOffice(w, h)), drawDesk(desk(w, h, NIGHTS[8]), { snow: true, ids: holesOf(NIGHTS[8]).map(({ id }) => id) }), drawRoundRoom(planRound(w, h, { count: 5 }))]) assert.ok(room);
});
test("a sack shows whether its night is new, begun or sorted, and a letter whether it's in hand or delivered", () => {
  const sacks = ["new", "begun", "done"].map((state) => inked(80, 90, (p) => drawSack(p, 80, 90, { n: 3, state })).join()), letters = ["", "hand", "sent"].map((state) => inked(30, 20, (p) => drawSmall(p, 30, 20, { n: 3, state })).join());
  assert.equal(new Set(sacks).size, 3); assert.equal(new Set(letters).size, 3);
  const [{ from, lamp }] = NIGHTS[0].letters; assert.equal(new Set(["front", "back", "lamp"].map((side) => inked(200, 100, (p) => drawEnvelope(p, 200, 100, { side, seed: 1, from, shape: lamp[0] })).join())).size, 3);
});
test("the round stops at every house, and the hotel is one building however many letters it gets", () => {
  for (const { letters } of NIGHTS) {
    const ids = letters.map(({ to }) => to), { homes, stops } = stopsOf(ids); assert.equal(stops.length, ids.length); assert.ok(homes.filter((id) => id.startsWith("hotel")).length <= 1);
    for (const { id, home, floor } of stops) { assert.equal(homes[home], id.startsWith("hotel") ? "hotel" : id); assert.equal(floor, id.startsWith("hotel") ? Number(id.at(-1)) : 0); }
  }
});
test("Ines rides to the house that's asked for and stops there, and with nothing moving is simply there", () => {
  const plan = planRound(391, 806, { count: 4 }), ids = NIGHTS[0].letters.map(({ to }) => to), target = new Uint32Array(plan.scene.w * plan.scene.h), round = createRound(plan, { ids }), from = round.who.x;
  round.paint(target, 0, false); round.go(1); let moving = true, time = 0; for (; moving && time < 30; time += 0.05) { round.paint(target, time, false); moving = round.who.moving; }
  assert.ok(time < 20 && round.who.x > from); const there = round.who.x;
  const still = createRound(plan, { ids, at: 1 }); still.paint(target, 0, true); assert.ok(Math.abs(still.who.x - there) < 1); assert.equal(still.who.moving, false);
  round.go(0); round.paint(target, time + 0.05, false); assert.equal(round.who.left, true);
});
