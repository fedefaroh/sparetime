// Presentation metadata for the Sparetime computing environment (Phase 1D).
// No React. Never a source of truth for routing, ownership or access: program
// ids are those of PROGRAM_COMPONENTS (program-registry.js), names and icons
// come from programs.js and the paid catalog, and which paid programs appear
// follows the same rule the desktop already used (owned, or development test
// access for the test-access programs).
import { MORE_PROGRAMS, RESERVED_PROGRAMS, SETTINGS_PROGRAM, TEST_ACCESS_PROGRAMS, TEST_PROGRAM } from "./programs.js";
import { PAID_PROGRAMS } from "./paid-catalog.js";
import { APP_STORE_PROGRAMS, BUILT_IN_ID_SET } from "./app-catalog.js";
import { isProgramKept } from "./availability.js";

// Program categories are registry metadata (Settings shows the label). Since
// Phase 1F they no longer color the system interface.
export const CATEGORIES = {
  everyday: { label: "Everyday" },
  make: { label: "Make" },
  play: { label: "Play" },
  listen: { label: "Listen" },
  together: { label: "Together" },
  system: { label: "System" },
};

// Internal workspace layouts. Never shown to the user.
export const LAYOUTS = ["pocket", "page", "stage"];

// The Program Library, in its fixed default order.
export const PROGRAM_META = [
  { id: "notes", category: "everyday", layout: "page" },
  { id: "calendar", category: "everyday", layout: "pocket" },
  { id: "clock", category: "everyday", layout: "pocket" },
  { id: "calculator", category: "everyday", layout: "pocket" },
  { id: "internet", category: "everyday", layout: "page" },
  { id: "exchange", category: "everyday", layout: "page", description: "A small trading floor, with play money and a morning paper." },
  { id: "camera", category: "make", layout: "stage" },
  { id: "pixel-draw", category: "make", layout: "stage" },
  { id: "photo-booth", category: "make", layout: "stage" },
  { id: "pattern-maker", category: "make", layout: "stage" },
  { id: "music-box", category: "make", layout: "page", description: "Paper strips to punch, and a crank to play them." },
  { id: "tic-tac-toe", category: "play", layout: "pocket" },
  { id: "mothlight", category: "play", layout: "stage" },
  { id: "falcon", category: "play", layout: "stage", description: "Fly through an ever-tightening sky." },
  { id: "hangman", category: "play", layout: "page", description: "Find the word before the scarecrow is finished." },
  { id: "dice", category: "play", layout: "page", description: "Throw some dice, or play one of four small games." },
  { id: "cards", category: "play", layout: "stage", description: "Solitaire, Crazy Eights and Rummy, with one deck." },
  { id: "lamplight", category: "play", layout: "stage", description: "Thirty dark houses to light by thinking." },
  { id: "night-post", category: "play", layout: "page", description: "Ten nights of smudged letters to sort." },
  { id: "windowsill", category: "play", layout: "page", description: "Five pots that grow over real days." },
  { id: "night-drive", category: "play", layout: "stage", description: "Six roads, six cars, and whatever the sky is doing." },
  { id: "high-street", category: "play", layout: "stage", description: "A town with fourteen shops to let, and one day to have the best of them." },
  { id: "blackout", category: "play", layout: "stage", description: "The valley’s power is off. Go and put it back on." },
  { id: "plot", category: "play", layout: "stage", description: "A walled field of your own, to dig, plant and build in." },
  { id: "sports-ground", category: "play", layout: "stage", description: "Five sports, penalties, and a week that ends with a mug, under the floodlights." },
  { id: "chess", category: "play", layout: "stage", description: "Play the computer or a friend." },
  { id: "roundhouse", category: "play", layout: "stage", description: "Six fighters, best of three rounds." },
  { id: "last-kick", category: "play", layout: "stage" },
  { id: "signal-room", category: "play", layout: "page" },
  { id: "radio", category: "listen", layout: "pocket" },
  { id: "video", category: "listen", layout: "stage" },
  { id: "bulletin", category: "together", layout: "page", description: "Leave a note, and see what others left." },
  { id: "more-programs", category: "system", layout: "page", description: "Find and install programs for Sparetime." },
  { id: "settings", category: "system", layout: "pocket", description: "Your name, appearance, sound, programs and saved work." },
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
const OPTIONAL_IDS = new Set(APP_STORE_PROGRAMS.map((program) => program.id).filter((id) => !BUILT_IN_ID_SET.has(id)));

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
 * The visible Program Library, in order. Built-ins are visible unless
 * uninstalled (`removed`); other store programs, the paid catalog included, appear once installed. Appearing here
 * grants nothing: opening is still decided by the program resolver.
 * `owned` is a Set of program ids.
 */
export function libraryPrograms({ owned = new Set(), testAccess = false, installed, removed = new Set() } = {}) {
  return PROGRAM_META.filter(
    (meta) => {
      if (meta.hidden) return false;
      if (!isProgramKept(meta.id)) return false;
      if (BUILT_IN_ID_SET.has(meta.id)) return !removed.has(meta.id);
      // Before the install list is known, paid programs follow the account alone.
      if (installed === undefined && PAID_IDS.has(meta.id)) return owned.has(meta.id) || (testAccess && TEST_IDS.has(meta.id));
      if (OPTIONAL_IDS.has(meta.id)) return installed?.has(meta.id) === true;
      return true;
    },
  ).map((meta) => programEntry(meta.id));
}

/** Workspace layout: "home" with no program, else the program's layout ("page" if unlisted). */
export function layoutFor(programId) {
  if (!programId) return "home";
  return META[programId]?.layout ?? "page";
}
