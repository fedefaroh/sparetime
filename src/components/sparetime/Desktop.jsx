import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import ProgramIcon from "@/components/sparetime/ProgramIcon";
import HomePane from "@/components/sparetime/HomePane";
import TodayPane from "@/components/sparetime/TodayPane";
import Rain from "@/components/sparetime/Rain";
import Sill from "@/components/sparetime/Sill";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { PAID_PROGRAMS } from "@/lib/paid-catalog";
import { clearReturn, currentEntryReturn, markCurrentEntry } from "@/lib/program-return";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { createActivationGuard } from "@/lib/program-activation";
import { desktopReturnOf, openedFrom } from "@/lib/program-history";
import { MORE_PROGRAMS, SETTINGS_PROGRAM } from "@/lib/programs";
import { SHELF_PROGRAMS, rainFalls, yourPrograms } from "@/lib/home-window";
import { useTestAccess } from "@/hooks/useTestAccess";
import { useDesktopLoading } from "@/hooks/useDesktopLoading";

/**
 * The home window: four panes behind glass. `background` renders the same
 * window behind an open program: visible, but inert so it takes no input.
 */
export default function Desktop({ background = false }) {
  const navigate = useNavigate();
  const { rememberOpen, takeDesktopReturn, isFreshEntry, reduceMotion } = useSparetime();
  // Arriving from the entrance plays the glitch and loads the icons in once;
  // otherwise the whole window is there at once.
  const [glitch] = useState(() => !background && !reduceMotion && isFreshEntry());
  const { loading, shown } = useDesktopLoading(glitch, SHELF_PROGRAMS.length);
  const [hint, setHint] = useState(null);
  const status = loading ? `Loading ${shown} of ${SHELF_PROGRAMS.length}` : hint ? `Open ${hint}` : "Ready";
  const shellRef = useRef(null);
  // Keep the same return target when React replays an effect during development.
  // Consuming it twice would focus the desktop shell instead of the opening icon.
  const returnTargetRef = useRef(undefined);
  const [activate] = useState(createActivationGuard);
  const resolve = useProgramResolver();
  const testAccess = useTestAccess();
  const { owned } = useOwnership();
  const yours = loading ? [] : yourPrograms(PAID_PROGRAMS.filter((program) => owned.has(program.id)), testAccess === true);

  // Restore focus to the icon that opened the program (or the shell, after a fresh entry).
  useEffect(() => {
    if (background) return;
    clearReturn(); // reaching the desktop ends any pending return to a program
    // Memory first; after a refresh, this desktop entry's own return target.
    if (returnTargetRef.current === undefined) {
      returnTargetRef.current = takeDesktopReturn() ?? desktopReturnOf(currentEntryReturn()) ?? null;
    }
    const next = returnTargetRef.current;
    if (next) window.scrollTo(0, next.scrollY);
    const icon = next?.id ? document.getElementById(`program-${next.id}`) : null;
    (icon ?? shellRef.current)?.focus({ preventScroll: true });
  }, [background, takeDesktopReturn]);

  // Every icon opens through the central resolver. Resolved and locked both
  // navigate to the program route, which shows the program or its locked state;
  // unknown does nothing. The guard turns repeated input into one navigation.
  const openProgram = (program) => {
    if (background || resolve(program.id).status === "unknown") return;
    return activate(async () => {
      rememberOpen(program.id);
      const origin = { kind: "desktop", focus: program.id, scrollY: window.scrollY };
      markCurrentEntry({ focus: origin.focus, scrollY: origin.scrollY });
      await navigate({ to: "/program/$programId", params: { programId: program.id }, state: openedFrom(origin) });
    });
  };

  const available = (program) =>
    program === MORE_PROGRAMS || program === SETTINGS_PROGRAM || resolve(program.id).status !== "unknown";

  return (
    <div
      ref={shellRef}
      tabIndex={-1}
      inert={background || undefined}
      aria-hidden={background || undefined}
      data-reduce-motion={String(reduceMotion)}
      className={`flex min-h-[100dvh] w-full flex-col bg-[var(--st-paper)] outline-none sm:h-[100dvh] sm:overflow-hidden ${
        glitch ? "st-glitch" : ""
      }`}
    >
      <main className="st-glitch-main st-home">
        <HomePane title="Shelf" className="st-area-shelf">
          <ul className="st-icon-grid">
            {SHELF_PROGRAMS.map((program, index) => (
              // Not yet shown: keeps its space, cannot be clicked or focused.
              <li key={program.id} className={loading && index >= shown ? "invisible" : undefined}>
                <ProgramIcon
                  program={program}
                  available={available(program)}
                  drawing={loading && index < shown}
                  onOpen={openProgram}
                  onHint={setHint}
                />
              </li>
            ))}
          </ul>
        </HomePane>

        <TodayPane />

        {yours.length > 0 ? (
          <HomePane title="Your programs" className="st-area-yours">
            <ul className="st-icon-grid">
              {yours.map((program) => (
                <li key={program.id}>
                  <ProgramIcon program={program} available onOpen={openProgram} onHint={setHint} />
                </li>
              ))}
            </ul>
          </HomePane>
        ) : (
          <div aria-hidden="true" className="st-area-yours st-area-yours-empty relative bg-[var(--st-paper)]">
            <Rain />
          </div>
        )}

        <div aria-hidden="true" className="st-area-rain relative bg-[var(--st-paper)]">
          <Rain falling={rainFalls({ loading, reduceMotion })} />
        </div>
      </main>

      <Sill status={status} className="st-glitch-header sticky bottom-0 z-10" />
    </div>
  );
}