import { useProgramAccess } from "@/hooks/useProgramAccess";
import { isPaidProgram } from "@/lib/paid-catalog";
import { resolveProgram } from "@/lib/program-registry";

// Signal Room opens for everyone; only its full investigation checks ownership.
const OPEN_TO_GUESTS = new Set(["signal-room"]);
const isRestricted = (programId) => isPaidProgram(programId) && !OPEN_TO_GUESTS.has(programId);

/** Returns resolve(programId) bound to the existing paid-program access rule. */
export function useProgramResolver() {
  const { checking, canOpen } = useProgramAccess();
  return (programId) => resolveProgram(programId, { checking, canOpen, isRestricted });
}