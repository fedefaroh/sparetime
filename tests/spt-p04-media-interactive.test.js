import test from "node:test";
import assert from "node:assert/strict";

// A browser stand-in: one shared localStorage per test and a window per module copy.
function device() {
  const data = new Map();
  const storage = {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
  return { data, storage };
}
let seq = 0;
async function load(dev, module) {
  globalThis.window = { localStorage: dev.storage, addEventListener: () => {} };
  return import(`../src/lib/${module}.js?p04=${seq++}`);
}
const bitsOf = (module, saved) => (module === "pattern-store" ? JSON.parse(saved).cells : saved);

test("Drafts: a second beginStroke mid-stroke keeps the open stroke and still saves it", async () => {
  for (const [module, key] of [["pixel-draw-store", "sparetime.pixeldraw.v1"], ["pattern-store", "sparetime.patternmaker.v1"]]) {
    const dev = device();
    const mod = await load(dev, module);
    mod.loadDraft();
    mod.beginStroke();
    mod.paintCells([{ x: 0, y: 0 }], 1);
    mod.beginStroke(); // a second finger touches down
    mod.paintCells([{ x: 1, y: 0 }], 1);
    mod.endStroke();
    assert.equal(bitsOf(module, dev.data.get(key)).slice(0, 2), "11", `${module} saves every mark of the stroke`);
    mod.undo();
    assert.equal(bitsOf(module, dev.data.get(key)).slice(0, 2), "00", `${module} keeps it as one Undo step`);
  }
});

test("Tic-Tac-Toe: a finished round counts once; New round keeps the score; Reset score keeps the board", async () => {
  const mod = await import(`../src/lib/ttt-logic.js?p04=${seq++}`);
  const state = () => mod.getTicTacToe();
  // X wins on the top row: X 0, O 3, X 1, O 4, X 2
  [0, 3, 1, 4, 2].forEach((i) => mod.play(i));
  mod.play(5); // ignored: the round is over
  assert.deepEqual(state().score, { X: 1, O: 0, draws: 0 });

  mod.newRound();
  assert.deepEqual(state().board, Array(9).fill(null));
  assert.deepEqual(state().score, { X: 1, O: 0, draws: 0 });

  // Draw: X O X / X O O / O X X
  [0, 1, 2, 4, 3, 5, 7, 6, 8].forEach((i) => mod.play(i));
  assert.deepEqual(state().score, { X: 1, O: 0, draws: 1 });

  mod.newRound();
  mod.play(4);
  mod.resetScore();
  assert.deepEqual(state().score, { X: 0, O: 0, draws: 0 });
  assert.equal(state().board[4], "X", "Reset score leaves the board alone");
});