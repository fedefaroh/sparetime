// Central release controls. Availability changes what a person can discover
// or launch; it never deletes the program, its saved work, or its registry row.
export const AVAILABILITY = Object.freeze({
  PUBLIC: "public",
  PRIVATE: "private",
  PREVIEW: "preview",
  DISABLED: "disabled",
});

const DEFAULT = Object.freeze({
  state: AVAILABILITY.PUBLIC,
  listed: true,
  installable: false,
});

// Paid-catalog programs currently released free: once installed, anyone may open
// them. Set openAccess to false to charge again; the paid catalog, ownership
// records and server checks are untouched by it.
const FREE_RELEASE = Object.freeze({
  state: AVAILABILITY.PUBLIC,
  listed: true,
  installable: true,
  openAccess: true,
});

// Founder/development releases live here until their public release decision.
// Adding a new program means adding one row, not creating a second visibility
// or storefront system.
export const PROGRAM_AVAILABILITY = Object.freeze({
  falcon: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  hangman: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  dice: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  chess: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  journal: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  wardrobe: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  fieldhouse: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  roundhouse: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  exchange: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
  }),
  mothlight: FREE_RELEASE,
  "photo-booth": FREE_RELEASE,
  "pattern-maker": FREE_RELEASE,
  "last-kick": FREE_RELEASE,
  // Its first transmission is free for everyone and opens from The Third Channel
  // article without installing. The full investigation stays entitlement-checked.
  "signal-room": Object.freeze({
    state: AVAILABILITY.PUBLIC,
    listed: true,
    installable: true,
    opensUninstalled: true,
  }),
});

export function getProgramAvailability(programId) {
  return PROGRAM_AVAILABILITY[programId] ?? DEFAULT;
}

export function isProgramListed(programId) {
  const availability = getProgramAvailability(programId);
  return availability.state !== AVAILABILITY.DISABLED && availability.listed;
}

export function isProgramLaunchable(programId) {
  return getProgramAvailability(programId).state !== AVAILABILITY.DISABLED;
}

export function requiresInstallation(programId) {
  const availability = getProgramAvailability(programId);
  return availability.installable && availability.opensUninstalled !== true;
}

/** Released free of charge: opening it needs no account or entitlement. */
export function hasOpenAccess(programId) {
  return getProgramAvailability(programId).openAccess === true;
}
