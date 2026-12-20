import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { useTestAccess } from "@/hooks/useTestAccess";
import { isPaidProgram } from "@/lib/paid-catalog";

/**
 * The one access check for paid programs: the desktop, direct routes and the
 * Signal Room investigation all ask it. Account ownership is the real grant.
 * Development test access is a separate switch that is always false in a
 * public build (see test-access.js), so a leftover flag never grants anything.
 * `state` is "checking" until the session, ownership and test flag are known.
 */
export function useProgramAccess() {
  const { status, owns, canAccess } = useOwnership();
  const testAccess = useTestAccess();
  const checking = status === "loading" || testAccess === null;
  return {
    checking,
    ownershipError: status === "error",
    owns,
    canOpen(programId) {
      if (!isPaidProgram(programId)) return true;
      return canAccess(programId) || testAccess === true;
    },
  };
}