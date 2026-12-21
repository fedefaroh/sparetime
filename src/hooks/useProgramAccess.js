import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { OUTCOME, decideAccess } from "@/lib/access-policy";
import { isPaidProgram } from "@/lib/paid-catalog";

/**
 * The one client access check for paid programs: the desktop, direct routes and
 * the Signal Room investigation all ask it, through the shared contract in
 * access-policy.js. Facts come only from the server (session ownership and the
 * private preview record); nothing in browser storage, the URL or history
 * state can grant access (SPT-P02). Protected content is also checked on the
 * server. `checking` is true until the account's facts are known.
 */
export function useProgramAccess() {
  const { status, owned, preview, owns } = useOwnership();
  const account = { status, owned, preview };
  return {
    checking: status === "loading",
    ownershipError: status === "error",
    owns,
    canOpen(programId) {
      if (!isPaidProgram(programId)) return true;
      return decideAccess({ programId, operation: "full", account, isKnownProgram: isPaidProgram }).outcome === OUTCOME.ALLOWED;
    },
  };
}