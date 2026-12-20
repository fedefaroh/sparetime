import { createFileRoute, redirect } from "@tanstack/react-router";
import Desktop from "@/components/sparetime/Desktop";
import { PROGRAM_COMPONENTS, isProgramAvailable } from "@/lib/program-registry";

export const Route = createFileRoute("/program/$programId")({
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

function ProgramRoute() {
  const { programId } = Route.useParams();
  const Program = PROGRAM_COMPONENTS[programId];
  if (!Program) return null;

  return (
    <>
      <Desktop background />
      <Program />
    </>
  );
}