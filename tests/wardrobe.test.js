import test from "node:test";
import assert from "node:assert/strict";

const KEY = "sparetime.wardrobe.v1";
const item = (id, extra = {}) => ({ id, name: `Item ${id}`, type: "top", color: "Blue", ...extra });
const wardrobe = (items, outfits = []) => JSON.stringify({ version: 1, items, outfits });

function device(initial = {}) {
  const data = new Map(Object.entries(initial));
  const storage = {
    failRead: false,
    failWrite: false,
    getItem(key) {
      if (storage.failRead) throw new Error("SecurityError");
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      if (storage.failWrite) throw new Error("QuotaExceededError");
      data.set(key, value);
    },
  };
  return { data, storage };
}
let seq = 0;
async function tab(dev) {
  const listeners = {};
  globalThis.window = { localStorage: dev.storage, addEventListener: (type, fn) => { listeners[type] = fn; } };
  const mod = await import(`../src/lib/wardrobe-store.js?tab=${seq++}`);
  mod.loadWardrobe();
  return { mod, fire: (type, event) => listeners[type](event) };
}
const stored = (dev) => JSON.parse(dev.data.get(KEY));

test("Wardrobe: clothes and outfits save, change and come back", async () => {
  const dev = device();
  const { mod } = await tab(dev);
  assert.equal(mod.saveItem({ name: "  Linen   shirt ", type: "top", color: "Blue" }), true);
  assert.equal(mod.saveItem({ name: "Jeans", type: "bottom", color: "Black" }), true);
  const [shirt, jeans] = mod.wardrobeState().items;
  assert.equal(shirt.name, "Linen shirt");
  assert.equal(mod.saveOutfit({ name: "Weekend", items: [shirt.id, jeans.id] }), true);
  mod.saveItem({ ...shirt, color: "White" });
  const later = (await tab(dev)).mod.wardrobeState();
  assert.deepEqual(later.items.map(({ name, color }) => [name, color]), [["Linen shirt", "White"], ["Jeans", "Black"]]);
  assert.deepEqual(later.outfits[0].items, [shirt.id, jeans.id]);
});

test("Wardrobe: incomplete clothes and outfits are refused", async () => {
  const dev = device({ [KEY]: wardrobe([item("a")]) });
  const { mod } = await tab(dev);
  assert.equal(mod.saveItem({ name: "   ", type: "top", color: "Blue" }), false);
  assert.equal(mod.saveItem({ name: "Hat", type: "hat", color: "Blue" }), false);
  assert.equal(mod.saveItem({ name: "Hat", type: "accessory", color: "Plaid" }), false);
  assert.equal(mod.saveOutfit({ name: "Empty", items: [] }), false);
  assert.equal(mod.saveOutfit({ name: "Unknown", items: ["gone"] }), false);
  assert.equal(mod.saveOutfit({ name: "", items: ["a"] }), false);
  assert.equal(dev.data.get(KEY), wardrobe([item("a")]));
});

test("Wardrobe: deleting clothes takes them out of outfits; deleting an outfit keeps the clothes", async () => {
  const dev = device({ [KEY]: wardrobe([item("a"), item("b")], [{ id: "x", name: "X", items: ["a", "b"] }, { id: "y", name: "Y", items: ["a"] }]) });
  const { mod } = await tab(dev);
  assert.equal(mod.deleteItem("a"), true);
  assert.deepEqual(stored(dev).outfits.map((outfit) => outfit.items), [["b"], []]);
  assert.notEqual(mod.parseWardrobe(dev.data.get(KEY)), null, "an emptied outfit still loads");
  mod.deleteOutfit("x");
  assert.deepEqual([stored(dev).items.length, stored(dev).outfits.length], [1, 1]);
});

test("Wardrobe: a failed save changes nothing", async () => {
  const dev = device({ [KEY]: wardrobe([item("a")]) });
  const { mod } = await tab(dev);
  dev.storage.failWrite = true;
  assert.equal(mod.saveItem(item("b")), false);
  assert.equal(mod.deleteItem("a"), false);
  assert.deepEqual(mod.wardrobeState().items, [item("a")]);
});

test("Wardrobe: unreadable, newer or blocked storage is never written over", async () => {
  for (const raw of ["{bad", "null", '{"version":2,"items":[],"outfits":[]}', wardrobe([item("a"), item("a")]), wardrobe([item("a", { color: 3 })])]) {
    const dev = device({ [KEY]: raw });
    const { mod } = await tab(dev);
    assert.equal(mod.wardrobeState().phase, "unreadable", raw);
    assert.equal(mod.saveItem(item("b")), false);
    assert.equal(dev.data.get(KEY), raw);
    assert.equal(mod.startNewWardrobe(), true);
    assert.ok([...dev.data].some(([key, value]) => key.startsWith("sparetime.wardrobe.backup.") && value === raw));
  }
  const dev = device({ [KEY]: wardrobe([item("a")]) });
  dev.storage.failRead = true;
  const { mod } = await tab(dev);
  dev.storage.failRead = false;
  assert.equal(mod.saveItem(item("b")), false);
  mod.retryWardrobe();
  assert.equal(mod.wardrobeState().items.length, 1);
});

test("Wardrobe: another tab's change is picked up before this one saves", async () => {
  const dev = device();
  const { mod, fire } = await tab(dev);
  fire("storage", { key: KEY, newValue: wardrobe([item("a")]) });
  mod.saveItem(item("b"));
  assert.deepEqual(stored(dev).items.map(({ id }) => id), ["a", "b"]);
});
