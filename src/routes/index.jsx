import { useEffect, useRef } from "react";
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

function EntranceRoute() {
  const { entered, enter, rememberEntry } = useSparetime();
  const navigate = useNavigate();
  const activated = useRef(false);

  // A returning visitor in the same browser goes straight to the desktop.
  // Replaced, so Back never lands on the entrance again.
  useEffect(() => {
    if (entered === true && !activated.current) {
      navigate({ to: "/desktop", replace: true });
    }
  }, [entered, navigate]);

  const handleEnter = () => {
    activated.current = true;
    rememberEntry();
    enter();
    navigate({ to: "/desktop" });
  };

  // Already entered: hold the paper field while the desktop replaces this view.
  if (entered === true) {
    return <div className="st-stipple min-h-[100dvh] w-full" />;
  }

  return <Entrance onEnter={handleEnter} />;
}