import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BURIED, EDGE, H, LAST, M, MATS, N, SHAPES, at, grewOf, matOf, newLand } from "../src/lib/plot-land.js";
import { meshOf } from "../src/lib/plot-mesh.js";
import { MAKES, canMake, hold, inHand, make, newPlot, savedPlot, step, topOf, undo, wait, weather } from "../src/lib/plot-rules.js";
import { CELLS, PLOT_ASIDE, PLOT_KEY, packCells, parsePlot, plotText, unpackCells } from "../src/lib/plot-saved.js";
import { plotRain, plotSound, quietPlot } from "../src/lib/plot-sound.js";
import { goalsOf } from "../src/lib/plot-guide.js";
import { clockOf, foundWords, handOf, hintFor, lookedAt, madeFrom } from "../src/lib/plot-words.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";
import { UNREADABLE, savedWork } from "../src/lib/saved-work.js";

const run = (w, seconds, doing = {}, once = {}) => {
  const heard = [];
  for (let i = 0; i < seconds * 120; i += 1) {
    step(w, { mx: 0, my: 0, dyaw: 0, dpitch: 0, ...doing, ...(i ? {} : once) }, 1 / 120);
    heard.push(...w.events.splice(0));
  }
  return heard;
};
const keep = (w) => parsePlot(plotText({ speed: 1, plot: savedPlot(w) })).plot;
/** Out on clear, level ground, looking down in front of you. */
const inTheOpen = (w) => {
  for (let z = 40; z < 95; z += 1) {
    for (let x = 40; x < 95; x += 1) {
      const y = topOf(w, x, z);
      let clear = true;
      for (let a = -3; a <= 3; a += 1) for (let b = -3; b <= 3; b += 1) clear &&= topOf(w, x + a, z + b) === y && matOf(w.cells[at(x + a, y - 1, z + b)]) === M.turf;
      if (clear) return Object.assign(w, { x: x + 0.5, y, z: z + 0.5, yaw: 0, pitch: -0.9 });
    }
  }
  throw new Error("nowhere clear");
};
const dugOut = () => {
  const w = inTheOpen(newPlot());
  run(w, 0.1);
  run(w, 1.5, { dig: 1 });
  assert.ok(w.count.dug > 0);
  return w;
};

test("the land is the same land it was the first day, or saved plots would come back wrong", () => {
  const cells = newLand();
  assert.equal(cells.length, CELLS);
  assert.equal(N * N * H, CELLS);
  // Only the field itself could be changed when the first plots were saved, so that's the part that has to stay as it was.
  const field = createHash("sha1");
  for (let y = 0; y < 48; y += 1) for (let z = EDGE; z <= LAST; z += 1) for (let x = EDGE; x <= LAST; x += 1) field.update(`${cells[at(x, y, z)]},`);
  assert.equal(field.digest("hex").slice(0, 12), "c1cbf493476c");
  assert.deepEqual(newLand(), cells);
  assert.equal(new Set([...BURIED.values()].filter((id) => id !== "bulbs")).size, 12);
});

test("walking, jumping, digging, laying and taking it back", () => {
  const w = inTheOpen(newPlot());
  const from = w.z;
  run(w, 0.4, { my: 1 });
  assert.ok(w.z < from - 1, "forwards is the way you’re looking");
  assert.ok(run(w, 1.2, {}, { jump: true }).some(({ type }) => type === "land"));
  run(w, 1, { dig: 1 });
  const { dug } = w.count;
  assert.ok(dug > 0);
  for (let i = 0; i < dug; i += 1) assert.ok(undo(w));
  assert.equal(savedPlot(w).cells.length, 0, "all put back");
  hold(w, "boards");
  const had = w.have.boards;
  run(w, 0.1);
  run(w, 0.05, { lay: 1 }, { laid: true });
  assert.equal(w.count.laid, 1);
  assert.equal(w.have.boards, had - 1);
  undo(w);
  assert.equal(w.have.boards, had);
});

test("a plot comes back exactly as it was left", () => {
  const w = dugOut();
  hold(w, "lamp");
  run(w, 0.05, { lay: 1 }, { laid: true });
  const again = newPlot(keep(w));
  assert.deepEqual(again.cells, w.cells);
  assert.deepEqual(again.light, w.light);
  assert.deepEqual(again.have, w.have);
  assert.deepEqual(again.row, w.row);
  assert.deepEqual([again.day, again.seed, again.slot >= 0], [w.day, w.seed, true]);
  assert.ok(Math.hypot(again.x - w.x, again.z - w.z) < 0.01);
});

test("saved cells are small, and anything damaged is noticed or put right, never believed", () => {
  const cells = [[0, 5], [1, 5], [2, 0], [900, 77], [CELLS - 1, 8191]];
  assert.deepEqual(unpackCells(packCells(cells)), cells);
  assert.deepEqual(unpackCells(packCells([])), []);
  assert.deepEqual(unpackCells(packCells([[7, 3]])), [[7, 3]]);
  for (const bad of [null, 4, "zzzzz:1", "1", "0:1,0:2", "a:1,,b", "1:zzz", "-1:4", "1:2;3"]) assert.equal(unpackCells(bad), null, String(bad));
  assert.deepEqual(parsePlot(null), { speed: 1, plot: null, survive: null, create: null, broken: false });
  assert.deepEqual(parsePlot(plotText({ speed: 2, plot: null })), { speed: 2, plot: null, survive: null, create: null, broken: false });
  for (const bad of ["{", "[]", "null", "7", '{"version":2}', '{"version":1,"plot":{"cells":"?"}}']) assert.ok(parsePlot(bad).broken, bad);
  const odd = parsePlot(JSON.stringify({ version: 1, speed: "x", plot: { cells: "0:1r,1", day: -4, seed: 1e9, hour: 99, told: [1, "plant"], have: { toString: 4, boards: -2, stone: 1.5, clay: 3, water: 9, nothing: 2, __proto__: { log: 9 } }, row: ["boards", "nope", 7, "toString"], me: [1e9, -40, 60, 1] } })).plot;
  const w = newPlot(odd);
  assert.deepEqual(Object.entries(w.have).filter(([, n]) => n > 0), [["clay", 3]]);
  assert.deepEqual(w.row, ["boards", ...Array(8).fill(null)]);
  assert.deepEqual(w.told, ["plant"]);
  assert.ok(w.x <= LAST + 1 && w.y >= 1);
  run(w, 1, { my: 1, dig: 1 });
  assert.ok([w.x, w.y, w.z].every(Number.isFinite));
  // Numbers no block has are nothing at all, and the very bottom can’t be changed.
  const other = newPlot({ ...odd, cells: [[0, 0], [at(60, 30, 60), 63], [at(61, 30, 60), M.stone]] });
  assert.deepEqual(savedPlot(other).cells, [[at(61, 30, 60), M.stone]]);
  assert.ok(other.cells.every((c) => MATS[matOf(c)] !== undefined || !c));
});

test("everything that can be made is made from things there are, and only when you’ve got them", () => {
  const w = newPlot();
  for (const one of MAKES) {
    for (const id of [...Object.keys(one.of), one.gives[0]]) assert.ok(M[id] > 0, id);
    w.have = {};
    assert.ok(!canMake(w, one) && !make(w, one));
    w.have = { ...one.of };
    assert.ok(make(w, one));
    assert.equal(w.have[one.gives[0]], one.gives[1]);
    assert.ok(madeFrom(one).length >= 3);
  }
});

test("what’s planted grows while you wait, and is still growing after closing", () => {
  let w = inTheOpen(newPlot(undefined, 4));
  w.have.acorn = 1;
  hold(w, "acorn");
  run(w, 0.1);
  run(w, 0.05, { lay: 1 }, { laid: true });
  assert.equal(w.growing.size, 1);
  w = newPlot(keep(w), 4);
  assert.equal(w.growing.size, 1, "it’s remembered");
  Object.assign(w, { z: w.z + 3, y: topOf(w, Math.floor(w.x), Math.floor(w.z + 3)) }); // nothing comes up where somebody’s standing
  const logs = () => w.cells.filter((c) => matOf(c) === M.log && grewOf(c)).length;
  const before = logs();
  for (let i = 0; i < 8 && logs() === before; i += 1) wait(w, 7);
  assert.ok(logs() > before, "there’s a tree");
});

test("waiting stops when it says, by day for rain", () => {
  const w = newPlot(undefined, 12);
  wait(w, 18.4);
  assert.ok(Math.abs(w.hour - 18.4) < 0.3);
  wait(w, 0, (now) => weather(now).rain > 0.6 && now.hour > 7 && now.hour < 16);
  assert.ok(weather(w).rain > 0.6 && w.hour > 7 && w.hour < 16);
  assert.match(clockOf(w), /^\d+:\d0 [ap]m · /);
});

test("whatever anybody does for a minute and a half, nothing goes wrong", () => {
  let seed = 1;
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const w = newPlot(undefined, 3);
  for (let i = 0; i < 360; i += 1) {
    run(w, 0.25, { mx: any() * 2 - 1, my: any() * 1.6 - 0.5, dyaw: (any() - 0.5) * 0.02, dpitch: (any() - 0.5) * 0.01, dig: any() < 0.4, lay: any() < 0.5, up: any() < 0.3, run: any() < 0.3 }, { jump: any() < 0.4, slot: Math.floor(any() * 9), shape: any() < 0.5 ? 1 : 0, use: any() < 0.2 });
    assert.ok([w.x, w.y, w.z].every(Number.isFinite) && w.y > 0 && w.y < H);
    assert.ok(Object.values(w.have).every((n) => n >= 0));
  }
  const again = newPlot(keep(w));
  assert.deepEqual(again.cells, w.cells);
  assert.deepEqual(again.light, w.light);
});

test("every find can be described, and what’s said says what’s so", () => {
  const w = newPlot();
  for (const id of new Set(BURIED.values())) assert.ok(foundWords(w, id).length > 10, id);
  assert.equal(foundWords(w, "stone"), "");
  assert.match(foundWords(w, "key"), /in your pockets\.$/);
  w.row[8] = "key";
  assert.doesNotMatch(foundWords(w, "key"), /in your pockets/);
  hold(w, "boards");
  w.shape = 0;
  assert.ok(handOf(w).toLowerCase().endsWith(SHAPES[0].toLowerCase()));
  w.careful = true;
  assert.match(handOf(w), /treading carefully$/);
  assert.equal(inHand(w), "boards");
  w.look = { c: M.door };
  assert.notEqual(lookedAt(w, true), lookedAt(w, false));
  assert.ok(goalsOf("quiet").every(({ how, thumbs }) => how && thumbs && !/click|press [A-Z]\b/i.test(thumbs)));
  assert.match(hintFor(w, true), /robin/);
  assert.equal(hintFor(w, true), "", "once");
  assert.ok(keep(w).told.includes("robin"));
});

test("the picture is made of real shapes, and only comes with the game", () => {
  const w = newPlot();
  for (const [x, z] of [[1, 1], [4, 4], [6, 3]]) {
    const { solid } = meshOf(w, x, z);
    assert.ok(solid.ix.length > 0 && solid.at.every(Number.isFinite));
    assert.ok(Math.max(...solid.ix.slice(0, 5000)) < solid.at.length / 3);
  }
  const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
  for (const path of ["lib/plot-saved.js", "lib/plot-rules.js", "lib/plot-words.js", "lib/plot-mesh.js", "components/sparetime/plot/Field.jsx"]) assert.doesNotMatch(read(path), /from "three"|from "@\/lib\/plot-view"/, path);
  assert.doesNotMatch(read("lib/plot-saved.js"), /^import/m, "Settings can read a plot without the land");
});

test("Settings knows about a plot, deleting takes the copies put aside too, and sounds are silent without a browser", () => {
  assert.deepEqual(SAVED_DATA.plot, { keys: [PLOT_KEY], backups: PLOT_ASIDE });
  const line = (raw) => savedWork((key) => (key === PLOT_KEY ? raw : null)).find(({ program }) => program.id === "plot")?.line;
  assert.equal(line(null), undefined);
  assert.equal(line(plotText({ speed: 1, plot: savedPlot(dugOut()) })), "Your plot, as you left it");
  assert.equal(line("{"), UNREADABLE);
  assert.doesNotThrow(() => { for (const type of ["dug", "laid", "step", "found", "nothing"]) plotSound({ type, c: M.stone }); plotRain(1, false); quietPlot(); });
});

test("the mark in the middle is the mouse: it always aims, and there's no arrow or trail while you play", () => {
  const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
  assert.ok(!/toward|aim:/.test(read("components/sparetime/plot/usePlotHands.js")) && !/doing\.aim/.test(read("lib/plot-rules.js")));
  assert.match(read("components/sparetime/plot/Field.jsx"), /className="st-plot-cross" hidden=\{!playing\}/);
  const css = read("index.css");
  assert.match(css, /\.st-plot-on \{ --st-cursor: none; cursor: none; \}/);
  assert.match(css, /:root:has\(\.st-plot-on:hover\) \.st-cursor-trail \{ visibility: hidden; \}/);
});
