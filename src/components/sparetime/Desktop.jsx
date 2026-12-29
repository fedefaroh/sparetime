import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import Machine from "@/components/sparetime/Machine";
import HomeView from "@/components/sparetime/HomeView";
import HomeRoom from "@/components/sparetime/home/HomeRoom";
import ProgramLibrary from "@/components/sparetime/ProgramLibrary";
import SystemBar from "@/components/sparetime/SystemBar";
import SystemHeader from "@/components/sparetime/SystemHeader";
import ProgramDrawer from "@/components/sparetime/ProgramDrawer";
import { WholeScreen } from "@/components/sparetime/room/WholeScreen";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { clearReturn, currentEntryReturn, markCurrentEntry } from "@/lib/program-return";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { createActivationGuard } from "@/lib/program-activation";
import { desktopReturnOf, openedFrom, switchedState } from "@/lib/program-history";
import { isRegisteredProgram } from "@/lib/program-registry";
import { layoutFor, programEntry } from "@/lib/machine";
import { openSound } from "@/lib/system-sounds";
import { useLibraryPrograms } from "@/hooks/useLibraryPrograms";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { getReady, useReadyPrograms } from "@/hooks/useReadyPrograms";
import { useHomePreview } from "@/hooks/useHomePreview";
import { useCloseProgram } from "@/hooks/useCloseProgram";

/**
 * The Sparetime environment for /desktop (home) and every /program/{id}
 * route. `activeId` is the open program and `children` its window. Home is one room
 * (HomeRoom) that holds everything, and so are the App Store, Settings and any other screen that's a Room; with any other program open the header, the status bar and the
 * Program Library stand round it, and selecting another switches straight to it.
 */
export default function Desktop({ activeId = null, children }) {
  const navigate = useNavigate();
  const router = useRouter();
  const closeProgram = useCloseProgram();
  const { rememberOpen, takeDesktopReturn, isFreshEntry, isReturningEntry, reduceMotion } = useSparetime();
  const [lastId, rememberLast] = useHomePreview();
  const keyboard = useKeyboardInset();
  const resolve = useProgramResolver();
  // Visible programs (existing access rule) in the person's saved order.
  const programs = useLibraryPrograms();
  // Arriving from the entrance, the room grows out from round the window once.
  const [arriving, setArriving] = useState(() => !activeId && !reduceMotion && isFreshEntry());
  const [returning] = useState(isReturningEntry);
  const arrived = useCallback(() => setArriving(false), []);
  const [hint, setHint] = useState(null);
  const pointAt = (program) => {
    setHint(program);
    getReady(program);
  };
  useReadyPrograms(programs, !activeId);
  const shellRef = useRef(null);
  // Keep the same return target when React replays an effect during development.
  const returnTargetRef = useRef(undefined);
  const [activate] = useState(createActivationGuard);
  const [whole, setWhole] = useState(false); // a screen inside the open program is a room of its own
  const layout = whole && activeId ? "room" : layoutFor(activeId);
  const own = !activeId || layout === "room"; // a room holds everything itself, so nothing stands round it

  // A program that opened successfully is remembered for the door at home. Settings and the App Store are only passed through.
  const activeResolved = activeId && resolve(activeId).status === "resolved";
  useEffect(() => {
    if (activeResolved && programs.some((p) => p.id === activeId && p.category !== "system")) rememberLast(activeId);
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
    // It may stand on another shelf: then that shelf's button takes the focus.
    const heading = next?.id ? document.getElementById(`group-${programEntry(next.id)?.category}`) : null;
    const target = [icon, heading].find((element) => element?.getClientRects().length) ?? shellRef.current;
    target?.focus({ preventScroll: true });
  }, [activeId, takeDesktopReturn]);

  // Every tile opens through the central resolver; the program route shows the
  // program or its locked state. The guard turns repeated input into one navigation.
  const openProgram = (program, search = {}) => {
    if (program.id === activeId || resolve(program.id).status === "unknown") return;
    return activate(async () => {
      openSound();
      if (activeId) {
        // Switch: replace this entry and keep its origin, so Back still lands home.
        const state = switchedState(router.state.location.state, program.id, isRegisteredProgram);
        await navigate({ to: "/program/$programId", search, params: { programId: program.id }, replace: true, state });
        return;
      }
      rememberOpen(program.id, 0);
      const origin = { kind: "desktop", focus: program.id, scrollY: 0 };
      markCurrentEntry({ focus: origin.focus, scrollY: origin.scrollY });
      await navigate({ to: "/program/$programId", search, params: { programId: program.id }, state: openedFrom(origin) });
    });
  };

  const openTimers = () => openProgram(programEntry("clock"), { view: "timers" });

  const workspace = activeId ? (
    <>
      {/* A small program floats over the view from home. */}
      {layout === "pocket" ? <HomeView moving={!reduceMotion} /> : null}
      {children}
    </>
  ) : (
    <HomeRoom
      programs={programs}
      lastId={lastId}
      rainFalling={!reduceMotion}
      arriving={arriving}
      returning={returning}
      onArrived={arrived}
      onOpen={openProgram}
      onOpenClock={openTimers}
    />
  );

  return (
    <Machine
      shellRef={shellRef}
      layout={layout}
      keyboard={keyboard}
      reduceMotion={reduceMotion}
      header={own ? null : <SystemHeader onHome={closeProgram} drawer={<ProgramDrawer programs={programs} activeId={activeId} onOpen={openProgram} />} />}
      workspace={<WholeScreen.Provider value={setWhole}>{workspace}</WholeScreen.Provider>}
      bar={own ? null : <SystemBar hint={hint} hideRadio={activeId === "radio"} onOpenClock={activeId === "clock" ? undefined : openTimers} />}
      library={own ? null : (
        <ProgramLibrary
          programs={programs}
          activeId={activeId}
          compact={layout === "stage"}
          onOpen={openProgram}
          onHint={pointAt}
        />
      )}
    />
  );
}