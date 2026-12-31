import assert from "node:assert/strict";
import test from "node:test";
import { CHAT, chatAt, keeperAt } from "../src/lib/high-street-chat.js";
import { CAT, HIGH, WIDE, WALKERS, drawPeople, drawTown, shopAt, spot, walkerAt } from "../src/lib/high-street-draw.js";
import { ROOM, drawPlace, drawRoom, liveRoom, poseRoom } from "../src/lib/high-street-rooms.js";
import { PLACES, createGame } from "../src/lib/high-street-rules.js";
import { Light } from "../src/lib/night-drive-light.js";
import { BANNER, SKIES, createLife, drawLife, dropBanner, gatesDown, handAt, onBanner, pokePlace, pressLife, startle, stepLife, trainAt, tugBanner } from "../src/lib/street-life.js";

const steady = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const street = () => { const g = createGame({ seats: [{}] }); ["barber", "bakery", "tea", "inn", "toys"].forEach((id, i) => { g.shops[id] = { owner: i % 4, level: i % 4 }; }); return g; };
const run = (life, seconds, of = {}, random = steady()) => { for (let i = 0; i < seconds * 22; i += 1) stepLife(life, 1 / 22, of, random); };

test("the town moves in every weather and light, and every place answers a hand and a press", () => {
  const g = street(), p = new Light(WIDE, HIGH);
  for (const sky of SKIES) for (const day of [0, 0.66, 1]) {
    const town = drawTown(g, day, sky), life = createLife(steady());
    run(life, 6, { sky });
    PLACES.forEach((_, at) => {
      if (day && at % 5) return;
      life.hot = at; life.warm = 1; pokePlace(life, at, g, steady(at + 1)); life.poked.t = 0.2;
      p.level.set(town.level); p.air = town.air;
      drawLife(p, life, { g, day, sky });
      drawPeople(p, { people: [], sky, day, time: life.time, wind: life.wind, blown: life.blown, walkers: life.walkers, puss: life.puss, coming: trainAt(life), down: gatesDown(life), bus: life.bus });
      assert.ok(p.level.every(Number.isFinite), `${sky} ${day} ${PLACES[at].id}`);
    });
  }
});

test("a long time on its own: nothing's lost, and everything comes back to rest", () => {
  const life = createLife(steady()), g = street();
  pokePlace(life, 9, g); pokePlace(life, 18, g);
  life.gust = 1.7;
  run(life, 240, { sky: "rain" });
  assert.equal(life.birds.length, 15);
  assert.equal(new Set(life.birds.map(({ perch }) => perch)).size, 15, "one to a perch");
  assert.ok(life.leaves.length <= 60 && [life.wind, life.drift, life.blown].every(Number.isFinite));
  assert.deepEqual([life.train, life.bus, life.poked, life.puss.up], [null, null, null, 0]);
  assert.ok(Math.abs(life.wind) < 3);
});

test("the banner can be pulled, swings, and comes to rest, and a hand going by fast makes a gust", () => {
  const life = createLife(steady());
  assert.ok(onBanner(BANNER.x + 60, 70, 40) && !onBanner(BANNER.x + 60, 25, 40), "lower where the window's short");
  assert.ok(onBanner(BANNER.x + 60, 25) && !onBanner(BANNER.x - 10, 25) && !onBanner(640, 90));
  tugBanner(life, 640, 0, 9999);
  assert.ok(life.banner.y > 30 && life.banner.y <= 34, "it only gives so far");
  run(life, 1);
  assert.ok(life.banner.y > 30, "held where it is");
  assert.equal(dropBanner(life, steady()), true);
  run(life, 0.15);
  assert.ok(life.banner.y < 25);
  run(life, 6);
  assert.ok(Math.abs(life.banner.y) < 0.5);
  tugBanner(life, 640, 3, 3);
  assert.equal(dropBanner(life), false);
  const before = life.gust;
  handAt(life, 100, 120, 0); handAt(life, 400, 120, 100);
  assert.ok(life.gust > before);
});

test("birds leave when they're come near, and the cat and people out walking can be pressed", () => {
  const life = createLife(steady());
  assert.ok(startle(life, WIDE / 2, HIGH / 2, 2000, steady()));
  assert.ok(life.birds.some(({ from }) => from));
  run(life, 5);
  assert.equal(pressLife(life, CAT[0], CAT[1] - 6), "cat");
  run(life, 0.1);
  assert.ok(life.puss.up > 0);
  WALKERS.forEach((_, i) => assert.equal(pressLife(life, walkerAt(i, life.walkers[i].far), 165), "walker"));
  assert.equal(pressLife(life, 5, 5), null);
  assert.equal(pokePlace(life, 3, street()), "rattle", "it's to let");
  assert.equal(pokePlace(life, 1, street()), "door");
  assert.ok(spot(1));
});

test("whoever keeps a place can move in it, with what's in front of them still in front", () => {
  const p = new Light(...ROOM);
  for (const { id, shop } of PLACES) {
    if (id === "clock") continue;
    for (const live of shop ? [liveRoom(drawRoom, id, { owner: null, level: 0, price: 20 }, 0), liveRoom(drawRoom, id, { owner: 1, level: 3, price: 20, till: true, dim: true }, 1)] : [liveRoom(drawPlace, id, 0.3)]) {
      poseRoom(p, live);
      const still = p.level.slice();
      assert.ok(still.every(Number.isFinite), id);
      poseRoom(p, live, { gaze: 1, blink: true, talk: 1, arms: "wave", bounce: 1 });
      assert.ok(p.level.every(Number.isFinite) && p.level.some((v, i) => v !== still[i]), id);
    }
  }
  for (const { id } of PLACES.filter(({ shop }) => shop)) for (let level = 0; level < 4; level += 1) assert.ok(shopAt(id, { owner: 0, level }).level.every(Number.isFinite), id);
});

test("everybody who keeps a place has something to say, and it goes round", () => {
  PLACES.forEach((_, at) => {
    const name = keeperAt(at);
    if (!name) { assert.equal(chatAt(at, 0), null); return; }
    assert.ok(CHAT[name].length >= 2, name);
    for (const how of [{}, { owner: 0, yours: true }, { owner: 1 }]) for (let n = 0; n < 5; n += 1) assert.ok(chatAt(at, n, how).says.length > 8, name);
    assert.notEqual(chatAt(at, 0).says, chatAt(at, 1).says);
  });
});
