import { useEffect, useRef } from "react";
import { formatNumber } from "@/lib/calculator-engine";

const TEETH = 48;
const TORN = `polygon(${Array.from({ length: TEETH + 1 }, (_, index) => `${(index / TEETH) * 100}% ${index % 2 ? 0 : 5}px`).join(", ")}, 100% 100%, 0 100%)`;

/** The roll of paper coming out of the machine: every sum, a word beside it, and its answer to use again. */
export default function Tape({ lines, onUse, onWord, onTear }) {
  const paperRef = useRef(null);
  const last = lines.at(-1)?.id ?? 0;
  const seen = useRef(last);
  useEffect(() => {
    paperRef.current.scrollTop = paperRef.current.scrollHeight;
    seen.current = last;
  }, [last]);
  return (
    <section aria-label="Paper tape" className="st-tape" style={{ clipPath: TORN }}>
      <div ref={paperRef} className="st-tape-roll">
        {lines.length ? (
          <ol>
            {lines.map(({ id, sum, answer, word }) => (
              <li key={id} className={id > seen.current ? "is-new" : ""}>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[14px]">{sum}</span>
                  <input
                    type="text"
                    value={word}
                    maxLength={40}
                    placeholder="Add a word"
                    aria-label={`A word for ${sum}`}
                    onChange={(event) => onWord(id, event.target.value)}
                    className="st-tape-word"
                  />
                </span>
                <button type="button" aria-label={`Use ${formatNumber(answer)}`} onClick={() => onUse(answer)} className="st-hand st-tape-answer">
                  {formatNumber(answer)}
                </button>
              </li>
            ))}
          </ol>
        ) : <p className="py-4 text-center text-[15px] text-[var(--st-ink-soft)]">Your sums print here, and stay until you tear them off.</p>}
      </div>
      {lines.length ? <button type="button" onClick={onTear} className="st-hand st-button st-button-quiet st-tape-tear">Tear off</button> : null}
    </section>
  );
}
