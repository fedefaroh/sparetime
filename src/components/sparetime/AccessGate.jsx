import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useProgramAccess } from "@/hooks/useProgramAccess";

/**
 * Wraps a locked-by-default program. Waits for the account check, then either
 * renders the program or sends a non-owner to its More Programs entry.
 */
export default function AccessGate({ programId, children }) {
  const access = useProgramAccess();
  const navigate = useNavigate();
  const closeProgram = useCloseProgram();
  const allowed = !access.checking && access.canOpen(programId);

  useEffect(() => {
    if (!access.checking && !allowed) {
      navigate({ to: "/program/$programId", params: { programId: "more-programs" }, search: { locked: programId }, replace: true });
    }
  }, [access.checking, allowed, navigate, programId]);

  if (allowed) return children;
  return (
    <ProgramWindow title="Sparetime" onClose={closeProgram}>
      <p className="text-sm text-[var(--st-ink-soft)]">Checking your programs...</p>
    </ProgramWindow>
  );
}