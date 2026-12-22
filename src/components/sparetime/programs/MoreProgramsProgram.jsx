import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { createActivationGuard } from "@/lib/program-activation";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { useTestAccess } from "@/hooks/useTestAccess";
import { APP_STORE_PROGRAMS } from "@/lib/app-catalog";
import { isProgramListed } from "@/lib/availability";
import { isRegisteredProgram } from "@/lib/program-registry";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { currentEntryReturn, markCurrentEntry, stageReturn, takeReturn } from "@/lib/program-return";

const BTN = "st-hand st-button";

/** The private App Store: installable programs, without purchases or accounts. */
export default function MoreProgramsProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const bodyRef = useRef(null);
  const [activate] = useState(createActivationGuard);
  const { isInstalled, install, uninstall } = useInstalledPrograms();
  const { owned, preview } = useOwnership();
  const testAccess = useTestAccess();

  useEffect(() => {
    const back = takeReturn("more-programs") ?? currentEntryReturn();
    if (!back) return;
    if (bodyRef.current) bodyRef.current.scrollTop = Number(back.scrollTop) || 0;
    if (typeof back.focus === "string") document.getElementById(back.focus)?.focus({ preventScroll: true });
  }, []);

  const open = async (programId, focus) => {
    const restore = { scrollTop: bodyRef.current?.scrollTop ?? 0, focus };
    const origin = { kind: "program", programId: "more-programs", restore };
    if (!isValidDestination(programId, origin, isRegisteredProgram)) return;
    await activate(async () => {
      stageReturn("more-programs", restore);
      markCurrentEntry(restore);
      await navigate({ to: "/program/$programId", params: { programId }, state: openedFrom(origin) });
    });
  };

  const canOpen = (programId) => {
    if (programId === "falcon") return true;
    return preview || owned.has(programId) || (testAccess === true && ["mothlight", "photo-booth", "pattern-maker", "last-kick"].includes(programId));
  };

  return (
    <ProgramWindow title="App Store" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="60rem">
      <div className="mx-auto w-full space-y-6">
        <header className="space-y-2">
          <p className="font-display text-[1.6rem]">More programs</p>
          <p className="max-w-2xl text-sm text-[var(--st-ink-soft)]">
            Add programs to your Sparetime computer. This private store installs programs already included in Sparetime; nothing is purchased or deleted.
          </p>
        </header>

        <section aria-labelledby="installed-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3 border-b border-[var(--st-line)] pb-2">
            <h3 id="installed-heading" className="st-title">Available in this store</h3>
            <span className="text-sm text-[var(--st-ink-soft)]">
              {APP_STORE_PROGRAMS.filter((program) => isInstalled(program.id)).length} installed
            </span>
          </div>
          <ul className="grid gap-3 window-wide:grid-cols-2">
            {APP_STORE_PROGRAMS.filter((program) => isProgramListed(program.id)).map((program) => {
              const installedHere = isInstalled(program.id);
              const openable = canOpen(program.id);
              return (
                <li key={program.id} id={`entry-${program.id}`} className="flex gap-3 rounded-[var(--st-radius-lg)] border border-[var(--st-line)] p-3">
                  <img src={program.icon} alt="" width="40" height="40" draggable={false} className="h-10 w-10 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="text-[16px] font-semibold leading-tight">{program.name}</h4>
                      <span className="text-sm text-[var(--st-ink-soft)]">{program.note}</span>
                    </div>
                    <p className="text-sm">{program.blurb}</p>
                    <div className="flex flex-wrap gap-2">
                      {installedHere && openable ? (
                        <button type="button" id={`open-${program.id}`} onClick={() => open(program.id, `open-${program.id}`)} className={BTN}>Open</button>
                      ) : null}
                      <button
                        type="button"
                        id={`${installedHere ? "remove" : "install"}-${program.id}`}
                        onClick={() => (installedHere ? uninstall(program.id) : install(program.id))}
                        className={BTN}
                      >
                        {installedHere ? "Remove" : "Install"}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="included-heading" className="space-y-3">
          <h3 id="included-heading" className="st-title border-b border-[var(--st-line)] pb-2">Included with Sparetime</h3>
          <p className="text-sm text-[var(--st-ink-soft)]">Calendar, Clock, Notes, Radio, Video, and the other built-in programs are part of the computer and cannot be removed.</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {["Calendar", "Clock", "Notes", "Radio", "Video", "Pixel Draw", "Tic-Tac-Toe"].map((name) => <span key={name}>{name}</span>)}
          </div>
        </section>

        <p className="border-t border-[var(--st-line)] pt-3 text-sm text-[var(--st-ink-soft)]">
          Programs can be removed from the desktop and restored here later. Saved work and program code remain in Sparetime.
        </p>
      </div>
    </ProgramWindow>
  );
}
