// Central release controls. A program's state decides who can find it and open it.
// Changing a state never deletes the program, anyone's saved work or its registry row.
//
//                 App Store   its own page   in your programs   opens
//   public        yes         yes            yes                yes
//   preview       yes         yes            builder            builder
//   private       builder     builder        builder            builder
//   disabled      no          yes, says so   yes                no
//   hidden        no          no             no                 no
//
// "builder" means the development preview, Base44’s preview or a test environment, never the live site.
// This is presentation, not secrecy: every program's code still ships with Sparetime.
import { isBuilding } from "./test-access.js";

export const AVAILABILITY = Object.freeze({
  PUBLIC: "public",
  PREVIEW: "preview",
  PRIVATE: "private",
  DISABLED: "disabled",
  HIDDEN: "hidden",
});
const { PUBLIC, PREVIEW, PRIVATE, DISABLED, HIDDEN } = AVAILABILITY;

const DEFAULT = Object.freeze({ state: PUBLIC, installable: false });
const INSTALLABLE = Object.freeze({ state: PUBLIC, installable: true });

// Paid-catalog programs currently released free: once installed, anyone may open
// them. Set openAccess to false to charge again; the paid catalog, ownership
// records and server checks are untouched by it.
const FREE_RELEASE = Object.freeze({ state: PUBLIC, installable: true, openAccess: true });

// To release or withdraw a program, change its state here. Anything not listed is
// public and comes with Sparetime.
export const PROGRAM_AVAILABILITY = Object.freeze({
  falcon: INSTALLABLE,
  hangman: INSTALLABLE,
  dice: INSTALLABLE,
  cards: INSTALLABLE,
  lamplight: INSTALLABLE,
  "night-post": INSTALLABLE,
  "music-box": INSTALLABLE,
  windowsill: INSTALLABLE,
  "night-drive": INSTALLABLE,
  // Being built, one sport at a time. Only the previews have it.
  "high-street": Object.freeze({ state: PRIVATE, installable: true }),
  blackout: Object.freeze({ state: PRIVATE, installable: true }),
  plot: Object.freeze({ state: PRIVATE, installable: true }),
  "sports-ground": Object.freeze({ state: PRIVATE, installable: true }),
  chess: INSTALLABLE,
  roundhouse: INSTALLABLE,
  exchange: INSTALLABLE,
  mothlight: FREE_RELEASE,
  "pattern-maker": FREE_RELEASE,
  // Complete and free. The Third Channel article opens it without installing.
  "signal-room": Object.freeze({ ...FREE_RELEASE, opensUninstalled: true }),
  // Being built: only the previews have it, and online only the owner’s account does (bulletin.server.js).
  bulletin: Object.freeze({ state: PRIVATE, installable: true }),
  // A sketch: its replies are written by hand (chat-voice.js), and no AI is connected.
  "sparetime-chat": Object.freeze({ state: PRIVATE, installable: true }),
  // Put away until it has real recordings: its six clips are placeholders. Make it public to bring
  // it back, and call its group "Listen and watch" again (machine.js).
  video: Object.freeze({ state: HIDDEN, installable: false }),
  "window-test": Object.freeze({ state: PRIVATE, installable: false }),
});

export function getProgramAvailability(programId) {
  return Object.hasOwn(PROGRAM_AVAILABILITY, programId) ? PROGRAM_AVAILABILITY[programId] : DEFAULT;
}

const LIVE = { store: [PUBLIC, PREVIEW], page: [PUBLIC, PREVIEW, DISABLED], library: [PUBLIC, DISABLED], open: [PUBLIC] };
const BUILDER = {
  store: [PUBLIC, PREVIEW, PRIVATE],
  page: [PUBLIC, PREVIEW, PRIVATE, DISABLED],
  library: [PUBLIC, PREVIEW, PRIVATE, DISABLED],
  open: [PUBLIC, PREVIEW, PRIVATE],
};

/** Whether a state allows a place or action ("store", "page", "library", "open"). An unknown state allows nothing. */
export const stateAllows = (state, what, builder = isBuilding()) => (builder ? BUILDER : LIVE)[what].includes(state);
const allows = (programId, what) => stateAllows(getProgramAvailability(programId).state, what);

/** Put forward in the App Store. */
export const isProgramListed = (programId) => allows(programId, "store");
/** Exists as far as this visitor can tell: its page and its address lead somewhere. */
export const isProgramFound = (programId) => allows(programId, "page");
/** Keeps its place among a person's programs, if they have it. */
export const isProgramKept = (programId) => allows(programId, "library");
export const isProgramLaunchable = (programId) => allows(programId, "open");

/** Why a program can't be opened now, as { label, text }, or null when it can. */
export function closedNote(programId) {
  if (isProgramLaunchable(programId)) return null;
  return getProgramAvailability(programId).state === PREVIEW
    ? { label: "Not open yet", text: "This one is still being made. It isn’t open yet." }
    : { label: "Switched off", text: "This is switched off for now. Anything you saved in it is kept." };
}

/** For whoever is building Sparetime: what visitors get instead, or null when they get the same. */
export function builderNote(programId) {
  const { state } = getProgramAvailability(programId);
  if (state === PRIVATE) return "Private. Only the preview shows it.";
  if (state === PREVIEW && isProgramLaunchable(programId)) return "Preview. Visitors can see it but not open it.";
  return null;
}

export function requiresInstallation(programId) {
  const availability = getProgramAvailability(programId);
  return availability.installable && availability.opensUninstalled !== true;
}

/** Released free of charge: opening it needs no account or entitlement. */
export function hasOpenAccess(programId) {
  return getProgramAvailability(programId).openAccess === true;
}
