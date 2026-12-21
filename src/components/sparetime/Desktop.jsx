import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import RadioDock from "@/components/sparetime/RadioDock";
import ProgramIcon from "@/components/sparetime/ProgramIcon";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { PAID_PROGRAMS } from "@/lib/paid-catalog";
import { clearInternetReturn } from "@/lib/internet-return";
import { isProgramAvailable } from "@/lib/program-registry";
import { MORE_PROGRAMS, RESERVED_PROGRAMS, SETTINGS_PROGRAM, TEST_ACCESS_PROGRAMS, TEST_PROGRAM } from "@/lib/programs";
import { useTestAccess } from "@/hooks/useTestAccess";

const GRID = "grid grid-cols-4 gap-x-1 gap-y-5 sm:grid-cols-5 sm:gap-x-3 sm:gap-y-6 lg:grid-cols-6";

/**
 * The desktop. `background` renders the same field behind an open program:
 * visible, but inert so it takes no pointer or keyboard input.
 */
export default function Desktop({ background = false }) {
  const navigate = useNavigate();
  const { rememberOpen, takeDesktopReturn, reduceMotion } = useSparetime();
  const shellRef = useRef(null);
  const openingRef = useRef(false);
  const testAccess = useTestAccess();
  const { owned } = useOwnership();
  const ownedPrograms = PAID_PROGRAMS.filter((program) => owned.has(program.id));

  // Restore the desktop where the visitor left it, and put focus back on the
  // icon that opened the program (or on the shell, after a fresh entry).
  useEffect(() => {
    if (background) return;
    clearInternetReturn(); // reaching the desktop ends any pending trip back to an article
    const next = takeDesktopReturn();
    if (!next) return;
    window.scrollTo(0, next.scrollY);
    const icon = next.id ? document.getElementById(`program-${next.id}`) : null;
    (icon ?? shellRef.current)?.focus({ preventScroll: true });
  }, [background, takeDesktopReturn]);

  const openProgram = async (program) => {
    if (background || openingRef.current || !isProgramAvailable(program.id)) return;
    openingRef.current = true;
    try {
      rememberOpen(program.id);
      await navigate({ to: "/program/$programId", params: { programId: program.id } });
    } finally {
      openingRef.current = false;
    }
  };

  return (
    <div
      ref={shellRef}
      tabIndex={-1}
      inert={background || undefined}
      aria-hidden={background || undefined}
      data-reduce-motion={String(reduceMotion)}
      className={`st-stipple flex min-h-[100dvh] w-full flex-col outline-none ${
        background ? "" : "st-fade-in"
      }`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-[var(--st-line)] px-4 py-3 sm:px-6">
        <span className="st-wordmark text-[0.8125rem]">Sparetime</span>
        <RadioDock />
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-3 pb-16 pt-10 sm:px-6 sm:pt-14">
        <ul className={GRID}>
          {RESERVED_PROGRAMS.map((program) => (
            <li key={program.id}>
              <ProgramIcon
                program={program}
                available={isProgramAvailable(program.id)}
                onOpen={openProgram}
              />
            </li>
          ))}
          <li>
            <ProgramIcon program={MORE_PROGRAMS} available onOpen={openProgram} />
          </li>
          <li>
            <ProgramIcon program={SETTINGS_PROGRAM} available onOpen={openProgram} />
          </li>
        </ul>

        {ownedPrograms.length > 0 ? (
          <section aria-labelledby="owned-heading" className="mt-12 border-t border-[var(--st-line)] pt-6 sm:mt-16">
            <h2 id="owned-heading" className="text-[10px] uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
              Your programs
            </h2>
            <ul className={`${GRID} mt-4`}>
              {ownedPrograms.map((program) => (
                <li key={program.id}>
                  <ProgramIcon program={program} available onOpen={openProgram} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {testAccess === true ? (
        <section
          aria-labelledby="test-program-heading"
          className="mt-12 border-t border-[var(--st-line)] pt-6 sm:mt-16"
        >
          <h2
            id="test-program-heading"
            className="text-[10px] uppercase tracking-[0.18em] text-[var(--st-ink-soft)]"
          >
            Temporary development program
          </h2>
          <ul className={`${GRID} mt-4`}>
            <li>
              <ProgramIcon program={TEST_PROGRAM} available onOpen={openProgram} />
            </li>
            {TEST_ACCESS_PROGRAMS.map((program) => (
              <li key={program.id}>
                <ProgramIcon program={program} available onOpen={openProgram} />
              </li>
            ))}
          </ul>
        </section>
        ) : null}
      </main>
    </div>
  );
}