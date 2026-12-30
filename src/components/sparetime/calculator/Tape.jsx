import { useCallback, useContext, useLayoutEffect, useRef } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import { formatNumber } from "@/lib/calculator-engine";
import { drawRoll } from "@/lib/calculator-pieces";

/**
 * The roll of paper coming out of the machine: every sum, a word beside it, and its answer to use again. It's short when
 * there's little on it, climbs as it prints, and once it's as high as it goes the older sums are found by scrolling.
 */
export default function Tape({ plan, place, lines, covered, onUse, onWord }) {
  const part = useContext(Hour);
  const draw = useCallback((w, h) => drawRoll(w, h, part), [part]);
  const paperRef = useRef(null);
  const last = lines.at(-1)?.id ?? 0;
  const seen = useRef(last);
  useLayoutEffect(() => {
    paperRef.current.scrollTop = paperRef.current.scrollHeight;
    seen.current = last;
  }, [last, plan, covered]);
  const { x, y, w, h: all } = plan.paper, { sheet } = plan;
  // A helper's sheet can lie over the foot of the paper. Then it's drawn up, so what's just been printed is still seen.
  const h = covered && sheet.x < x + w ? Math.min(all, sheet.y - y) : all;
  return (
    <section aria-label="Paper tape" className="st-till-paper" style={place({ x, y, w: w + 3, h })}>
      <div key={last} className={last > seen.current ? "st-till-roll is-new" : "st-till-roll"}>
        <Drawn draw={draw} />
        <div ref={paperRef} tabIndex={lines.length > 3 ? 0 : undefined} role="group" aria-label="Sums">
          {lines.length ? (
            <ol>
              {lines.map(({ id, sum, answer, word }) => (
                <li key={id}>
                  <span>
                    <span>{sum}</span>
                    <input type="text" value={word} maxLength={40} placeholder="Add a word" aria-label={`A word for ${sum}`} onChange={(event) => onWord(id, event.target.value)} />
                  </span>
                  <button type="button" aria-label={`Use ${formatNumber(answer)}`} aria-disabled={onUse ? undefined : true} onClick={() => onUse?.(answer)} className="st-hand">{formatNumber(answer)}</button>
                </li>
              ))}
            </ol>
          ) : <p>Your sums print here, and stay until you tear them off.</p>}
        </div>
      </div>
    </section>
  );
}
