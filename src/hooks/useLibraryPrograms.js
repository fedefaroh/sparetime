import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useTestAccess } from "@/hooks/useTestAccess";
import { libraryPrograms } from "@/lib/machine";
import { inGroups } from "@/lib/program-groups";
import { orderPrograms } from "@/lib/program-order";

/**
 * The visible Program Library, group by group in the person's order: the existing access rule
 * decides which programs appear (libraryPrograms), the saved order only
 * arranges them. Shared by the environment and Settings.
 */
export function useLibraryPrograms() {
  const testAccess = useTestAccess();
  const { owned } = useOwnership();
  const { installed, removed, ready } = useInstalledPrograms();
  const { programOrder } = usePreferences();
  const legacyInstalled = ready ? installed : undefined;
  return inGroups(orderPrograms(libraryPrograms({ owned, testAccess: testAccess === true, installed: legacyInstalled, removed }), programOrder));
}
