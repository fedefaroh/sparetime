import { createFileRoute } from "@tanstack/react-router";
import Desktop from "@/components/sparetime/Desktop";

export const Route = createFileRoute("/desktop")({
  head: () => ({
    meta: [
      { title: "Sparetime" },
      { name: "description", content: "Programs on the Sparetime desktop." },
    ],
  }),
  component: Desktop,
});