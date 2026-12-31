import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { BEASTS, HARD, newBeast } from "../src/lib/plot-beasts.js";
import { deepLand } from "../src/lib/plot-deep.js";
import { CRAFT, EVERYTHING, FUEL, ITEMS, SMELT, digWith, kindOf, pictureOf } from "../src/lib/plot-items.js";
import { M, TILES, at, cell, matOf } from "../src/lib/plot-land.js";
import { MAP, bearings, mapOf, marksOf, wayToGo } from "../src/lib/plot-map.js";
import { burn, canMake, collect, cook, fetch, fitTool, furnaceAt, has, inHand, make, newPlot, putOn, savedPlot, stash, step, stoke, topOf, wake } from "../src/lib/plot-rules.js";
import { parsePlot, plotText } from "../src/lib/plot-saved.js";
import { guideOf, goalsOf } from "../src/lib/plot-guide.js";
import { createScenes } from "../src/lib/plot-scenes.js";
import { aboutOf, endedBy, nameOf, toldBy, waysIn } from "../src/lib/plot-words.js";
import { dotAt } from "../src/lib/plot-tiles.js";

const run = (w, seconds, doing = {}, once = {}) => {
  const heard = [];
  for (let i = 0; i < seconds * 60; i += 1) {
    step(w, { mx: 0, my: 0, dyaw: 0, dpitch: 0, ...doing, ...(i ? {} : once) }, 1 / 60);
    heard.push(...w.events.splice(0));
  }
  return heard;
};
const again = (w, key) => parsePlot(plotText({ speed: 1, plot: null, [key]: savedPlot(w) }));

test("the land underneath never changes, because what's saved is only what's different from it", () => {
  const { cells, hall, chests } = deepLand(7);
  const field = createHash("sha1"), { cells: other } = deepLand(77); // the part that could be changed when the first ones were saved
  for (let y = 0; y < 48; y += 1) for (let z = 24; z < 104; z += 1) for (let x = 24; x < 104; x += 1) field.update(`${other[at(x, y, z)]},`);
  assert.equal(field.digest("hex").slice(0, 12), "80aedb7f7860");
  assert.deepEqual(hall, { x: 79, z: 36, y: 2 });
  assert.ok(cells.length > 0);
  assert.equal(Object.keys(chests).length, 4);
  for (const m of ["coalore", "ironore", "moonore"]) assert.ok(cells.some((c) => matOf(c) === M[m]), m);
});

test("everything there is has a name and a picture, and everything made is made of things there are", () => {
  for (const id of Object.keys(ITEMS)) {
    assert.ok(nameOf(id).length > 2 && aboutOf(id).length > 5, id);
    const { tiles } = pictureOf(id);
    assert.ok(tiles.every((t) => t < TILES * TILES), id);
    assert.ok(Array.from({ length: 256 }, (_, i) => dotAt(tiles[1], i % 16, i >> 4)).some(Boolean), `${id} is drawn`);
  }
  for (const { gives, of } of CRAFT) for (const id of [gives[0], ...Object.keys(of)]) assert.ok(kindOf(id), id);
  for (const id of [...Object.entries(SMELT).flat(), ...Object.keys(FUEL), ...EVERYTHING.flatMap(([, list]) => list), ...Object.values(BEASTS).flatMap(({ gives }) => gives.map(([what]) => what))]) assert.ok(kindOf(id), id);
});

test("from a log to a wooden pick, and only the right pick brings up stone, iron and moonstone", () => {
  const w = newPlot(undefined, 7, "survive");
  assert.deepEqual(w.have, {}, "nothing in your pockets");
  const one = (id) => CRAFT.find(({ gives }) => gives[0] === id);
  w.have.log = 4;
  for (const id of ["boards", "boards", "stick", "bench"]) assert.ok(make(w, one(id)), id);
  assert.ok(!canMake(w, one("wood-pick")), "tools want a bench beside you");
  w.cells[at(Math.floor(w.x) + 1, Math.floor(w.y), Math.floor(w.z))] = cell(M.bench, 0, 0);
  make(w, one("boards"));
  assert.ok(make(w, one("wood-pick")) && has(w, "wood-pick"));
  const gets = (mat, id) => digWith(M[mat], id).gets;
  assert.ok(!gets("stone", null) && gets("stone", "wood-pick"));
  assert.ok(!gets("ironore", "wood-pick") && gets("ironore", "stone-pick"));
  assert.ok(!gets("moonore", "stone-pick") && gets("moonore", "iron-pick"));
  assert.ok(digWith(M.log, "iron-axe").secs < digWith(M.log, null).secs);
});

test("monsters are only in Survival, and None means none", () => {
  for (const [mode, hard, some] of [["quiet", 1, false], ["create", 1, false], ["survive", 0, false], ["survive", 2, true]]) {
    const w = newPlot(undefined, 7, mode);
    Object.assign(w, { hour: 22, hard });
    let seen = false;
    for (let i = 0; i < 60; i += 1) {
      run(w, 1);
      w.hp = 20;
      seen ||= w.beasts.some((b) => BEASTS[b.id].bad && !BEASTS[b.id].stays);
    }
    assert.equal(seen, some, `${mode} ${HARD[hard].name}`);
  }
});

test("going down leaves what you had where you fell, and what you built alone", () => {
  const w = newPlot(undefined, 7, "survive");
  Object.assign(w.have, { boards: 9, "iron-sword": 1 });
  const cells = Uint16Array.from(w.cells), { x, z } = w;
  newBeast(w, "straw", x, w.y, z - 1, { angry: true });
  Object.assign(w, { hp: 1, hour: 22 });
  const heard = run(w, 6);
  assert.ok(w.dead && heard.some(({ type }) => type === "died"));
  assert.match(endedBy(w.by), /strawman/i);
  assert.ok(marksOf(w).some(({ what }) => what === "pack"));
  wake(w);
  assert.ok(!w.dead && w.hp === 20 && !has(w, "boards"));
  assert.deepEqual(w.cells, cells);
  const back = newPlot(again(w, "survive").survive, 7, "survive");
  assert.ok(back.drops.some((d) => d.pack), "and it's still there next time");
});

test("a furnace smelts, a chest keeps, and what you put on guards you", () => {
  const w = newPlot(undefined, 7, "survive"), i = 5000;
  Object.assign(w.have, { ore: 2, coal: 1, "iron-body": 1, bread: 3 });
  assert.ok(cook(w, i, "ore") && stoke(w, i, "coal"));
  burn(w, 60);
  assert.equal(furnaceAt(w, i).done.iron, 2);
  collect(w, i);
  assert.equal(w.have.iron, 2);
  w.chests[9000] = {};
  stash(w, 9000, "bread");
  assert.ok(w.chests[9000].bread === 3 && !has(w, "bread"));
  fetch(w, 9000, "bread");
  assert.equal(w.have.bread, 3);
  assert.ok(putOn(w, "iron-body") && w.wear.body[0] === "iron-body");
});

test("Creative never runs out, flies, and nothing hurts", () => {
  const w = newPlot(undefined, 7, "create"), { y } = w;
  run(w, 0.05, {}, { jump: true });
  run(w, 0.05, {}, { jump: true });
  assert.ok(w.fly);
  run(w, 1, { up: 1 });
  assert.ok(w.y > y + 3);
  assert.ok(has(w, "moon-sword"));
  Object.assign(w, { fly: false });
  run(w, 4);
  assert.equal(w.hp, 20);
});

test("three lands are kept apart, and one that can't be read never takes the others with it", () => {
  const quiet = newPlot(undefined, 3), survive = newPlot(undefined, 7, "survive");
  Object.assign(survive, { day: 4 });
  survive.have.moon = 3;
  const text = plotText({ speed: 1, plot: savedPlot(quiet), survive: savedPlot(survive), create: null });
  const all = parsePlot(text);
  assert.ok(!all.broken && all.survive.day === 4 && all.create === null);
  const back = newPlot(all.survive, 7, "survive");
  assert.ok(back.have.moon === 3 && back.cells.every((c, i) => c === survive.cells[i]));
  const torn = JSON.parse(text);
  torn.survive.cells = "?";
  const rest = parsePlot(JSON.stringify(torn));
  assert.ok(rest.broken && rest.plot && !rest.survive);
  assert.match(waysIn(all)[1].says, /Day 5/);
});

test("there's something to say for everything, and the map's the size of the plot", () => {
  for (const mode of ["quiet", "survive", "create"]) {
    for (const { id, title, how, thumbs, done } of goalsOf(mode)) {
      assert.ok(kindOf(id) && title && how && typeof done === "function", title);
      assert.doesNotMatch(thumbs, /click|\b[A-Z] (makes|undoes)/i, title);
    }
    for (const phone of [false, true]) {
      const chapters = guideOf(mode, phone);
      assert.ok(chapters.length > 3 && chapters[0].name === "Moving");
      for (const { name, keys = [], facts = [], beasts = [] } of chapters) {
        assert.ok(keys.length + facts.length + beasts.length, name);
        assert.ok(facts.every(({ id, title, text }) => kindOf(id) && title && text), name);
        assert.ok(beasts.every(({ id, text }) => BEASTS[id] && text), name);
        if (phone) assert.doesNotMatch(JSON.stringify([keys, facts]), /click/i, name);
      }
    }
  }
  for (const by of [...Object.keys(BEASTS).filter((id) => BEASTS[id].bad), "water", "heat", "hunger", "fall", "burst"]) assert.notEqual(endedBy(by), "You went down.", by);
  for (const what of ["day", "near", "arrows", "water"]) assert.ok(toldBy({ type: "told", what }));
  const w = newPlot(undefined, 7, "survive");
  assert.equal(mapOf(w).length, MAP * MAP);
  assert.ok(topOf(w, 60, 60) > 10);
});

test("each way in has a scene of its own, and the land's put back after it", () => {
  const w = newPlot(undefined, 1);
  const before = w.cells.slice();
  const scenes = createScenes(w);
  const changed = () => w.cells.reduce((n, c, i) => n + (c !== before[i] ? 1 : 0), 0);
  const run = (secs) => { for (let i = 0; i < secs * 30; i += 1) { scenes.tick(1 / 30, [0, 0], [-0.5, -0.25, -0.8]); w.dirty.clear(); } };
  scenes.show("quiet", false);
  run(8);
  const grown = changed();
  assert.ok(grown > 60 && !w.beasts.length, "things have come up, and nothing's come out");
  scenes.show("survive", false);
  run(8);
  assert.ok(changed() < 12, "the garden's gone, and there are only torches");
  assert.ok(w.beasts.length > 14 && w.beasts.some(({ id }) => id === "stoneman"));
  const near = () => Math.min(...w.beasts.map((b) => Math.hypot(b.x - scenes.seat.x, b.z - scenes.seat.z)));
  assert.ok(near() > 1.5 && near() < 8, "they come close, and no closer");
  scenes.show("create", false);
  run(20);
  assert.ok(changed() > 6000 && !w.beasts.length, "a very big house");
  for (const dir of [[-0.4, -0.35, -0.85], [-0.55, -0.3, -0.78], [-0.3, -0.5, -0.8]]) {
    const was = changed();
    scenes.press(dir);
    run(3);
    assert.ok(changed() > was + 40, "a tower wherever it's pressed");
  }
  scenes.show("quiet", true);
  run(1);
  const still = changed();
  assert.ok(still > 60 && still < 900, "with less motion it's all up at once, and the house is gone");
  const kept = new Map([...w.cells.entries()].filter(([i, c]) => c !== before[i]));
  scenes.press([-0.3, -0.5, -0.8]);
  assert.ok(changed() >= kept.size);
  scenes.show("survive", true);
  scenes.show("create", true);
  assert.ok(changed() > 6000);
});

test("a flag's kept, the compass points at it, and the right tool comes to hand", () => {
  const w = newPlot(undefined, 7, "survive");
  w.flag = [Math.floor(w.x), Math.floor(w.z) - 20];
  w.yaw = 0;
  const { ticks, marks } = bearings(w);
  assert.ok(Math.abs(marks.find(({ what }) => what === "flag").at) < 2, "straight ahead");
  assert.equal(ticks.find(({ at }) => Math.abs(at) < 0.01).name, "N");
  w.yaw = Math.PI / 2; // facing west, so north's on the right
  assert.ok(Math.abs(bearings(w).ticks.find(({ name }) => name === "N").at - 90) < 0.01);
  assert.match(wayToGo(w, { x: w.flag[0], z: w.flag[1] }), /^(19|20|21) paces north$/);
  assert.deepEqual(parsePlot(plotText({ speed: 1, survive: savedPlot(w) })).survive.flag, w.flag);
  Object.assign(w, { have: { "wood-pick": 1, "stone-axe": 1, "wood-sword": 1 }, facing: null, look: { c: M.log } });
  fitTool(w);
  assert.equal(inHand(w), "stone-axe");
  w.look = { c: M.stone };
  fitTool(w);
  assert.equal(inHand(w), "wood-pick");
  w.facing = { b: {} };
  fitTool(w);
  assert.equal(inHand(w), "wood-sword");
});
