import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { deleteSavedData, resetsInside } from "@/lib/saved-data";

const ResetContext = createContext(null);

/**
 * The open program, with a way to reset it from its own Menu (ProgramWindow). Resetting
 * closes the program first, so nothing it saves on the way out survives, then clears what
 * it saved, then opens it as new.
 */
export function ResettableProgram({ programId, Program }) {
  const [clearing, setClearing] = useState(false);
  const [round, setRound] = useState(0);
  const [outcome, setOutcome] = useState(null); // "done" | "failed" after a reset

  useEffect(() => {
    if (!clearing) return;
    setOutcome(deleteSavedData(programId) ? "done" : "failed");
    setRound((current) => current + 1);
    setClearing(false);
  }, [clearing, programId]);

  const value = useMemo(
    () => (resetsInside(programId) ? { programId, outcome, reset: () => setClearing(true) } : null),
    [programId, outcome],
  );
  return <ResetContext.Provider value={value}>{clearing ? null : <Program key={round} />}</ResetContext.Provider>;
}

/** { programId, outcome, reset } inside a program that can be reset from its Menu, else null. */
export const useProgramReset = () => useContext(ResetContext);
