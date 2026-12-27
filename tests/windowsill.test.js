import assert from "node:assert/strict";
import test from "node:test";
import { DAY, POTS, canWater, empty, firstSill, giftFor, give, grownBy, lookAtPot, pagesOf, parseSill, pick, sinceThen, sow, thanksFor, turn, water } from "../src/lib/windowsill.js";
import { drawSill, weatherOn } from "../src/lib/windowsill-draw.js";
import { PLANTS, plantOf, stageOf } from "../src/lib/windowsill-plants.js";

const T = Date.UTC(2026, 11, 26, 12);
const kinds = PLANTS.map(({ id }) => id);

test("windowsill: a plant grows on its water, then waits, and being away never costs anything", () => {
  for (const kind of kinds) {
    const { days, holds } = plantOf(kind);
    const sill = sow(firstSill(), 0, kind, T);
    assert.equal(lookAtPot(sill.pots[0], T).grown, 0);
    const dry = Math.min(days, holds);
    assert.ok(Math.abs(grownBy(sill.pots[0], T + holds * DAY) - dry) < 1e-9);
    assert.equal(grownBy(sill.pots[0], T + 5000 * DAY), dry, "years later it's just where it stopped");
    // watered whenever it's dry, it takes the days it says it does
    let [now, pots] = [T, sill];
    for (let n = 0; !lookAtPot(pots.pots[0], now).full && n < 20; n += 1) { now += holds * DAY; pots = water(pots, 0, now); }
    assert.ok((now - T) / DAY >= days && (now - T) / DAY < days + holds, kind);
    assert.equal(lookAtPot(pots.pots[0], now + 900 * DAY).full, true, "full grown stays full grown");
  }
});

test("windowsill: watering early never adds growth, and a clock put back doesn't leave it stuck", () => {
  let sill = sow(firstSill(), 0, "bean", T);
  for (let hour = 1; hour <= 24; hour += 1) sill = water(sill, 0, T + (hour * DAY) / 24);
  assert.ok(Math.abs(grownBy(sill.pots[0], T + DAY) - 1) < 1e-9);
  assert.equal(canWater(sill.pots[0], T + DAY), false);
  assert.equal(canWater(sill.pots[0], T + 2.6 * DAY), true);
  assert.equal(grownBy(sill.pots[0], T - 400 * DAY) >= 0, true);
  assert.equal(canWater(sill.pots[0], T - 400 * DAY), true);
});

test("windowsill: picking makes a page and sets the plant back only part of the way", () => {
  for (const kind of kinds) {
    const plant = plantOf(kind);
    const start = { ...firstSill(), pots: [{ kind, sown: T, grown: plant.days, watered: T - DAY, turned: 0 }, null, null, null, null] };
    const after = pick(start, 0, T);
    assert.ok(Math.abs(grownBy(after.pots[0], T) - plant.days * plant.back) < 1e-6, kind);
    assert.ok(grownBy(after.pots[0], T + DAY) > plant.days * plant.back, kind);
    assert.ok(Math.abs(grownBy(parseSill(JSON.stringify(after)).pots[0], T) - plant.days * plant.back) < 1e-6, `${kind} after saving`);
    assert.equal(pagesOf(after).find((page) => page.plant.id === kind).times, 1);
  }
});

test("windowsill: gifts go to people in the valley, in turn, and are remembered", () => {
  for (const kind of kinds) {
    let sill = firstSill();
    const went = [];
    for (let n = 0; n < 4; n += 1) {
      const next = giftFor(sill, kind);
      assert.ok(next.who && next.house, kind);
      went.push(next.who);
      sill = give(sow(sill, 0, kind, T), 0, T + n);
      assert.equal(sill.pots[0], null);
      assert.equal(thanksFor(sill.given.at(-1)), next.words);
    }
    assert.equal(new Set(went).size, 3);
    assert.equal(went[3], went[0]);
  }
});

test("windowsill: it says what came on while nobody was there", () => {
  const sill = { ...sow(firstSill(), 0, "cress", T), seen: T };
  assert.deepEqual(sinceThen(sill, T + 60000), []);
  assert.deepEqual(sinceThen(sill, T + DAY).map(({ kind }) => kind), ["cress"]);
  assert.deepEqual(sinceThen(firstSill(), T), []);
});

test("windowsill: saved sills come back, and damaged ones never break it", () => {
  let sill = turn(sow(firstSill(), 4, "cactus", T), 4, T + DAY);
  assert.deepEqual(parseSill(JSON.stringify(sill)), sill);
  sill = empty(sill, 1);
  assert.equal(parseSill(JSON.stringify(sill)).pots[1], null);
  for (const raw of [null, "", "{", "[]", "{}", '{"pots":4}']) assert.deepEqual(parseSill(raw), firstSill());
  const odd = parseSill(JSON.stringify({ pots: [{ kind: "tree", grown: 1 }, { kind: "bean", grown: 1e9, watered: "x" }, { kind: "bean" }, 7], pressed: [{ kind: "bean" }, 3], given: [{ kind: "bean", to: "nobody", at: T }] }));
  assert.equal(odd.pots.length, POTS);
  assert.deepEqual([odd.pots[0], odd.pots[1].grown, odd.pots[1].watered, odd.pressed, odd.given], [null, 11, null, [], []]);
});

test("windowsill: every plant has words from seed to full, and draws at every age and hour", () => {
  for (const plant of PLANTS) {
    assert.equal(plant.stages[0][0], 0);
    assert.equal(plant.stages.at(-1)[0], 1);
    assert.deepEqual(plant.stages.map(([from]) => from), plant.stages.map(([from]) => from).sort((a, b) => a - b));
    assert.notEqual(stageOf(plant, 0), stageOf(plant, 1));
  }
  const ages = [0, 0.05, 0.2, 0.5, 0.8, 1];
  for (const along of ages) for (const hour of [2, 7, 12, 20]) drawSill(kinds.slice(0, 5).map((kind) => ({ kind, along, lean: -1, dry: true })), new Date(2026, 5, 3, hour), 9, 0);
  for (const kind of kinds) assert.notDeepEqual(drawSill([{ kind, along: 1, lean: 0 }, null, null, null, null], new Date(2026, 5, 3, 12)).pixels, drawSill([{ kind, along: 0.3, lean: 0 }, null, null, null, null], new Date(2026, 5, 3, 12)).pixels, kind);
  const year = Array.from({ length: 365 }, (_, day) => weatherOn(new Date(2026, 0, 1 + day)));
  for (const kind of ["clear", "cloud", "rain"]) assert.ok(year.filter((one) => one === kind).length > 50, kind);
});
