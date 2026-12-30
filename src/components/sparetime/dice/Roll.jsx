import { useState } from "react";
import DiceTable from "@/components/sparetime/dice/DiceTable";
import Says from "@/components/sparetime/dice/Says";
import Cut from "@/components/sparetime/home/Cut";
import { useThrow } from "@/hooks/useThrow";
import { HISTORY_LIMIT, MAX_DICE, clearRolls, roll, setCount, total } from "@/lib/dice-logic";

const COUNTS = Array.from({ length: MAX_DICE }, (_, index) => index + 1);
const rollOf = ({ rolls, count }) => (rolls[0]?.length === count ? rolls[0] : null);

/** Plain dice: choose how many, throw them, keep any back, and see the total. */
export default function Roll({ plan, part, place, state, onChange }) {
  const { throws, rolling, shown, start, settled } = useThrow(state);
  const [kept, setKept] = useState([]);
  const dice = rollOf(state), last = rollOf(shown), wide = plan.shape === "wide", { board } = plan;
  const holding = Array.from({ length: state.count }, (_, index) => Boolean(last && kept[index]));
  const canThrow = !holding.every(Boolean), some = holding.some(Boolean), clear = shown.rolls.length > 0 && !rolling;
  const next = () => {
    if (rolling || !canThrow) return;
    start();
    onChange(roll(state, undefined, holding));
  };
  const before = shown.rolls.slice(last ? 1 : 0, 6).map(total);
  const hint = !last ? "Hold the well to shake them, and let go to throw." : !canThrow ? "Every die is kept. Press one to let it go." : wide || !before.length ? "Press a die to keep it for the next roll." : `Before that: ${before.join(", ")}`;
  return (
    <>
      <DiceTable plan={plan} part={part} place={place} dice={dice} kept={holding} count={state.count} throws={throws} rolling={rolling} canThrow={canThrow} onThrow={next} onSettled={settled} onKeep={(index) => setKept((now) => Array.from({ length: state.count }, (_, at) => Boolean(now[at]) !== (at === index)))} />
      <Says plan={plan} place={place} big={last && !rolling ? total(last) : null}>{rolling ? "" : hint}{last && !rolling ? <span className="sr-only">{` Rolled ${last.join(", ")}`}</span> : null}</Says>
      <div role="group" aria-label="Number of dice" className="st-bench-keys" data-fill style={place(wide ? { x: board.x + 8, y: board.y + 8, w: board.w - 16, h: 26 } : { ...board, h: Math.min(26, board.h) })}>
        {COUNTS.map((count) => <button key={count} type="button" aria-pressed={state.count === count} aria-disabled={rolling || undefined} aria-label={`${count} ${count === 1 ? "die" : "dice"}`} onClick={() => { if (rolling || count === state.count) return; setKept([]); onChange(setCount(state, count)); }} className="st-hand st-button">{count}</button>)}
      </div>
      {wide ? (
        <section aria-labelledby="dice-recent" tabIndex={0} className="st-rolls" style={place({ x: board.x + 12, y: board.y + 42, w: board.w - 24, h: board.h - 50 })}>
          <h2 id="dice-recent"><Cut>Your last rolls</Cut></h2>
          {shown.rolls.length ? <ol>{shown.rolls.map((dice, index) => <li key={shown.rolls.length - index}><span>{dice.join(" + ")}</span><b>{total(dice)}</b></li>)}</ol> : <p>The last {HISTORY_LIMIT} are cut in here.</p>}
        </section>
      ) : null}
      <div className="st-bench-keys" data-fill style={place(plan.keys[0])}><button type="button" data-ready={(!rolling && canThrow) || undefined} aria-disabled={rolling || !canThrow || undefined} onClick={next} className="st-hand st-button">{some ? "Roll the rest" : "Roll"}</button></div>
      <div className="st-bench-keys" data-fill style={place(plan.keys[1])}><button type="button" aria-label="Clear your last rolls" aria-disabled={!clear || undefined} onClick={() => { if (!clear) return; setKept([]); onChange(clearRolls(state)); }} className="st-hand st-button">Clear</button></div>
    </>
  );
}
