import { useEffect, useRef, useState } from "react";
import Boxes from "@/components/sparetime/hangman/Boxes";
import Play from "@/components/sparetime/hangman/Play";
import SetWord from "@/components/sparetime/hangman/SetWord";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { loadHangman, useHangmanStore } from "@/lib/hangman-store";

const VIEWS = [["play", "Play"], ["boxes", "Word boxes"], ["set", "Set a word"]];

/**
 * Hangman, out in a field: each letter found brings a crow, and each miss puts up another
 * piece of the scarecrow. The rules are in hangman-logic.js and the words in hangman-words.js.
 * The server can't know the saved game, so the window fills in on the device.
 */
export default function HangmanProgram() {
  const closeProgram = useCloseProgram();
  const { game, saved } = useHangmanStore();
  const [view, setView] = useState("play");
  const headingRef = useRef(null);
  const bodyRef = useRef(null);
  const moved = useRef(false);
  useEffect(loadHangman, []);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    bodyRef.current?.scrollTo({ top: 0 });
    (headingRef.current ?? bodyRef.current?.querySelector('[aria-label="The word"]'))?.focus({ preventScroll: true });
  }, [view]);
  const show = (next) => {
    moved.current = true;
    setView(next);
  };

  return (
    <ProgramWindow title="Hangman" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="48rem">
      {game ? (
        <div className="mx-auto w-full max-w-[42rem] space-y-5 text-[16px] leading-relaxed">
          <nav aria-label="Hangman" className="flex flex-wrap gap-x-5 border-b border-[var(--st-line)]">
            {VIEWS.map(([id, name]) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => (view === id ? null : show(id))} className="st-hand st-view-tab">{name}</button>)}
          </nav>
          {saved ? null : <p role="status">This device isn’t saving, so your words last only until you leave.</p>}
          {view === "play" ? <Play game={game} onSetWord={() => show("set")} /> : view === "boxes" ? <Boxes game={game} headingRef={headingRef} onPlay={() => show("play")} /> : <SetWord headingRef={headingRef} onPlay={() => show("play")} />}
        </div>
      ) : <div />}
    </ProgramWindow>
  );
}
