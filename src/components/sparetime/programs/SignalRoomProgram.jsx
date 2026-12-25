import { useEffect, useRef, useState } from "react";
import { useHydrated, useNavigate, useRouter } from "@tanstack/react-router";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import DeskScene from "@/components/sparetime/signalroom/DeskScene";
import Ending from "@/components/sparetime/signalroom/Ending";
import Notebook from "@/components/sparetime/signalroom/Notebook";
import Papers from "@/components/sparetime/signalroom/Papers";
import StepPanel from "@/components/sparetime/signalroom/StepPanel";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useSignalDesk } from "@/hooks/useSignalDesk";
import { useSignalLog } from "@/hooks/useSignalLog";
import { createActivationGuard } from "@/lib/program-activation";
import { originOf } from "@/lib/program-history";
import { CASE, SOLVED, cluesAt } from "@/lib/signal-case";
import { withDone } from "@/lib/signal-log";

const PIANO = new Set(["clean", "room", "whole", "tonight"]); // tapes with the piano in them: Studio B lights up, once it has been placed
const NOON = 12 * 60;

/**
 * Signal Room: a mystery solved by listening. Complete for everyone, with no account.
 * Opened from The Third Channel it can go straight back to that article.
 */
export default function SignalRoomProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const router = useRouter();
  const desk = useSignalDesk();
  const { log, update } = useSignalLog();
  const [activate] = useState(createActivationGuard);
  const [staying, setStaying] = useState(null); // a step just solved, until Go on is pressed
  const headingRef = useRef(null);

  // Read from this entry's history origin after mount, so it survives refresh and matches
  // the server render first. On in-app navigation it is known on the first render, so the
  // back button does not pop in a frame later (A03-W2-F06).
  const hydrated = useHydrated();
  const readFromArticle = () => originOf(router.state.location.state, (id) => id === "internet")?.programId === "internet";
  const [fromArticle, setFromArticle] = useState(() => hydrated && readFromArticle());
  useEffect(() => {
    setFromArticle(originOf(router.state.location.state, (id) => id === "internet")?.programId === "internet");
  }, [router]);
  // From the article, going back is Close itself (the article is the previous entry).
  // Otherwise the archive replaces this entry and keeps its origin.
  const toArchive = () =>
    activate(() => (fromArticle ? closeProgram() : navigate({ to: "/program/$programId", params: { programId: "internet" }, replace: true, state: true })));

  const step = staying ?? log.step;
  const finished = step === SOLVED;
  const solved = staying !== null;
  const goOn = () => {
    desk.stop();
    setStaying(null);
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.closest("section")?.scrollIntoView({ block: "nearest" });
    });
  };
  const solve = (index) => {
    update((saved) => withDone(saved, index));
    if (index + 1 === SOLVED) goOn(); // the report goes straight to its ending
    else setStaying(index);
  };

  return (
    <ProgramWindow title="Signal Room" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[60rem] space-y-4">
        {fromArticle ? (
          <button type="button" onClick={toArchive} className="st-hand st-button">&larr; Back to The Third Channel</button>
        ) : null}
        <div className="grid gap-4 window-wide:grid-cols-2 window-wide:items-start">
          <div className="space-y-4">
            <DeskScene
              playing={desk.tape !== null}
              piano={PIANO.has(desk.tape) && log.step > 2}
              cords={log.step > 3}
              turned={finished}
              night={finished}
              entries={cluesAt(log.step).length}
              minutes={finished ? 22 * 60 : NOON}
              level={desk.level}
            />
            {log.step === 0 && !solved ? (
              <div>
                <p className="text-sm text-[var(--st-ink-soft)]">Case: {CASE.title}</p>
                <p className="mt-1 text-[15px] leading-relaxed">{CASE.job}</p>
              </div>
            ) : null}
            {finished ? (
              <Ending desk={desk} words={log.words} headingRef={headingRef} onArchive={toArchive} />
            ) : (
              <StepPanel key={step} index={step} solved={solved} desk={desk} words={log.words} headingRef={headingRef} onSolved={solve} onNext={goOn} />
            )}
            {desk.problem ? <p role="alert" className="text-[15px]">{desk.problem}</p> : null}
          </div>
          <div className="space-y-4">
            <Notebook step={log.step} desk={desk} />
            <Papers />
            <button type="button" aria-pressed={log.words} onClick={() => update((saved) => ({ ...saved, words: !saved.words }))} className={`st-hand st-button w-full ${log.words ? "st-on" : ""}`}>
              Describe the sounds: {log.words ? "on" : "off"}
            </button>
          </div>
        </div>
      </div>
    </ProgramWindow>
  );
}
