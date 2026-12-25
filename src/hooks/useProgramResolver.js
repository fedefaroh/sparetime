import { useProgramAccess } from "@/hooks/useProgramAccess";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { PROGRAM_CLASS, PROGRAM_CLASSES } from "@/lib/access-policy";
import { hasOpenAccess, isProgramLaunchable, requiresInstallation } from "@/lib/availability";
import { resolveProgram } from "@/lib/program-registry";

// Classification comes from the shared access contract. A restricted program
// needs an entitlement to open at all; a preview-enabled one (Signal Room)
// opens its free part for everyone and checks the full program separately.
const isRestricted = (programId) =>
  Object.prototype.hasOwnProperty.call(PROGRAM_CLASSES, programId) && PROGRAM_CLASSES[programId] === PROGRAM_CLASS.RESTRICTED;

/** Returns resolve(programId) bound to the existing paid-program access rule. */
export function useProgramResolver() {
  const access = useProgramAccess();
  const { isInstalled, removed, ready } = useInstalledPrograms();
  return (programId) => resolveProgram(programId, {
    checking: access.checking || !ready,
    canOpen: (id) => isProgramLaunchable(id)
      && !removed.has(id)
      && (!requiresInstallation(id) || isInstalled(id))
      && (hasOpenAccess(id) || access.canOpen(id)),
    isRestricted: (id) => !isProgramLaunchable(id) || isRestricted(id) || requiresInstallation(id) || removed.has(id),
  });
}
