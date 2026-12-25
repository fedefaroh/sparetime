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
