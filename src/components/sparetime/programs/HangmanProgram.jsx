import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import RadioDock from "@/components/sparetime/RadioDock";
import Play from "@/components/sparetime/hangman/Play";
import Shed from "@/components/sparetime/hangman/Shed";
import Slate from "@/components/sparetime/hangman/Slate";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { drawFieldRoom, drawShed, drawSlate, planField, planShed } from "@/lib/field-room";
import { loadHangman, useHangmanStore } from "@/lib/hangman-store";

/**
 * Hangman, at the edge of a cornfield: each letter found is brought to the fence by a crow, and each miss puts up another
 * piece of the scarecrow. The words are in crates in the shed, and there's a slate for setting one. The rules are in
 * hangman-logic.js, the picture in scarecrow-field.js and where everything stands in field-room.js. The server can't know
 * the saved game, so it fills in on the device.
 */
export default function HangmanProgram() {
  const closeProgram = useCloseProgram();
  const { game, saved } = useHangmanStore();
  const [view, setView] = useState("field"); // or "shed", or "slate"
  const roomRef = useRef(null), from = useRef(null);
  useEffect(loadHangman, []);
  const show = (next) => { from.current = view; setView(next); };
  useEffect(() => {
    if (!from.current || view === "slate") return;
    const back = { shed: "[data-shed]", slate: "[aria-label='The word']" }[from.current];
    roomRef.current?.querySelector(view === "shed" ? ".st-crate[aria-pressed='true']" : back)?.focus({ preventScroll: true });
  }, [view]);

  const round = game?.round, box = game?.box ?? "any";
  const used = useMemo(() => Object.fromEntries((round?.guessed ?? []).map((letter) => [letter, round.word.includes(letter)])), [round]);
  const draw = useCallback((plan, part) => (view === "field" ? drawFieldRoom(plan, part, used) : view === "shed" ? drawShed(plan, part, box) : drawSlate(plan, part)), [view, used, box]);
  return (
    <Room programId="hangman" title="Hangman" planOf={view === "field" ? planField : planShed} draw={draw} foot={false} shrinks={view === "slate"} onStep={() => (view === "field" ? null : () => show("field"))} onClose={closeProgram}>
      {({ plan, place, part }) => (game ? (
        <div ref={roomRef} className="st-vera st-hangman" data-shape={plan.shape}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          {view === "field" ? <Play plan={plan} place={place} part={part} game={game} onShed={() => show("shed")} onSlate={() => show("slate")} />
            : view === "shed" ? <Shed plan={plan} place={place} game={game} onField={() => show("field")} /> : <Slate plan={plan} place={place} onField={() => show("field")} />}
          {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so your words last only until you leave.</p>}
        </div>
      ) : null)}
    </Room>
  );
}
