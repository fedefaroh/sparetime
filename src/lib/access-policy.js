// SPT-P02: the one access contract. Plain JavaScript with no imports so the
// Node test suite, the browser and server code all use the same rules.
//
// Program classification says what kind of access a program may offer.
// The decision says whether this account may exercise it right now. Identity
// and entitlement facts always come from the server (session + admin-only
// records); this module only combines them and never grants anything itself.

export const PROGRAM_CLASS = Object.freeze({
  FREE: "free", // opens for everyone, guests included
  RESTRICTED: "restricted", // the whole program needs an entitlement
  PREVIEW: "preview-enabled", // a free part for everyone; the full program needs an entitlement
  DEVELOPMENT: "development", // harmless internal test window, not listed publicly
});

export const OUTCOME = Object.freeze({
  ALLOWED: "allowed",
  PREVIEW: "preview-permitted",
  DENIED: "denied",
  AUTH_REQUIRED: "authentication-required",
  ENTITLEMENT_REQUIRED: "entitlement-required",
  PENDING: "pending",
  ERROR: "verification-error",
  UNAVAILABLE: "program-unavailable",
});

/** Every registered program not listed here is FREE. Paid ids must match paid-catalog.js (tested). */
export const PROGRAM_CLASSES = Object.freeze({
  "signal-room": PROGRAM_CLASS.PREVIEW,
  mothlight: PROGRAM_CLASS.RESTRICTED,
  "photo-booth": PROGRAM_CLASS.RESTRICTED,
  "pattern-maker": PROGRAM_CLASS.RESTRICTED,
  "last-kick": PROGRAM_CLASS.RESTRICTED,
  "window-test": PROGRAM_CLASS.DEVELOPMENT,
});

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

/** The program's class, or null for an id that is not a registered program. */
export function classifyProgram(programId, isKnownProgram) {
  if (typeof programId !== "string" || !isKnownProgram(programId)) return null;
  return own(PROGRAM_CLASSES, programId) ? PROGRAM_CLASSES[programId] : PROGRAM_CLASS.FREE;
}

/**
 * Account classification. `account` = { status: "loading"|"guest"|"ready"|"error", role?, owned?, preview? }.
 * "pocket" is the free registered account. It is a classification only and
 * carries no program entitlement; neither does "admin".
 */
export function accountClass(account) {
  if (!account || account.status === "loading") return "unknown";
  if (account.status === "guest") return "guest";
  return account.role === "admin" ? "admin" : "pocket";
}

function owns(account, programId) {
  const owned = account.owned;
  if (owned instanceof Set) return owned.has(programId);
  return Array.isArray(owned) && owned.includes(programId);
}

/** A confirmed entitlement: server ownership or the server preview record. Never the role. */
export function hasEntitlement(account, programId) {
  return Boolean(account) && account.status === "ready" && (account.preview === true || owns(account, programId));
}

function entitlementOutcome(account, programId) {
  if (!account || account.status === "loading") return OUTCOME.PENDING;
  if (account.status === "guest") return OUTCOME.AUTH_REQUIRED;
  if (account.status === "error") return OUTCOME.ERROR;
  return hasEntitlement(account, programId) ? OUTCOME.ALLOWED : OUTCOME.ENTITLEMENT_REQUIRED;
}

/**
 * The decision for one account, program and operation:
 *   "list"   see the program in a listing or storefront
 *   "launch" open the program window (a preview-enabled program opens its free part)
 *   "full"   use the complete program or its protected records
 *   "admin"  a privileged administrative operation
 */
export function decideAccess({ programId, operation = "launch", account, isKnownProgram }) {
  if (operation === "admin") {
    if (!account || account.status === "loading") return { outcome: OUTCOME.PENDING };
    if (account.status === "guest") return { outcome: OUTCOME.AUTH_REQUIRED };
    return { outcome: account.role === "admin" ? OUTCOME.ALLOWED : OUTCOME.DENIED };
  }
  const programClass = classifyProgram(programId, isKnownProgram);
  if (!programClass) return { outcome: OUTCOME.UNAVAILABLE };
  if (operation === "list") return { outcome: OUTCOME.ALLOWED, programClass };
  if (programClass === PROGRAM_CLASS.FREE || programClass === PROGRAM_CLASS.DEVELOPMENT) {
    return { outcome: OUTCOME.ALLOWED, programClass };
  }
  if (programClass === PROGRAM_CLASS.PREVIEW && operation === "launch") {
    return { outcome: hasEntitlement(account, programId) ? OUTCOME.ALLOWED : OUTCOME.PREVIEW, programClass };
  }
  return { outcome: entitlementOutcome(account, programId), programClass };
}

/** True when the outcome lets the operation go ahead (in full, or as the free preview). */
export const isPermitted = (outcome) => outcome === OUTCOME.ALLOWED || outcome === OUTCOME.PREVIEW;