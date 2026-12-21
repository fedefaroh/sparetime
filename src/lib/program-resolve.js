// The one program resolution rule. Plain JavaScript with no imports so the
// Node test suite can exercise it directly; program-registry.js binds it to the
// real registry. Every program opening (desktop icon, storefront, direct URL,
// refresh) goes through it and gets exactly one of:
//   { status: "resolved", programId, component }
//   { status: "locked", programId, pending }  pending = access not known yet
//   { status: "unknown", programId }
export const PROGRAM_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * `access` is optional. Without it only identity is checked (used before the
 * account is known, e.g. the route guard). With it, a restricted program is
 * resolved only when `canOpen` grants it.
 */
export function resolveProgramIn(registry, programId, access) {
  const valid =
    typeof programId === "string" &&
    programId.length <= 40 &&
    PROGRAM_ID_PATTERN.test(programId) &&
    Object.prototype.hasOwnProperty.call(registry, programId) &&
    Boolean(registry[programId]);
  if (!valid) return { status: "unknown", programId };

  const component = registry[programId];
  if (!access || !access.isRestricted(programId)) return { status: "resolved", programId, component };
  if (access.checking) return { status: "locked", programId, pending: true };
  return access.canOpen(programId)
    ? { status: "resolved", programId, component }
    : { status: "locked", programId, pending: false };
}