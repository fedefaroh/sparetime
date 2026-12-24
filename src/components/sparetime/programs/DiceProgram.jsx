import { useState } from "react";
import DieFace from "@/components/sparetime/dice/DieFace";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { DICE_KEY, HISTORY_LIMIT, MAX_DICE, clearRolls, parseDice, roll, setCount, total } from "@/lib/dice-logic";
import { readStoredString, writeStoredString } from "@/lib/storage";

const COUNTS = Array.from({ length: MAX_DICE }, (_, index) => index + 1);

/** Dice: choose how many, roll, and see the total and recent rolls. Saved on this device. */
export default function DiceProgram() {
  const closeProgram = useCloseProgram();
  const [state, setState] = useState(() => parseDice(readStoredString(DICE_KEY)));

  const update = (next) => {
    setState(next);
    writeStoredString(DICE_KEY, JSON.stringify(next));
  };

  // The last roll stays on the table until the number of dice changes.
  const last = state.rolls[0];
  const shown = last?.length === state.count ? last : null;

  return (
    <ProgramWindow title="Dice" onClose={closeProgram} desktopWidth="32rem">
      <div className="mx-auto w-full max-w-[28rem] space-y-5">
        <div role="group" aria-label="Number of dice" className="grid grid-cols-6 gap-2">
          {COUNTS.map((count) => (
            <button
              key={count}
              type="button"
              aria-pressed={state.count === count}
              aria-label={`${count} ${count === 1 ? "die" : "dice"}`}
              onClick={() => update(setCount(state, count))}
              className={`st-hand st-button px-0 ${state.count === count ? "st-on" : ""}`}
            >
              {count}
            </button>
          ))}
        </div>

        <div className="flex min-h-[13rem] flex-wrap content-center items-center justify-center gap-3">
          {Array.from({ length: state.count }, (_, index) => <DieFace key={index} face={shown?.[index]} />)}
        </div>

        <p role="status" className="text-center">
          <span className="block text-sm text-[var(--st-ink-soft)]">Total</span>
          <span className="block font-display text-[2rem] leading-tight tabular-nums">{shown ? total(shown) : "–"}</span>
          <span className="sr-only">{shown ? `Rolled ${shown.join(", ")}` : "Not rolled yet"}</span>
        </p>

        <button type="button" onClick={() => update(roll(state))} className="st-hand st-button st-button-primary w-full">Roll</button>

        <section aria-labelledby="dice-recent" className="space-y-2 border-t border-[var(--st-line)] pt-4">
          <div className="flex min-h-[2.25rem] items-center justify-between gap-3">
            <h3 id="dice-recent" className="st-title">Recent rolls</h3>
            {state.rolls.length > 0 ? (
              <button type="button" onClick={() => update(clearRolls(state))} className="st-hand st-button st-button-quiet">Clear</button>
            ) : null}
          </div>
          {state.rolls.length > 0 ? (
            <ol className="text-[15px] tabular-nums">
              {state.rolls.map((dice, index) => (
                <li key={state.rolls.length - index} className="flex justify-between gap-3 border-b border-[var(--st-line)] py-2 last:border-b-0">
                  <span className="text-[var(--st-ink-soft)]">{dice.join(" + ")}</span>
                  <span className="font-semibold">{total(dice)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-[var(--st-ink-soft)]">Your last {HISTORY_LIMIT} rolls will appear here.</p>
          )}
        </section>
      </div>
    </ProgramWindow>
  );
}
