// Presentation metadata for the Sparetime computing environment (Phase 1D).
// No React. Never a source of truth for routing, ownership or access: program
// ids are those of PROGRAM_COMPONENTS (program-registry.js), names and icons
// come from programs.js and the paid catalog, and which paid programs appear
// follows the same rule the desktop already used (owned, or development test
// access for the test-access programs).
import { MORE_PROGRAMS, RESERVED_PROGRAMS, SETTINGS_PROGRAM, TEST_ACCESS_PROGRAMS, TEST_PROGRAM } from "./programs.js";
import { PAID_PROGRAMS } from "./paid-catalog.js";
import { APP_STORE_PROGRAMS } from "./app-catalog.js";
import { isProgramListed } from "./availability.js";

// Program categories are registry metadata (Settings shows the label). Since
// Phase 1F they no longer color the system interface.
export const CATEGORIES = {
  everyday: { label: "Everyday" },
  make: { label: "Make" },
  play: { label: "Play" },
  listen: { label: "Listen and Watch" },
  system: { label: "System" },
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
  { id: "falcon", category: "play", layout: "stage", description: "Fly through an ever-tightening sky." },
  { id: "hangman", category: "play", layout: "page", description: "Find the word before the last line is drawn." },
  { id: "dice", category: "play", layout: "pocket", description: "Roll up to six dice." },
  { id: "chess", category: "play", layout: "pocket", description: "A full game for two on one screen." },
  { id: "journal", category: "everyday", layout: "page", description: "One page a day, kept on this device." },
  { id: "wardrobe", category: "everyday", layout: "page", description: "Your clothes, and outfits made from them." },
  { id: "fieldhouse", category: "everyday", layout: "page", description: "A log of your workouts and games." },
  { id: "roundhouse", category: "everyday", layout: "pocket", description: "A round timer with rests between." },
  { id: "exchange", category: "everyday", layout: "page", description: "Watch a fictional market and make simulated decisions." },
  { id: "last-kick", category: "play", layout: "stage" },
  { id: "signal-room", category: "play", layout: "page" },
  { id: "radio", category: "listen", layout: "pocket", description: "Quiet music while you do other things." },
  { id: "video", category: "listen", layout: "stage", description: "Short clips to watch." },
  { id: "more-programs", category: "system", layout: "page", description: "Find and install programs for Sparetime." },
  { id: "settings", category: "system", layout: "pocket", description: "Appearance, program order and the cursor." },
  // Keeps its route and works as before; never shown in the Program Library.
  { id: "window-test", category: "system", layout: "page", hidden: true },
];

const DISPLAY = Object.fromEntries(
  [...RESERVED_PROGRAMS, MORE_PROGRAMS, SETTINGS_PROGRAM, TEST_PROGRAM, ...PAID_PROGRAMS, ...APP_STORE_PROGRAMS].map(({ id, name, icon, blurb }) => [
    id,
    { id, name, icon, blurb },
  ]),
);
const META = Object.fromEntries(PROGRAM_META.map((meta) => [meta.id, meta]));
const PAID_IDS = new Set(PAID_PROGRAMS.map((program) => program.id));
const TEST_IDS = new Set(TEST_ACCESS_PROGRAMS.map((program) => program.id));
const APP_STORE_IDS = new Set(APP_STORE_PROGRAMS.map((program) => program.id));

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
    description: meta.description ?? display.blurb ?? "",
  };
}

/**
 * The visible Program Library, in order. Built-ins are always visible; store
 * programs, the paid catalog included, appear once installed. Appearing here
 * grants nothing: opening is still decided by the program resolver.
 * `owned` is a Set of program ids.
 */
export function libraryPrograms({ owned = new Set(), testAccess = false, installed } = {}) {
  return PROGRAM_META.filter(
    (meta) => {
      if (meta.hidden) return false;
      if (!isProgramListed(meta.id)) return false;
      // Before the install list is known, paid programs follow the account alone.
      if (installed === undefined && PAID_IDS.has(meta.id)) return owned.has(meta.id) || (testAccess && TEST_IDS.has(meta.id));
      if (APP_STORE_IDS.has(meta.id)) return installed?.has(meta.id) === true;
      return true;
    },
  ).map((meta) => programEntry(meta.id));
}

/** Workspace layout: "home" with no program, else the program's layout ("page" if unlisted). */
export function layoutFor(programId) {
  if (!programId) return "home";
  return META[programId]?.layout ?? "page";
}

/** The home preview: the remembered program when it is still visible, else Notes (or the first visible). */
export function previewProgram(rememberedId, visible) {
  return visible.find((p) => p.id === rememberedId) ?? visible.find((p) => p.id === DEFAULT_PREVIEW) ?? visible[0] ?? null;
}
