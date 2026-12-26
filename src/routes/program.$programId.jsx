import { useEffect, useState } from "react";
import { Navigate, createFileRoute, redirect } from "@tanstack/react-router";
import AccessGate from "@/components/sparetime/AccessGate";
import Desktop from "@/components/sparetime/Desktop";
import { ResettableProgram } from "@/components/sparetime/ProgramReset";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { AVAILABILITY, getProgramAvailability, isProgramFound } from "@/lib/availability";
import { programEntry } from "@/lib/machine";
import { resolveProgram } from "@/lib/program-registry";

export const Route = createFileRoute("/program/$programId")({
  // `locked` names the paid program a visitor was sent away from; other params pass through.
  validateSearch: (search) => ({ ...search, locked: typeof search.locked === "string" ? search.locked : undefined }),
  // An unknown or malformed program location recovers to the desktop. The server can't tell a preview from
  // the live site, so it leaves a private program to the browser.
  beforeLoad: ({ params }) => {
    if (typeof window === "undefined" && getProgramAvailability(params.programId).state === AVAILABILITY.PRIVATE) return;
    if (resolveProgram(params.programId).status === "unknown") throw redirect({ to: "/desktop" });
  },
  head: ({ params }) => ({
    meta: [
      { title: pageTitle(isProgramFound(params.programId) ? programEntry(params.programId)?.name : null) },
      { name: "description", content: "A program on the Sparetime desktop." },
    ],
  }),
  component: ProgramRoute,
});

/** "Chess · Sparetime", so tabs and history can be told apart. */
function pageTitle(name) {
  return !name ? "Sparetime" : name.startsWith("Sparetime") ? name : `${name} · Sparetime`;
}

function ProgramRoute() {
  const { programId } = Route.useParams();
  const resolve = useProgramResolver();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(true), []);
  const result = resolve(programId);
  if (result.status === "unknown" && loaded) return <Navigate to="/desktop" replace />;
  const Program = result.component;

  return (
    <Desktop activeId={programId}>
      {result.status === "resolved" ? <ResettableProgram key={programId} programId={programId} Program={Program} /> : <AccessGate programId={programId} pending={result.pending || result.status === "unknown"} />}
    </Desktop>
  );
}