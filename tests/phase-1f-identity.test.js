import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { APPEARANCE_KEY, parseAppearance, resolveAppearance } from "../src/lib/appearance.js";
import { PROGRAM_ORDER_KEY, orderPrograms, parseOrder } from "../src/lib/program-order.js";
import { CATEGORIES, PROGRAM_META, layoutFor, libraryPrograms } from "../src/lib/machine.js";

// Phase 1F — Visual Identity Consolidation. Source-level and rule-level
// checks; they do not replace browser inspection of the rendered app.

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("src/index.css");
const block = (selector) => css.match(new RegExp(`${selector} \\{([\\s\\S]*?)\\n  \\}`))[1];
const LIGHT = block(":root,\\s*\\.st-appearance-light");
const DARK = block(':root\\[data-appearance="dark"\\],\\s*\\.st-appearance-dark');
const token = (palette, name) => palette.match(new RegExp(`--st-${name}: (#[0-9a-f]{6});`))[1];

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

function sourceFiles(dir) {
  const root = fileURLToPath(new URL(`../${dir}/`, import.meta.url)); // the folder may have a space in its name
  const out = [];
  const walk = (path) => {
    for (const name of readdirSync(path)) {
      const full = join(path, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(jsx|js)$/.test(name)) out.push(full);
    }
  };
  walk(root);
  return out.map((full) => ({ full, text: readFileSync(full, "utf8") }));
}

const ALL_PAID = new Set(["signal-room", "mothlight", "photo-booth", "pattern-maker"]);
const ids = (list) => list.map((p) => p.id);

// ---------- Palette and appearance ----------

test("1F palette: Light uses the approved monochrome targets", () => {
  const expected = { surface: "#f7f7f7", nav: "#eeeeee", "paper-deep": "#e5e5e5", selected: "#d5d5d5", ink: "#171717", "ink-soft": "#666666", primary: "#171717", "on-primary": "#f7f7f7" };
  for (const [name, value] of Object.entries(expected)) assert.equal(token(LIGHT, name), value, name);
});

test("1F palette: Dark uses the approved charcoal targets", () => {
  const expected = { app: "#171717", nav: "#202020", surface: "#242424", selected: "#383838", ink: "#f7f7f7", primary: "#e5e5e5", "on-primary": "#171717" };
  for (const [name, value] of Object.entries(expected)) assert.equal(token(DARK, name), value, name);
});

test("1F palette: every system surface and text token is neutral gray (no tint)", () => {
  const neutral = ["app", "nav", "surface", "surface-2", "paper", "paper-deep", "field", "menu", "dialog", "display", "ink", "ink-soft", "ink-faint", "line", "border-strong", "hover", "pressed", "selected", "primary", "focus"];
  for (const palette of [LIGHT, DARK]) {
    for (const name of neutral) {
      const hex = token(palette, name);
      assert.ok(hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7), `${name} ${hex}`);
    }
  }
});

test("1F contrast: functional text meets WCAG AA in both appearances", () => {
  for (const [label, palette] of [["light", LIGHT], ["dark", DARK]]) {
    const pairs = [
      ["ink", "surface", 4.5], ["ink", "nav", 4.5], ["ink-soft", "surface", 4.5], ["ink-soft", "nav", 4.5], ["ink-faint", "surface", 4.5],
      ["on-primary", "primary", 4.5], ["selected-text", "selected", 4.5], ["display-text", "display", 4.5], ["display-soft", "display", 4.5],
      ["danger", "surface", 4.5], ["focus", "surface", 3],
    ];
    for (const [fg, bg, min] of pairs) {
      const ratio = contrast(token(palette, fg), token(palette, bg));
      assert.ok(ratio >= min, `${label} ${fg} on ${bg}: ${ratio.toFixed(2)}`);
    }
  }
});

test("1F appearance: default, dark and System resolution and persistence are unchanged", () => {
  assert.equal(APPEARANCE_KEY, "sparetime.appearance");
  assert.equal(parseAppearance(null), "light");
  assert.equal(parseAppearance("dark"), "dark");
  assert.equal(parseAppearance("sepia"), "light");
  assert.equal(resolveAppearance("system", true), "dark");
  assert.equal(resolveAppearance("system", false), "light");
  assert.equal(resolveAppearance("light", true), "light");
  assert.match(read("src/routes/__root.jsx"), /APPEARANCE_BOOT_SCRIPT/);
  // Changing appearance is an attribute change only: no navigation or data in the environment reads it.
  for (const file of ["Desktop", "Machine", "ProgramWindow", "ProgramLibrary", "SystemHeader", "SystemBar"]) {
    assert.ok(!/useAppearanceState|data-appearance|navigate\(.*appearance/.test(read(`src/components/sparetime/${file}.jsx`)), file);
  }
});

// ---------- Monochrome shared interface ----------

test("1F identity: the system interface never uses category colors", () => {
  for (const { full, text } of sourceFiles("src/components")) {
    if (full.includes("/components/ui/")) continue;
    assert.ok(!/--st-cat-|program\.color|--st-tile-color|--st-program-color/.test(text), full);
  }
  assert.ok(!/var\(--st-cat-/.test(css.replace(/--st-cat-[a-z]+: #[0-9a-f]{6};/g, "")), "no CSS rule paints a category color");
  for (const category of Object.values(CATEGORIES)) assert.equal(category.color, undefined);
});

test("1F identity: no raised arcade edges, press displacement or cartridge styles remain", () => {
  assert.ok(!/st-tile|st-edge|st-radius-corner|st-button-close|st-button-make/.test(css));
  assert.ok(!/box-shadow:\s*0 var/.test(css));
  for (const { full, text } of sourceFiles("src/components/sparetime")) {
    assert.ok(!/active:translate-y-px|border-2 |border-4 |st-tile|st-button-make|st-button-close/.test(text), full);
  }
});

// ---------- Program Library ----------

test("1F library: order, access filtering and identifiers are unchanged", () => {
  const custom = parseOrder(JSON.stringify(["settings", "radio", "notes"]));
  assert.deepEqual(ids(orderPrograms(libraryPrograms(), custom)).slice(0, 3), ["settings", "radio", "notes"]);
  const guest = ids(orderPrograms(libraryPrograms(), ["mothlight", "notes"]));
  assert.ok(!guest.includes("mothlight"), "order never reveals a program");
  assert.equal(ids(libraryPrograms({ owned: ALL_PAID, testAccess: true })).length, 15);
  assert.equal(PROGRAM_ORDER_KEY, "sparetime.program-order");
});

test("1F library: the open program is a selected row; selecting it again does nothing", () => {
  const icon = read("src/components/sparetime/ProgramIcon.jsx");
  assert.match(icon, /aria-current=\{active \? "page" : undefined\}/);
  assert.match(icon, /if \(!event\.repeat\) onOpen\(program\)/);
  const desktop = read("src/components/sparetime/Desktop.jsx");
  assert.match(desktop, /if \(program\.id === activeId \|\| resolve\(program\.id\)\.status === "unknown"\) return;/);
  assert.match(desktop, /return activate\(async \(\) => \{/, "repeated input becomes one navigation");
  assert.match(css, /\.st-nav-item\[aria-current="page"\] \{\s*background-color: var\(--st-selected\);\s*font-weight: 600;/);
});

test("1F library: a labelled navigation landmark with unique ids; the drawer copy carries none", () => {
  const library = read("src/components/sparetime/ProgramLibrary.jsx");
  assert.match(library, /<nav aria-label="Programs"/);
  assert.match(library, /withId=\{!inDrawer\}/);
  assert.match(read("src/components/sparetime/ProgramIcon.jsx"), /id=\{withId \? `program-\$\{program\.id\}` : undefined\}/);
});

// ---------- Responsive navigation ----------

test("1F responsive: small screens reach programs through a modal drawer that keeps the program open", () => {
  const drawer = read("src/components/sparetime/ProgramDrawer.jsx");
  assert.match(drawer, /@radix-ui\/react-dialog/, "a genuine dialog: focus trap, Escape and focus return");
  assert.match(drawer, /<Dialog\.Title/);
  assert.match(drawer, /aria-label="Programs"/);
  assert.match(drawer, /min-\[900px\]:hidden/);
  assert.match(drawer, /switching\.current = program\.id !== activeId;/);
  assert.match(drawer, /if \(switching\.current\) event\.preventDefault\(\);/, "the switched-to program keeps focus");
  assert.ok(!/closeProgram|navigate/.test(drawer), "opening the drawer never closes the program");
  // The persistent desktop library has no focus trap.
  assert.ok(!/FocusScope|Dialog/.test(read("src/components/sparetime/ProgramLibrary.jsx")));
  // Layout: library hidden on small screens with a program open, persistent from 900px.
  assert.match(css, /\.st-machine:not\(\[data-layout="home"\]\) \.st-machine-library \{ display: none; \}/);
  assert.match(css, /@media \(min-width: 900px\) \{\s*\.st-machine,\s*\.st-machine:not\(\[data-layout="home"\]\) \{/);
});

test("1F header and status: home through the existing close action; Radio stays in the status bar", () => {
  const header = read("src/components/sparetime/SystemHeader.jsx");
  assert.match(header, /onClick=\{onHome\}/);
  assert.match(header, /<header className="st-machine-head/);
  const bar = read("src/components/sparetime/SystemBar.jsx");
  assert.match(bar, /<RadioDock \/>/);
  assert.match(read("src/components/sparetime/RadioDock.jsx"), /from "@\/lib\/playback"/);
  assert.match(read("src/components/sparetime/ProgramWindow.jsx"), /onClick=\{requestClose\}[^>]*>\s*Close/);
});

// ---------- Workspace and content ----------

test("1F workspace: Home, Pocket, Page and Stage classifications are preserved", () => {
  assert.equal(layoutFor(null), "home");
  const counts = PROGRAM_META.reduce((acc, meta) => ({ ...acc, [meta.layout]: (acc[meta.layout] ?? 0) + 1 }), {});
  assert.ok(counts.pocket && counts.page && counts.stage);
  for (const [id, layout] of [["tic-tac-toe", "pocket"], ["calculator", "room"], ["notes", "room"], ["radio", "room"], ["calendar", "room"], ["clock", "room"], ["camera", "stage"], ["photo-booth", "stage"], ["video", "stage"], ["settings", "room"], ["more-programs", "room"]]) {
    assert.equal(layoutFor(id), layout, id);
  }
  for (const layout of ["pocket", "page", "stage", "room"]) assert.match(css, new RegExp(`\\.st-machine(:is\\(.*)?\\[data-layout="${layout}"\\]`));
});

test("1F content: drawings, patterns, photos and strips keep their own colors", () => {
  assert.match(read("src/lib/photo-strip.js"), /ctx\.fillStyle = "#ffffff";/);
  assert.match(read("src/lib/photo-strip.js"), /ctx\.strokeStyle = "#000000";/);
  // Camera writes black or white straight into the pixels.
  assert.match(read("src/lib/camera-image.js"), /\? 255 : 0;\s*data\[i\] = value;/);
  assert.ok(!/var\(--st/.test(read("src/lib/camera-image.js")));
  for (const file of ["pixeldraw/PixelCanvas.jsx", "pattern/TileEditor.jsx", "pattern/PatternPreview.jsx"]) {
    assert.match(read(`src/components/sparetime/${file}`), /bg-white/, `${file} canvas stays white`);
  }
  assert.ok(!/filter:\s*invert|grayscale\(/.test(css), "no global recoloring of content");
  // Icons keep their files; the mask only paints them in the text color.
  assert.match(read("src/components/sparetime/ProgramGlyph.jsx"), /--st-glyph-src/);
  assert.match(read("src/lib/programs.js"), /\{ id: "notes", name: "Notes", icon: "\/icons\/notes\.svg" \}/);
});

// ---------- Preservation ----------

test("1F preservation: storage keys, entrance words and routes are unchanged", () => {
  assert.match(read("src/hooks/useHomePreview.js"), /"sparetime\.home-preview"/);
  const provider = read("src/components/sparetime/SparetimeProvider.jsx");
  assert.match(provider, /"sparetime\.entered"/);
  assert.match(provider, /"sparetime\.reduce-motion"/);
  const prefs = read("src/components/sparetime/PreferencesProvider.jsx");
  assert.match(prefs, /"sparetime\.cursor"/);
  assert.match(prefs, /"sparetime\.cursor-trail"/);
  const entrance = read("src/components/sparetime/Entrance.jsx");
  assert.match(entrance, /Come in/);
  assert.match(entrance, /A quiet little computer for spare moments\./);
  assert.match(read("src/routes/program.$programId.jsx"), /<Desktop activeId=\{programId\}>/);
  assert.match(read("docs/design/SPARETIME-DESIGN-SYSTEM.md"), /future programs must inherit/i);
});