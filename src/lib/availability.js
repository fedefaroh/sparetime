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
  exchange: Object.freeze({
    state: AVAILABILITY.PRIVATE,
    listed: true,
    installable: true,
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
  return getProgramAvailability(programId).installable;
}
