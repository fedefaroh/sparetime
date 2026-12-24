import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { useTestAccess } from "@/hooks/useTestAccess";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { PAID_PROGRAMS } from "@/lib/paid-catalog";
import { TEST_ACCESS_IDS } from "@/lib/programs";
import { APP_STORE_ID_SET, BUILT_IN_ID_SET } from "@/lib/app-catalog";

const KEY = "sparetime.installed-programs";
// Built-ins start installed, so only the ones taken away are stored.
const REMOVED_KEY = "sparetime.uninstalled-built-ins";
const NONE = new Set();
const InstalledProgramsContext = createContext(null);
const INSTALLABLE_ID_SET = new Set([
  ...[...APP_STORE_ID_SET].filter((id) => !BUILT_IN_ID_SET.has(id)),
  ...PAID_PROGRAMS.map((program) => program.id),
]);

function parseIds(raw, known) {
  if (!raw) return null;
  try {
    const ids = JSON.parse(raw);
    if (!Array.isArray(ids)) return null;
    return new Set(ids.filter((id) => typeof id === "string" && known.has(id)));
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

/** Local install state for every App Store program, built-ins included. */
export function InstalledProgramsProvider({ children }) {
  const { status, owned } = useOwnership();
  const testAccess = useTestAccess();
  const [installed, setInstalled] = useState(null);
  const [removed, setRemoved] = useState(null);

  useEffect(() => setRemoved(parseIds(readStoredString(REMOVED_KEY), BUILT_IN_ID_SET) ?? NONE), []);

  useEffect(() => {
    if (status === "loading" || testAccess === null) return;
    const stored = parseIds(readStoredString(KEY), INSTALLABLE_ID_SET);
    setInstalled(stored ?? legacyInstalled({ owned, testAccess }));
  }, [status, owned, testAccess]);

  const update = useCallback((id, shouldInstall) => {
    if (!APP_STORE_ID_SET.has(id)) return;
    if (BUILT_IN_ID_SET.has(id)) {
      setRemoved((current) => {
        const next = new Set(current ?? NONE);
        if (shouldInstall) next.delete(id);
        else next.add(id);
        writeStoredString(REMOVED_KEY, JSON.stringify([...next]));
        return next;
      });
      return;
    }
    setInstalled((current) => {
      const next = new Set(current ?? []);
      if (shouldInstall) next.add(id);
      else next.delete(id);
      writeStoredString(KEY, JSON.stringify([...next]));
      return next;
    });
  }, []);

  const value = useMemo(() => ({
    installed: installed ?? NONE,
    removed: removed ?? NONE,
    ready: installed !== null && removed !== null,
    isInstalled: (id) => (BUILT_IN_ID_SET.has(id) ? !removed?.has(id) : installed?.has(id) === true),
    install: (id) => update(id, true),
    uninstall: (id) => update(id, false),
  }), [installed, removed, update]);

  return <InstalledProgramsContext.Provider value={value}>{children}</InstalledProgramsContext.Provider>;
}

export function useInstalledPrograms() {
  const context = useContext(InstalledProgramsContext);
  if (!context) throw new Error("useInstalledPrograms must be used inside <InstalledProgramsProvider>");
  return context;
}
