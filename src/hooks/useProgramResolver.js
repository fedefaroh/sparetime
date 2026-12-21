import { useProgramAccess } from "@/hooks/useProgramAccess";
import { PROGRAM_CLASS, PROGRAM_CLASSES } from "@/lib/access-policy";
import { resolveProgram } from "@/lib/program-registry";

// Classification comes from the shared access contract. A restricted program
// needs an entitlement to open at all; a preview-enabled one (Signal Room)
// opens its free part for everyone and checks the full program separately.
const isRestricted = (programId) =>
  Object.prototype.hasOwnProperty.call(PROGRAM_CLASSES, programId) && PROGRAM_CLASSES[programId] === PROGRAM_CLASS.RESTRICTED;

/** Returns resolve(programId) bound to the existing paid-program access rule. */
export function useProgramResolver() {
  const { checking, canOpen } = useProgramAccess();
  return (programId) => resolveProgram(programId, { checking, canOpen, isRestricted });
}