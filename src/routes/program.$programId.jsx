import { createFileRoute, redirect } from "@tanstack/react-router";
import AccessGate from "@/components/sparetime/AccessGate";
import Desktop from "@/components/sparetime/Desktop";
import { isPaidProgram } from "@/lib/paid-catalog";
import { PROGRAM_COMPONENTS, isProgramAvailable } from "@/lib/program-registry";

export const Route = createFileRoute("/program/$programId")({
  // `locked` names the paid program a visitor was sent away from; other params pass through.
  validateSearch: (search) => ({ ...search, locked: typeof search.locked === "string" ? search.locked : undefined }),
  // An unrecognized or not-yet-available program location recovers to the desktop.
  beforeLoad: ({ params }) => {
    if (!isProgramAvailable(params.programId)) throw redirect({ to: "/desktop" });
  },
  head: () => ({
    meta: [
      { title: "Sparetime" },
      { name: "description", content: "A program on the Sparetime desktop." },
    ],
  }),
  component: ProgramRoute,
});

// Signal Room is open to everyone; only its full investigation checks ownership.
const OPEN_TO_GUESTS = new Set(["signal-room"]);

function ProgramRoute() {
  const { programId } = Route.useParams();
  const Program = PROGRAM_COMPONENTS[programId];
  if (!Program) return null;
  const gated = isPaidProgram(programId) && !OPEN_TO_GUESTS.has(programId);

  return (
    <>
      <Desktop background />
      {gated ? (
        <AccessGate programId={programId}>
          <Program />
        </AccessGate>
      ) : (
        <Program />
      )}
    </>
  );
}