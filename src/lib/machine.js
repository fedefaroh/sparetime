// Presentation metadata for the Sparetime computing environment (Phase 1D).
// No React. Never a source of truth for routing, ownership or access: program
// ids are those of PROGRAM_COMPONENTS (program-registry.js), names and icons
// come from programs.js and the paid catalog, and which paid programs appear
// follows the same rule the desktop already used (owned, or development test
// access for the test-access programs).
import { MORE_PROGRAMS, RESERVED_PROGRAMS, SETTINGS_PROGRAM, TEST_ACCESS_PROGRAMS, TEST_PROGRAM } from "./programs.js";
import { PAID_PROGRAMS } from "./paid-catalog.js";

export const CATEGORIES = {
  everyday: { label: "Everyday", color: "var(--st-cat-everyday)" },
  make: { label: "Make", color: "var(--st-cat-make)" },
  play: { label: "Play", color: "var(--st-cat-play)" },
  listen: { label: "Listen and Watch", color: "var(--st-cat-listen)" },
  system: { label: "System", color: "var(--st-cat-system)" },
};

// Internal workspace layouts. Never shown to the user.
export const LAYOUTS = ["pocket", "page", "stage"];

// The Program Library, in its fixed default order.
export const PROGRAM_META = [
  { id: "notes", category: "everyday", layout: "page", description: "Write, list and keep what matters." },
  { id: "calendar", category: "everyday", layout: "pocket", description: "The month at a glance." },
  { id: "clock", category: "everyday", layout: "pocket", description: "The time, a stopwatch and a timer." },
  { id: "calculator", category: "everyday", layout: "pocket", description: "Quick sums, nothing more." },
  { id: "internet", category: "everyday", layout: "page", description: "Read pages from a small, quiet archive." },
  { id: "camera", category: "make", layout: "stage", description: "Take a photo and keep it." },
  { id: "pixel-draw", category: "make", layout: "stage", description: "Draw small pictures one pixel at a time." },
  { id: "photo-booth", category: "make", layout: "stage" },
  { id: "pattern-maker", category: "make", layout: "stage" },
  { id: "tic-tac-toe", category: "play", layout: "pocket", description: "Noughts and crosses, with the score kept." },
  { id: "mothlight", category: "play", layout: "stage" },
  { id: "last-kick", category: "play", layout: "stage" },
  { id: "signal-room", category: "play", layout: "page" },
  { id: "radio", category: "listen", layout: "pocket", description: "Quiet music while you do other things." },
  { id: "video", category: "listen", layout: "stage", description: "Short clips to watch." },
  { id: "more-programs", category: "system", layout: "page", description: "Find more programs for Sparetime." },
  { id: "settings", category: "system", layout: "pocket", description: "Appearance, program order and the cursor." },
  // Keeps its route and works as before; never shown in the Program Library.
  { id: "window-test", category: "system", layout: "page", hidden: true },
];

const DISPLAY = Object.fromEntries(
  [...RESERVED_PROGRAMS, MORE_PROGRAMS, SETTINGS_PROGRAM, TEST_PROGRAM, ...PAID_PROGRAMS].map(({ id, name, icon, blurb }) => [
    id,
    { id, name, icon, blurb },
  ]),
);
const META = Object.fromEntries(PROGRAM_META.map((meta) => [meta.id, meta]));
const PAID_IDS = new Set(PAID_PROGRAMS.map((program) => program.id));
const TEST_IDS = new Set(TEST_ACCESS_PROGRAMS.map((program) => program.id));

export const DEFAULT_PREVIEW = "notes";

/** Full presentation entry for one program, or null if it has none. */
export function programEntry(id) {
  const meta = META[id];
  const display = DISPLAY[id];
  if (!meta || !display) return null;
  return {
    id,
    name: display.name,
    icon: display.icon,
    category: meta.category,
    layout: meta.layout,
    color: CATEGORIES[meta.category].color,
    description: meta.description ?? display.blurb ?? "",
  };
}

/**
 * The visible Program Library, in order. Free programs always; a paid program
 * only when owned, or with test access for the test-access programs.
 * `owned` is a Set of program ids.
 */
export function libraryPrograms({ owned = new Set(), testAccess = false } = {}) {
  return PROGRAM_META.filter(
    (meta) => !meta.hidden && (!PAID_IDS.has(meta.id) || owned.has(meta.id) || (testAccess && TEST_IDS.has(meta.id))),
  ).map((meta) => programEntry(meta.id));
}

/** Slots complete the final group of six: 12 → 12, 17 → 18. */
export const slotCount = (visible) => Math.ceil(Math.max(0, visible) / 6) * 6;
export const emptySlots = (visible) => slotCount(visible) - Math.max(0, visible);

/** Workspace layout: "home" with no program, else the program's layout ("page" if unlisted). */
export function layoutFor(programId) {
  if (!programId) return "home";
  return META[programId]?.layout ?? "page";
}

/** Category color for a program's title bar; System for anything unlisted. */
export const colorFor = (programId) => CATEGORIES[META[programId]?.category ?? "system"].color;

/** The home preview: the remembered program when it is still visible, else Notes (or the first visible). */
export function previewProgram(rememberedId, visible) {
  return visible.find((p) => p.id === rememberedId) ?? visible.find((p) => p.id === DEFAULT_PREVIEW) ?? visible[0] ?? null;
}