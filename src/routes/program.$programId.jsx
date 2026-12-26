import { Navigate, createFileRoute, redirect } from "@tanstack/react-router";
import AccessGate from "@/components/sparetime/AccessGate";
import Desktop from "@/components/sparetime/Desktop";
import { ResettableProgram } from "@/components/sparetime/ProgramReset";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { programEntry } from "@/lib/machine";
import { resolveProgram } from "@/lib/program-registry";

export const Route = createFileRoute("/program/$programId")({
  // `locked` names the paid program a visitor was sent away from; other params pass through.
  validateSearch: (search) => ({ ...search, locked: typeof search.locked === "string" ? search.locked : undefined }),
  // An unknown or malformed program location recovers to the desktop.
  beforeLoad: ({ params }) => {
    if (resolveProgram(params.programId).status === "unknown") throw redirect({ to: "/desktop" });
  },
  head: ({ params }) => ({
    meta: [
      { title: pageTitle(programEntry(params.programId)?.name) },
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
  const result = resolve(programId);
  if (result.status === "unknown") return <Navigate to="/desktop" replace />;
  const Program = result.component;

  return (
    <Desktop activeId={programId}>
      {result.status === "resolved" ? <ResettableProgram key={programId} programId={programId} Program={Program} /> : <AccessGate programId={programId} pending={result.pending} />}
    </Desktop>
  );
}