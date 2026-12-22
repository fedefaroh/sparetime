import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  APPEARANCES,
  APPEARANCE_BOOT_SCRIPT,
  APPEARANCE_KEY,
  applyAppearance,
  parseAppearance,
  resolveAppearance,
} from "../src/lib/appearance.js";
import {
  DEFAULT_ORDER,
  PROGRAM_ORDER_KEY,
  defaultArrangement,
  mergeOrder,
  moveItem,
  orderPrograms,
  parseOrder,
  reconcileDraft,
} from "../src/lib/program-order.js";
import { emptySlots, libraryPrograms, slotCount } from "../src/lib/machine.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ids = (list) => list.map((program) => program.id);
const ALL_PAID = new Set(["signal-room", "mothlight", "photo-booth", "pattern-maker", "last-kick"]);
const APPROVED = [
  "notes", "calendar", "clock", "calculator", "internet",
  "camera", "pixel-draw", "photo-booth", "pattern-maker",
  "tic-tac-toe", "mothlight", "last-kick", "signal-room",
  "radio", "video", "more-programs", "settings",
];

// Runs the boot script against a fake browser and returns what it set on <html>.
function boot(stored, systemDark, { failStorage = false } = {}) {
  const root = { dataset: {}, style: {} };
  const storage = { getItem: () => { if (failStorage) throw new Error("blocked"); return stored; } };
  const win = { matchMedia: () => ({ matches: systemDark }) };
  new Function("localStorage", "window", "document", APPEARANCE_BOOT_SCRIPT)(storage, win, { documentElement: root });
  return root;
}

// ---------- Appearance ----------

test("1E appearance: Light is the default and invalid values fall back to Light", () => {
  assert.equal(APPEARANCE_KEY, "sparetime.appearance");
  assert.deepEqual(APPEARANCES, ["light", "dark", "system"]);
  for (const raw of [null, undefined, "", "Dark", "auto", "{}", "true"]) assert.equal(parseAppearance(raw), "light", String(raw));
  for (const value of APPEARANCES) assert.equal(parseAppearance(value), value);
});

test("1E appearance: explicit Light and Dark ignore the system; System follows it", () => {
  assert.equal(resolveAppearance("light", true), "light");
  assert.equal(resolveAppearance("dark", false), "dark");
  assert.equal(resolveAppearance("system", true), "dark");
  assert.equal(resolveAppearance("system", false), "light");
  assert.equal(resolveAppearance("bogus", true), "light");
});

test("1E appearance: the boot script applies the saved appearance before paint, safely", () => {
  assert.equal(boot("dark", false).dataset.appearance, "dark");
  assert.equal(boot("light", true).dataset.appearance, "light");
  assert.equal(boot("system", true).dataset.appearance, "dark");
  assert.equal(boot("system", false).dataset.appearance, "light");
  assert.equal(boot("nonsense", true).dataset.appearance, "light");
  assert.equal(boot(null, true).dataset.appearance, "light");
  assert.equal(boot("dark", false).style.colorScheme, "dark");
  assert.doesNotThrow(() => boot("dark", false, { failStorage: true }));
});

test("1E appearance: applied on <html> from the root, with no hydration warning", () => {
  const root = { dataset: {}, style: {} };
  applyAppearance(root, "dark");
  assert.deepEqual([root.dataset.appearance, root.style.colorScheme], ["dark", "dark"]);
  const doc = read("src/routes/__root.jsx");
  assert.match(doc, /<html lang="en" suppressHydrationWarning>/);
  assert.match(doc, /dangerouslySetInnerHTML=\{\{ __html: APPEARANCE_BOOT_SCRIPT \}\}/);
});

test("1E appearance: one owner; System listens only while chosen and removes its listener", () => {
  const hook = read("src/hooks/useAppearanceState.js");
  assert.match(hook, /if \(choice !== "system" \|\| !window\.matchMedia\) return;/);
  assert.match(hook, /media\.addEventListener\?\.\("change", onChange\)/);
  assert.match(hook, /return \(\) => media\.removeEventListener\?\.\("change", onChange\)/);
  assert.match(hook, /writeStoredString\(APPEARANCE_KEY, value\)/);
  // Nothing is applied until storage is read, so the boot script's choice stays.
  assert.match(hook, /if \(choice !== null\) applyAppearance\(document\.documentElement, resolvedAppearance\)/);
  assert.match(read("src/components/sparetime/PreferencesProvider.jsx"), /useAppearanceState\(setSaveFailed\)/);
  for (const file of ["src/components/sparetime/Desktop.jsx", "src/components/sparetime/Machine.jsx", "src/components/sparetime/ProgramWindow.jsx"]) {
    assert.ok(!/useAppearanceState|data-appearance/.test(read(file)), file);
  }
});

test("1E appearance: light palette preserved, dark palette as approved, categories unchanged, no inversion", () => {
  const css = read("src/index.css");
  const light = css.match(/:root,\s*\.st-appearance-light \{([\s\S]*?)\n  \}/)[1];
  const dark = css.match(/:root\[data-appearance="dark"\],\s*\.st-appearance-dark \{([\s\S]*?)\n  \}/)[1];
  for (const [name, value] of [["paper", "#f3efe4"], ["surface", "#fbf8f0"], ["ink", "#12110f"], ["casing", "#dcd6c8"], ["display", "#15161c"], ["tile", "#efebe0"]]) {
    assert.match(light, new RegExp(`--st-${name}: ${value};`), name);
  }
  for (const [name, value] of [["casing", "#25262a"], ["casing-edge", "#38393d"], ["display", "#111216"], ["tile", "#303136"], ["surface", "#1e1f23"], ["ink", "#eae7df"]]) {
    assert.match(dark, new RegExp(`--st-${name}: ${value};`), name);
  }
  for (const [name, value] of [["everyday", "#8db4ff"], ["make", "#ffc93c"], ["play", "#ff8b6a"], ["listen", "#7fd3a6"], ["system", "#c9c2b2"]]) {
    assert.match(light, new RegExp(`--st-cat-${name}: ${value};`));
    assert.match(dark, new RegExp(`--st-cat-${name}: ${value};`));
  }
  assert.ok(!/filter:\s*invert/.test(css));
  // Ink stays dark on category colors in both appearances.
  assert.match(css, /background-color: var\(--st-tile-color, var\(--st-tile\)\);\s*color: var\(--st-on-color\);/);
});

test("1E appearance: game artwork and drawings never follow the appearance", () => {
  assert.ok(!/getComputedStyle/.test(read("src/lib/mothlight-draw.js")));
  for (const file of ["src/lib/pixel-draw-math.js", "src/lib/pattern-math.js", "src/lib/photo-strip.js", "src/lib/camera-image.js"]) {
    assert.ok(!/appearance|getComputedStyle/.test(read(file)), file);
  }
});

// ---------- Program order ----------

test("1E order: default order is the approved Phase 1D order", () => {
  assert.equal(PROGRAM_ORDER_KEY, "sparetime.program-order");
  assert.deepEqual(DEFAULT_ORDER, APPROVED);
  assert.deepEqual(ids(orderPrograms(libraryPrograms({ owned: ALL_PAID, testAccess: true }), null)), APPROVED);
});

test("1E order: stored values are validated (duplicates, unknown, malformed)", () => {
  assert.deepEqual(parseOrder('["notes","notes","clock"]'), ["notes", "clock"]);
  assert.deepEqual(parseOrder('["falcon","notes",4,null,"window-test"]'), ["notes"]);
  for (const raw of [null, "", "{", '"notes"', "{}", "[]", '["falcon"]']) assert.equal(parseOrder(raw), null, String(raw));
});

test("1E order: a custom order arranges visible programs; missing ones follow in default order", () => {
  const order = parseOrder(JSON.stringify(["settings", "radio", "notes"]));
  const shown = ids(orderPrograms(libraryPrograms(), order));
  assert.deepEqual(shown.slice(0, 3), ["settings", "radio", "notes"]);
  assert.deepEqual(shown.slice(3), APPROVED.filter((id) => libraryPrograms().some((p) => p.id === id) && !["settings", "radio", "notes"].includes(id)));
});

test("1E order: access decides visibility; order can never reveal a program", () => {
  const order = ["mothlight", "signal-room", "notes"];
  const guest = ids(orderPrograms(libraryPrograms(), order));
  assert.equal(guest.length, 12);
  assert.ok(!guest.includes("mothlight") && !guest.includes("signal-room"));
  assert.equal(guest[0], "notes");
});

test("1E order: newly available programs join the end without rearranging the rest", () => {
  const saved = mergeOrder(null, ids(orderPrograms(libraryPrograms(), ["video", "notes"])));
  const before = ids(orderPrograms(libraryPrograms(), saved));
  const after = ids(orderPrograms(libraryPrograms({ owned: new Set(["signal-room"]) }), parseOrder(JSON.stringify(saved))));
  assert.deepEqual(after.filter((id) => id !== "signal-room"), before);
  assert.equal(after[after.length - 1], "signal-room");
});

test("1E order: saving keeps the places of programs not shown now", () => {
  const stored = ["mothlight", "clock", "notes"];
  const visible = ids(orderPrograms(libraryPrograms(), stored));
  const edited = moveItem(visible, 0, 1); // clock after notes
  const next = mergeOrder(stored, edited);
  assert.equal(next[0], "mothlight");
  assert.deepEqual(next.slice(1, 3), ["notes", "clock"]);
  assert.equal(new Set(next).size, next.length);
  assert.ok(!next.includes("signal-room")); // never saved, so it will join the end when available
});

test("1E order: draft reconciliation, moves, default arrangement and empty slots", () => {
  assert.deepEqual(reconcileDraft(["clock", "gone", "notes"], ["notes", "clock", "radio"]), ["clock", "notes", "radio"]);
  assert.deepEqual(moveItem(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
  const same = ["a", "b"];
  assert.equal(moveItem(same, 0, 5), same);
  assert.equal(moveItem(same, -1, 0), same);
  assert.deepEqual(defaultArrangement(["settings", "notes", "radio"]), ["notes", "radio", "settings"]);
  const visible = orderPrograms(libraryPrograms({ testAccess: true }), ["video", "notes"]);
  assert.equal(slotCount(visible.length), 18);
  assert.equal(emptySlots(visible.length), 2);
});

test("1E order: one derivation for the environment and Settings; positions kept for the open program", () => {
  const hook = read("src/hooks/useLibraryPrograms.js");
  assert.match(hook, /orderPrograms\(libraryPrograms\(\{ owned, testAccess: testAccess === true \}\), programOrder\)/);
  const desktop = read("src/components/sparetime/Desktop.jsx");
  assert.match(desktop, /const programs = useLibraryPrograms\(\);/);
  assert.ok(!/libraryPrograms\(/.test(desktop));
  assert.match(read("src/hooks/useOrderEditor.js"), /useLibraryPrograms\(\)/);
  const library = read("src/components/sparetime/ProgramLibrary.jsx");
  assert.match(library, /active=\{program\.id === activeId\}/);
});

test("1E order: Done saves, Cancel discards, Restore clears only the order key", () => {
  const state = read("src/hooks/useProgramOrderState.js");
  assert.match(state, /writeStoredString\(PROGRAM_ORDER_KEY, JSON\.stringify\(next\)\)/);
  const restore = state.match(/const restoreProgramOrder = useCallback\(\(\) => \{([\s\S]*?)\}, \[setSaveFailed\]\);/)[1];
  assert.deepEqual([...restore.matchAll(/writeStored\w+\((\w+)/g)].map((m) => m[1]), ["PROGRAM_ORDER_KEY"]);
  const editor = read("src/hooks/useOrderEditor.js");
  const cancel = editor.match(/cancel: \(\) => \{([\s\S]*?)\},/)[1];
  assert.ok(!/save|restore/i.test(cancel.replace(/"[^"]*"/g, "")));
  assert.match(editor.match(/done: \(\) => \{([\s\S]*?)\},/)[1], /saveProgramOrder\(ids\)/);
  assert.match(read("src/components/sparetime/settings/ProgramOrderSettings.jsx"), /role="alertdialog" aria-label="Restore default order"/);
});

test("1E order: rearranging is deliberate, accessible and never opens programs", () => {
  const row = read("src/components/sparetime/settings/OrderRow.jsx");
  assert.match(row, /aria-label=\{`Move \$\{program\.name\} earlier`\}/);
  assert.match(row, /aria-label=\{`Move \$\{program\.name\} later`\}/);
  assert.match(row, /\{\.\.\.\(editing \? dragProps : \{\}\)\}/);
  assert.ok(!/onOpen|navigate|Link/.test(row));
  assert.match(read("src/components/sparetime/settings/ProgramOrderSettings.jsx"), /aria-live="polite"/);
  // The ordinary library stays free of editing controls.
  assert.ok(!/draggable|Move .* earlier/.test(read("src/components/sparetime/ProgramLibrary.jsx") + read("src/components/sparetime/ProgramIcon.jsx").replace("draggable={false}", "")));
});

// ---------- Preservation ----------

test("1E preservation: existing preference keys and Settings behaviour kept", () => {
  const provider = read("src/components/sparetime/PreferencesProvider.jsx");
  assert.match(provider, /const KEY_CURSOR = "sparetime\.cursor";/);
  assert.match(provider, /const KEY_TRAIL = "sparetime\.cursor-trail";/);
  const settings = read("src/components/sparetime/programs/SettingsProgram.jsx");
  assert.match(settings, /onClick=\{restoreDefaults\}/);
  assert.match(settings, /<AppearanceSettings \/>[\s\S]*<ProgramOrderSettings \/>[\s\S]*<PointerSettings \/>/);
  const pointer = read("src/components/sparetime/settings/PointerSettings.jsx");
  assert.match(pointer, /CURSOR_IDS\.map/);
  assert.match(pointer, /Hidden while reduced motion is on\./);
  const sparetime = read("src/components/sparetime/SparetimeProvider.jsx");
  assert.match(sparetime, /"sparetime\.entered"/);
  assert.match(sparetime, /"sparetime\.reduce-motion"/);
});