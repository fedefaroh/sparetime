import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { layoutFor } from "../src/lib/machine.js";
import { PACES, TEETH } from "../src/lib/music-box.js";
import { MOST_STRIPS } from "../src/lib/music-box-saved.js";
import { LID } from "../src/lib/music-box-tunes.js";
import { PLACES, drawMusicRoom, paneOf, planMusic } from "../src/lib/music-room.js";
import { SCENES, Turning, createStage, sceneOf, starAt } from "../src/lib/music-stage.js";
import { drawCrank, drawDeck, drawStrip, planDeck } from "../src/lib/music-works.js";
import { Light, MOST_TONES, toneGray } from "../src/lib/night-drive-light.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SIZES = [[1280, 800], [1024, 700], [1440, 900], [1920, 1080], [1600, 1035], [1024, 768], [768, 1024], [820, 1180], [600, 960], [391, 806], [375, 667], [320, 568], [360, 740], [430, 932], [844, 390], [667, 375], [932, 430], [740, 360]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const piece = (w, h) => { const p = new Light(w, h); p.level.fill(-1); return p; };

test("Music Box is a room of its own, and the old page is gone", () => {
  assert.equal(layoutFor("music-box"), "room");
  assert.equal(existsSync(new URL("../src/components/sparetime/music-box/Player.jsx", import.meta.url)), false);
  assert.doesNotMatch(read("src/components/sparetime/programs/MusicBoxProgram.jsx"), /ProgramWindow/);
});

test("everything has its own place at every size, with no scrolling", () => {
  for (const [W, H] of SIZES) {
    const plan = planMusic(W, H), page = { x: 0, y: 0, w: plan.w, h: plan.h }, name = `${W}x${H}`, { box, play } = plan;
    assert.ok(plan.h * plan.scale - H <= 4, `${name} scrolls`);
    const sets = [[box.scene, box.deck, box.crank, box.says, box.keys, box.tabs, ...box.tray.cells], [play.scene, play.teeth, play.run, play.says, play.crank, ...play.lines].filter(Boolean)];
    for (const set of sets) for (const [i, one] of set.entries()) { assert.ok(one.w > 0 && one.h > 0 && within(one, page), `${name} ${JSON.stringify(one)}`); for (const other of set.slice(i + 1)) assert.ok(apart(one, other), `${name} ${JSON.stringify([one, other])}`); }
    assert.equal(box.tray.cells.length, PLACES); assert.ok(LID.length <= PLACES && MOST_STRIPS / (PLACES - 2) <= 5);
    for (const cell of box.tray.cells) assert.ok(cell.w * plan.scale >= 60 && cell.h * plan.scale >= 60, name);
    for (const one of [box.keys, box.tabs, box.crank, box.deck]) assert.ok(one.h * plan.scale >= 44, name);
    assert.ok(box.scene.h * plan.scale >= 84, `${name} ${box.scene.h}`); assert.ok(planDeck(box.deck.w, box.deck.h).run >= 24, name);
    for (const one of play.lines) assert.ok(one.h * plan.scale >= 44, name);
    assert.ok(play.crank.w * plan.scale >= 60, name);
    assert.ok(play.step * plan.scale >= 28 && play.row * plan.scale >= (H >= 620 ? 20 : 14), `${name} ${play.row}`);
    assert.equal(play.teeth.h, play.row * TEETH); assert.equal(play.teeth.y, play.run.y + play.bar);
    for (const at of ["box", "play"]) { const room = drawMusicRoom(plan, "night", at), target = new Uint32Array(plan.w * plan.h); room.frame(target); assert.ok(target.every(Boolean), `${name} ${at}`); }
  }
});

const playing = (scene, set = () => {}) => { const turning = new Turning(scene); turning.tick(100, false); turning.curtain = 0; set(turning); return turning; };
const shown = (stage, w, h, turning) => { const target = new Uint32Array(w * h); stage.paint(target, turning); return target; };

test("every strip from the lid has a scene of its own, one that's been punched gets the dancer, and all are in Sparetime's grays", () => {
  assert.deepEqual([...LID.map(sceneOf), sceneOf({ id: "strip-3" })], SCENES);
  const grays = new Set(Array.from({ length: MOST_TONES }, (_, i) => toneGray(i)));
  for (const [w, h] of [[300, 130], [150, 38]]) { const stage = createStage(w, h), all = SCENES.map((scene) => shown(stage, w, h, playing(scene))); assert.equal(new Set(all.map((one) => one.join())).size, SCENES.length); for (const one of all) for (const value of new Set(one)) assert.ok(grays.has(value & 255)); }
});

test("the valley goes by as the crank turns, and in every scene a note lights its star and its footlight", () => {
  const [w, h] = [300, 130], stage = createStage(w, h), first = shown(stage, w, h, playing("dancer"));
  assert.deepEqual(first, shown(stage, w, h, playing("dancer"))); for (const steps of [1, -400, 9000]) assert.notDeepEqual(first, shown(stage, w, h, playing("dancer", (t) => t.go(steps))));
  for (const scene of SCENES) for (const tooth of [0, 5, 9, 14]) {
    const { x, y } = starAt(w, h, tooth), dark = playing(scene, (t) => t.tick(100, true)), lit = playing(scene, (t) => { t.ring(tooth, 100); t.tick(100, true); }), [a, b] = [shown(stage, w, h, dark), shown(stage, w, h, lit)];
    for (const at of [Math.round(y) * w + Math.floor(x), (h - 3) * w + Math.floor(x)]) assert.ok((b[at] & 255) > (a[at] & 255), `${scene} ${tooth}`);
  }
  assert.equal(new Set(Array.from({ length: TEETH }, (_, tooth) => Math.floor(starAt(w, h, tooth).x))).size, TEETH);
});

test("the curtain comes across before the scene changes, and with reduced motion there's no curtain", () => {
  const turning = playing("dancer"); turning.show("bus"); let now = 100, shut = false; for (let i = 0; i < 60; i += 1) { const was = turning.scene; turning.tick((now += 0.04), false); if (turning.scene !== was) { shut = true; assert.equal(turning.curtain, 1); } }
  assert.ok(shut); assert.equal(turning.scene, "bus"); assert.equal(turning.curtain, 0); turning.show("joy"); turning.tick(now + 0.04, true); assert.deepEqual([turning.scene, turning.curtain], ["joy", 0]);
});

test("the works show the strip that's in, the paper goes under the comb and the wheels turn", () => {
  const draw = (strip, place, gone, rung = () => 0) => { const p = piece(186, 68); drawDeck(p, strip, { place, gone, rung }); assert.ok(p.level.every((v) => v >= -0.2)); return p.level.join(); }, first = draw(LID[0], 4, 0);
  for (const other of [draw(LID[1], 4, 0), draw(LID[0], 5, 0), draw(LID[0], 4, 1), draw(LID[0], 4, 0, (tooth) => (tooth === 3 ? 1 : 0))]) assert.notEqual(first, other);
});

test("a star rings when its note sounds and not before, and the lid rests when nothing's happening", () => {
  const turning = playing("dancer"); turning.at = 0; turning.tick(5, false); turning.curtain = 0; turning.tick(5.05, false); assert.equal(turning.tick(5.1, false), false);
  turning.ring(4, 5.1, 0.5); assert.equal(turning.tick(5.3, false), false); assert.equal(turning.rung(4), 0);
  assert.equal(turning.tick(5.7, false), true); assert.ok(turning.rung(4) > 0.8); assert.equal(turning.rung(3), 0);
  assert.equal(turning.tick(9.5, false), true); assert.equal(turning.tick(9.6, false), false);
  const was = turning.gone; turning.go(3); assert.equal(turning.tick(9.7, false), true); assert.equal(turning.gone, was + 3);
  turning.push(12); let now = 9.7; for (let i = 0; i < 400; i += 1) turning.tick((now += 0.03), false); assert.equal(turning.left, 0); assert.ok(Math.abs(turning.gone - was - 15) < 0.05);
  turning.go(2); turning.tick(now + 1, true); turning.go(2); assert.equal(turning.tick(now + 2, true), false, "it holds still when asked");
});

test("a strip shows its own holes, a clean one none, and the crank is where it's turned to", () => {
  const drawn = (strip, clean) => { const p = piece(87, 57); drawStrip(p, 87, 57, strip, clean); assert.ok(p.level.every((v) => !Number.isNaN(v))); return p.level.join(); };
  assert.equal(new Set([...LID.map((strip) => drawn(strip)), drawn({ beats: 4, bars: 8, holes: [] }), drawn({ beats: 4, bars: 8, holes: [] }, true)]).size, LID.length + 2);
  const crank = (turn) => { const p = piece(80, 80); drawCrank(p, 80, turn); return p.level.join(); };
  assert.equal(new Set([0, 0.25, 0.5, 0.75].map(crank)).size, 4);
});

test("everything that can be dragged can be pressed from a keyboard, and the notes keep their time", () => {
  const [works, lid, sweep, crank, comb, tray, deck] = ["Works.jsx", "Stage.jsx", "useSweep.js", "Crank.jsx", "useComb.js", "Tray.jsx", "Deck.jsx"].map((name) => read(`src/components/sparetime/music-box/${name}`));
  assert.match(sweep, /event\.detail === 0/); assert.match(lid, /ArrowRight/); assert.match(crank, /ArrowRight/); assert.match(works, /ArrowLeft/); assert.match(works, /isHeard\("apps"\)/);
  assert.match(tray, /onClick=\{\(\) => \{ if \(!dragged\.current\) thing\.use\(\)/); assert.match(deck, /onPaper\(\)/); assert.match(comb, /AHEAD = 0\.12/); assert.match(comb, /visibilitychange/); assert.equal(PACES.length, 3);
});
