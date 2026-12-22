import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { useTestAccess } from "@/hooks/useTestAccess";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { PAID_PROGRAMS } from "@/lib/paid-catalog";
import { TEST_ACCESS_IDS } from "@/lib/programs";
import { APP_STORE_ID_SET } from "@/lib/app-catalog";

const KEY = "sparetime.installed-programs";
const InstalledProgramsContext = createContext(null);
const INSTALLABLE_ID_SET = new Set([
  ...APP_STORE_ID_SET,
  ...PAID_PROGRAMS.map((program) => program.id),
]);

function parseInstalled(raw) {
  if (!raw) return null;
  try {
    const ids = JSON.parse(raw);
    if (!Array.isArray(ids)) return null;
    return new Set(ids.filter((id) => typeof id === "string" && INSTALLABLE_ID_SET.has(id)));
  } catch {
    return null;
  }
}

function legacyInstalled({ owned, testAccess }) {
  return new Set(
    PAID_PROGRAMS
      .filter((program) => owned.has(program.id) || (testAccess && TEST_ACCESS_IDS.includes(program.id)))
      .map((program) => program.id),
  );
}

/** Local install state for optional programs. Built-in programs never pass here. */
export function InstalledProgramsProvider({ children }) {
  const { status, owned } = useOwnership();
  const testAccess = useTestAccess();
  const [installed, setInstalled] = useState(null);

  useEffect(() => {
    if (status === "loading" || testAccess === null) return;
    const stored = parseInstalled(readStoredString(KEY));
    setInstalled(stored ?? legacyInstalled({ owned, testAccess }));
  }, [status, owned, testAccess]);

  const update = useCallback((id, shouldInstall) => {
    if (!APP_STORE_ID_SET.has(id)) return;
    setInstalled((current) => {
      const next = new Set(current ?? []);
      if (shouldInstall) next.add(id);
      else next.delete(id);
      writeStoredString(KEY, JSON.stringify([...next]));
      return next;
    });
  }, []);

  const value = useMemo(() => ({
    installed: installed ?? new Set(),
    ready: installed !== null,
    isInstalled: (id) => installed?.has(id) === true,
    install: (id) => update(id, true),
    uninstall: (id) => update(id, false),
  }), [installed, update]);

  return <InstalledProgramsContext.Provider value={value}>{children}</InstalledProgramsContext.Provider>;
}

export function useInstalledPrograms() {
  const context = useContext(InstalledProgramsContext);
  if (!context) throw new Error("useInstalledPrograms must be used inside <InstalledProgramsProvider>");
  return context;
}
