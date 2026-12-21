import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import RadioDock from "@/components/sparetime/RadioDock";
import ProgramIcon from "@/components/sparetime/ProgramIcon";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { PAID_PROGRAMS } from "@/lib/paid-catalog";
import { clearReturn, currentEntryReturn, markCurrentEntry } from "@/lib/program-return";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { createActivationGuard } from "@/lib/program-activation";
import { desktopReturnOf, openedFrom } from "@/lib/program-history";
import { MORE_PROGRAMS, RESERVED_PROGRAMS, SETTINGS_PROGRAM, TEST_ACCESS_PROGRAMS, TEST_PROGRAM } from "@/lib/programs";
import { useTestAccess } from "@/hooks/useTestAccess";
import { useDesktopLoading } from "@/hooks/useDesktopLoading";
import DesktopStatus from "@/components/sparetime/DesktopStatus";

const MAIN_ICONS = [...RESERVED_PROGRAMS, MORE_PROGRAMS, SETTINGS_PROGRAM];

const GRID = "grid grid-cols-4 gap-x-1 gap-y-5 sm:grid-cols-5 sm:gap-x-3 sm:gap-y-6 lg:grid-cols-6";

/**
 * The desktop. `background` renders the same field behind an open program:
 * visible, but inert so it takes no pointer or keyboard input.
 */
export default function Desktop({ background = false }) {
  const navigate = useNavigate();
  const { rememberOpen, takeDesktopReturn, isFreshEntry, reduceMotion } = useSparetime();
  // Arriving from the entrance plays the glitch and loads the icons in once;
  // otherwise the whole desktop is there at once.
  const [glitch] = useState(() => !background && !reduceMotion && isFreshEntry());
  const { loading, shown } = useDesktopLoading(glitch, MAIN_ICONS.length);
  const [hint, setHint] = useState(null);
  const status = loading ? `Loading ${shown} of ${MAIN_ICONS.length}` : hint ? `Open ${hint}` : "Ready";
  const shellRef = useRef(null);
  // Keep the same return target when React replays an effect during development.
  // Consuming it twice would focus the desktop shell instead of the opening icon.
  const returnTargetRef = useRef(undefined);
  const [activate] = useState(createActivationGuard);
  const resolve = useProgramResolver();
  const testAccess = useTestAccess();
  const { owned } = useOwnership();
  const ownedPrograms = PAID_PROGRAMS.filter((program) => owned.has(program.id));

  // Restore the desktop where the visitor left it, and put focus back on the
  // icon that opened the program (or on the shell, after a fresh entry).
  useEffect(() => {
    if (background) return;
    clearReturn(); // reaching the desktop ends any pending return to a program
    // Without a return record (e.g. a program opened by URL then closed) the
    // desktop shell itself is the focus target.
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

  return (
    <div
      ref={shellRef}
      tabIndex={-1}
      inert={background || undefined}
      aria-hidden={background || undefined}
      data-reduce-motion={String(reduceMotion)}
      className={`st-stipple flex min-h-[100dvh] w-full flex-col outline-none ${
        glitch ? "st-glitch" : ""
      }`}
    >
      <header className="st-glitch-header flex items-center justify-between gap-3 border-b border-[var(--st-line)] px-4 py-3 sm:px-6">
        <span className="st-wordmark text-[0.8125rem]">Sparetime</span>
        <RadioDock />
      </header>

      <main className="st-glitch-main mx-auto w-full max-w-3xl flex-1 px-3 pb-16 pt-10 sm:px-6 sm:pt-14">
        <ul className={GRID}>
          {MAIN_ICONS.map((program, index) => (
            // Not yet shown: keeps its space, cannot be clicked or focused.
            <li key={program.id} className={loading && index >= shown ? "invisible" : undefined}>
              <ProgramIcon
                program={program}
                available={program === MORE_PROGRAMS || program === SETTINGS_PROGRAM || resolve(program.id).status !== "unknown"}
                drawing={loading && index < shown}
                onOpen={openProgram}
                onHint={setHint}
              />
            </li>
          ))}
        </ul>

        {!loading && ownedPrograms.length > 0 ? (
          <section aria-labelledby="owned-heading" className="mt-12 border-t border-[var(--st-line)] pt-6 sm:mt-16">
            <h2 id="owned-heading" className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
              Your programs
            </h2>
            <ul className={`${GRID} mt-4`}>
              {ownedPrograms.map((program) => (
                <li key={program.id}>
                  <ProgramIcon program={program} available onOpen={openProgram} onHint={setHint} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {!loading && testAccess === true ? (
        <section
          aria-labelledby="test-program-heading"
          className="mt-12 border-t border-[var(--st-line)] pt-6 sm:mt-16"
        >
          <h2
            id="test-program-heading"
            className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]"
          >
            Temporary development program
          </h2>
          <ul className={`${GRID} mt-4`}>
            <li>
              <ProgramIcon program={TEST_PROGRAM} available onOpen={openProgram} onHint={setHint} />
            </li>
            {TEST_ACCESS_PROGRAMS.map((program) => (
              <li key={program.id}>
                <ProgramIcon program={program} available onOpen={openProgram} onHint={setHint} />
              </li>
            ))}
          </ul>
        </section>
        ) : null}
      </main>
      <DesktopStatus text={status} />

    </div>
  );
}