import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";

/**
 * The locked state from the program resolver. While access is still being
 * checked it shows a short notice; once access is known and not granted it
 * sends the visitor to the program's More Programs entry.
 */
export default function AccessGate({ programId, pending }) {
  const navigate = useNavigate();
  const closeProgram = useCloseProgram();

  useEffect(() => {
    if (!pending) {
      navigate({ to: "/program/$programId", params: { programId: "more-programs" }, search: { locked: programId }, replace: true, state: true });
    }
  }, [pending, navigate, programId]);

  return (
    <ProgramWindow title="Sparetime" onClose={closeProgram}>
      <p className="text-sm text-[var(--st-ink-soft)]">Checking your programs...</p>
    </ProgramWindow>
  );
}