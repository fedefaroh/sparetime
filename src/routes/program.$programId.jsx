import { Suspense, useEffect, useState } from "react";
import { Navigate, createFileRoute, redirect } from "@tanstack/react-router";
import AccessGate from "@/components/sparetime/AccessGate";
import Desktop from "@/components/sparetime/Desktop";
import { ResettableProgram } from "@/components/sparetime/ProgramReset";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { AVAILABILITY, getProgramAvailability, isProgramFound } from "@/lib/availability";
import { fetchForWindow } from "@/lib/lazy-program";
import { programEntry } from "@/lib/machine";
import { loadProgram, resolveProgram } from "@/lib/program-registry";

export const Route = createFileRoute("/program/$programId")({
  // `locked` names the paid program a visitor was sent away from; other params pass through.
  validateSearch: (search) => ({ ...search, locked: typeof search.locked === "string" ? search.locked : undefined }),
  // An unknown or malformed program location recovers to the desktop. The server can't tell a preview from
  // the live site, so it leaves a private program to the browser.
  beforeLoad: ({ params }) => {
    if (typeof window === "undefined" && getProgramAvailability(params.programId).state === AVAILABILITY.PRIVATE) return;
    if (resolveProgram(params.programId).status === "unknown") throw redirect({ to: "/desktop" });
  },
  // The program's code arrives before its window opens, so nothing flashes on the way.
  loader: ({ params, location }) =>
    typeof window === "undefined"
      ? loadProgram(params.programId)
      : fetchForWindow(params.programId, loadProgram, { online: navigator.onLine, memory: visitMemory, reload: () => window.location.assign(location.href) }),
  staleTime: Infinity,
  head: ({ params }) => ({
    meta: [
      { title: pageTitle(isProgramFound(params.programId) ? programEntry(params.programId)?.name : null) },
      { name: "description", content: "A program on the Sparetime desktop." },
    ],
  }),
  component: ProgramRoute,
});

// Where this visit's memory is blocked, it says it has reloaded already, so a page never reloads in a circle.
const visitMemory = {
  getItem(key) {
    try {
      window.sessionStorage.setItem("sparetime.test", "1");
      window.sessionStorage.removeItem("sparetime.test");
      return window.sessionStorage.getItem(key);
    } catch {
      return window.location.pathname.split("/").pop();
    }
  },
  setItem(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // Blocked: see getItem.
    }
  },
  removeItem(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Blocked: nothing was kept.
    }
  },
};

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
      {result.status === "resolved" ? <Suspense key={programId} fallback={null}><ResettableProgram programId={programId} Program={Program} /></Suspense> : <AccessGate programId={programId} pending={result.pending || result.status === "unknown"} />}
    </Desktop>
  );
}