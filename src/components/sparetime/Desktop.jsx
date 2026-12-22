import { useEffect, useRef, useState } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import Machine from "@/components/sparetime/Machine";
import HomeWorkspace from "@/components/sparetime/HomeWorkspace";
import ProgramLibrary from "@/components/sparetime/ProgramLibrary";
import SystemBar from "@/components/sparetime/SystemBar";
import SystemHeader from "@/components/sparetime/SystemHeader";
import ProgramDrawer from "@/components/sparetime/ProgramDrawer";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { clearReturn, currentEntryReturn, markCurrentEntry } from "@/lib/program-return";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { createActivationGuard } from "@/lib/program-activation";
import { desktopReturnOf, openedFrom, switchedState } from "@/lib/program-history";
import { isRegisteredProgram } from "@/lib/program-registry";
import { layoutFor, previewProgram } from "@/lib/machine";
import { useLibraryPrograms } from "@/hooks/useLibraryPrograms";
import { useDesktopLoading } from "@/hooks/useDesktopLoading";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { useHomePreview } from "@/hooks/useHomePreview";
import { useCloseProgram } from "@/hooks/useCloseProgram";

/**
 * The Sparetime environment for /desktop (home) and every /program/{id}
 * route. `activeId` is the open program and `children` its window. The
 * Program Library stays usable with a program open: selecting another program
 * switches straight to it.
 */
export default function Desktop({ activeId = null, children }) {
  const navigate = useNavigate();
  const router = useRouter();
  const closeProgram = useCloseProgram();
  const { rememberOpen, takeDesktopReturn, isFreshEntry, reduceMotion } = useSparetime();
  const [rememberedPreview, rememberPreview] = useHomePreview();
  const keyboard = useKeyboardInset();
  const resolve = useProgramResolver();
  // Visible programs (existing access rule) in the person's saved order.
  const programs = useLibraryPrograms();
  // Arriving from the entrance plays the glitch and loads the library in once.
  const [glitch] = useState(() => !activeId && !reduceMotion && isFreshEntry());
  const { loading, shown } = useDesktopLoading(glitch, programs.length);
  const [hint, setHint] = useState(null);
  const [hovered, setHovered] = useState(null);
  const status = loading ? `Loading ${Math.min(shown, programs.length)} of ${programs.length}` : hint ? `Open ${hint.name}` : "Ready";
  const shellRef = useRef(null);
  // Keep the same return target when React replays an effect during development.
  const returnTargetRef = useRef(undefined);
  const [activate] = useState(createActivationGuard);
  const layout = layoutFor(activeId);

  // A program that opened successfully becomes the next home preview.
  const activeResolved = activeId && resolve(activeId).status === "resolved";
  useEffect(() => {
    if (activeResolved && programs.some((p) => p.id === activeId)) rememberPreview(activeId);
  }, [activeResolved, activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Home: restore focus to the tile that opened the program (or the environment, after a fresh entry).
  useEffect(() => {
    if (activeId) return;
    clearReturn(); // reaching home ends any pending return to a program
    if (returnTargetRef.current === undefined) {
      returnTargetRef.current = takeDesktopReturn() ?? desktopReturnOf(currentEntryReturn()) ?? null;
    }
    const next = returnTargetRef.current;
    const icon = next?.id ? document.getElementById(`program-${next.id}`) : null;
    (icon ?? shellRef.current)?.focus({ preventScroll: true });
  }, [activeId, takeDesktopReturn]);

  // Every tile opens through the central resolver; the program route shows the
  // program or its locked state. The guard turns repeated input into one navigation.
  const openProgram = (program) => {
    if (program.id === activeId || resolve(program.id).status === "unknown") return;
    return activate(async () => {
      if (activeId) {
        // Switch: replace this entry and keep its origin, so Back still lands home.
        const state = switchedState(router.state.location.state, program.id, isRegisteredProgram);
        await navigate({ to: "/program/$programId", params: { programId: program.id }, replace: true, state });
        return;
      }
      rememberOpen(program.id, 0);
      const origin = { kind: "desktop", focus: program.id, scrollY: 0 };
      markCurrentEntry({ focus: origin.focus, scrollY: origin.scrollY });
      await navigate({ to: "/program/$programId", params: { programId: program.id }, state: openedFrom(origin) });
    });
  };

  const onHint = (program) => {
    setHint(program);
    if (program) setHovered(program);
  };
  const preview = hovered ?? previewProgram(rememberedPreview, programs);

  return (
    <Machine
      shellRef={shellRef}
      layout={layout}
      keyboard={keyboard}
      glitch={glitch}
      reduceMotion={reduceMotion}
      header={
        <SystemHeader
          onHome={activeId ? closeProgram : undefined}
          drawer={activeId ? <ProgramDrawer programs={programs} activeId={activeId} onOpen={openProgram} /> : null}
        />
      }
      workspace={activeId ? children : <HomeWorkspace program={preview} rainFalling={!reduceMotion} />}
      bar={<SystemBar status={status} hideRadio={activeId === "radio"} />}
      library={
        <ProgramLibrary
          programs={programs}
          activeId={activeId}
          compact={layout === "stage"}
          loading={loading}
          shown={shown}
          onOpen={openProgram}
          onHint={onHint}
        />
      }
    />
  );
}