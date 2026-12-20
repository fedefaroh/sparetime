import { createFileRoute, useNavigate } from "@tanstack/react-router";
import Entrance from "@/components/sparetime/Entrance";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sparetime" },
      { name: "description", content: "A quiet little computer for spare moments." },
    ],
  }),
  component: EntranceRoute,
});

// `/` always shows the entrance. A saved entry flag never skips it; the visitor
// enters with one activation, which adds one history entry so Back returns here.
function EntranceRoute() {
  const { enter, rememberEntry } = useSparetime();
  const navigate = useNavigate();

  const handleEnter = () => {
    rememberEntry();
    enter();
    navigate({ to: "/desktop" });
  };

  return <Entrance onEnter={handleEnter} />;
}