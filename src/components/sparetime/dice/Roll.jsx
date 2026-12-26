import { useState } from "react";
import DiceTable from "@/components/sparetime/dice/DiceTable";
import { useThrow } from "@/hooks/useThrow";
import { HISTORY_LIMIT, MAX_DICE, clearRolls, roll, setCount, total } from "@/lib/dice-logic";

const COUNTS = Array.from({ length: MAX_DICE }, (_, index) => index + 1);
const rollOf = ({ rolls, count }) => (rolls[0]?.length === count ? rolls[0] : null);

/** Plain dice: choose how many, throw them, keep any back, and see the total. */
export default function Roll({ state, onChange, sound }) {
  const { throws, rolling, shown, start, settled } = useThrow(state);
  const [kept, setKept] = useState([]);
  const dice = rollOf(state);
  const last = rollOf(shown);
  const holding = Array.from({ length: state.count }, (_, index) => Boolean(last && kept[index]));
  const canThrow = !holding.every(Boolean);
  const next = () => {
    if (rolling || !canThrow) return;
    start();
    onChange(roll(state, undefined, holding));
  };
  const some = holding.some(Boolean);

  return (
    <div className="grid items-start gap-6 window-wide:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <div role="group" aria-label="Number of dice" className="grid grid-cols-6 gap-2">
          {COUNTS.map((count) => (
            <button
              key={count}
              type="button"
              aria-pressed={state.count === count}
              aria-disabled={rolling || undefined}
              aria-label={`${count} ${count === 1 ? "die" : "dice"}`}
              onClick={() => { if (rolling) return; setKept([]); onChange(setCount(state, count)); }}
              className={`st-hand st-button px-0 ${state.count === count ? "st-on" : ""}`}
            >
              {count}
            </button>
          ))}
        </div>
        <DiceTable
          dice={dice} kept={holding} count={state.count} throws={throws} rolling={rolling} canThrow={canThrow} sound={sound}
          onThrow={next} onSettled={settled} onKeep={(index) => setKept((now) => Array.from({ length: state.count }, (_, at) => Boolean(now[at]) !== (at === index)))}
        />
        <p role="status" className="flex min-h-[2.75rem] items-baseline justify-center gap-3 text-center">
          {rolling || !last ? (
            <span className="text-[15px] text-[var(--st-ink-soft)]">{rolling ? "" : "Hold the table to shake them, and let go to throw."}</span>
          ) : (
            <>
              <span className="text-[15px] text-[var(--st-ink-soft)]">Total</span>
              <span className="font-display text-[2rem] leading-tight tabular-nums">{total(last)}</span>
              <span className="sr-only">Rolled {last.join(", ")}</span>
            </>
          )}
        </p>
        <button type="button" aria-disabled={rolling || !canThrow || undefined} onClick={next} className="st-hand st-button st-button-primary w-full">{some ? "Roll the rest" : "Roll"}</button>
        <p className="text-center text-sm text-[var(--st-ink-soft)]">{canThrow ? "Tap a die to keep it for the next roll." : "Every die is kept. Tap one to let it go."}</p>
      </div>

      <section aria-labelledby="dice-recent" className="space-y-2">
        <div className="flex min-h-[2.75rem] items-center justify-between gap-3">
          <h3 id="dice-recent" className="st-title">Recent rolls</h3>
          {shown.rolls.length > 0 && !rolling ? <button type="button" onClick={() => { setKept([]); onChange(clearRolls(state)); }} className="st-hand st-button st-button-quiet">Clear</button> : null}
        </div>
        {shown.rolls.length > 0 ? (
          <ol className="text-[15px] tabular-nums">
            {shown.rolls.map((dice, index) => (
              <li key={shown.rolls.length - index} className="flex justify-between gap-3 border-b border-[var(--st-line)] py-2 last:border-b-0">
                <span className="text-[var(--st-ink-soft)]">{dice.join(" + ")}</span>
                <span className="font-semibold">{total(dice)}</span>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm text-[var(--st-ink-soft)]">Your last {HISTORY_LIMIT} rolls will appear here.</p>}
      </section>
    </div>
  );
}
