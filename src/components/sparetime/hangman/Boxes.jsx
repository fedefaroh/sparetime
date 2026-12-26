import { BOXES, LEVELS, choose } from "@/lib/hangman-logic";
import { playHangman } from "@/lib/hangman-store";

/** Which words come out: a level and a box. Each box also shows the words found in it so far. */
export default function Boxes({ game, headingRef, onPlay }) {
  const { box, level, found, wins, losses } = game;
  const pick = (change) => playHangman((current) => choose(current, change));
  const any = { id: "any", name: "Any box", words: BOXES.flatMap(({ words }) => words) };
  return (
    <div className="space-y-6">
      <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.75rem] leading-tight outline-none">The word boxes</h3>
      <section aria-labelledby="hangman-level" className="space-y-2">
        <h4 id="hangman-level" className="font-semibold">How hard</h4>
        <div className="flex flex-wrap gap-2">
          {Object.entries(LEVELS).map(([id, name]) => <button key={id} type="button" aria-pressed={level === id} onClick={() => pick({ level: id })} className={`st-hand st-button ${level === id ? "st-on" : ""}`}>{name}</button>)}
        </div>
        <p className="text-sm text-[var(--st-ink-soft)]">Hard words aren’t the long ones. They’re the ones with letters nobody tries.</p>
      </section>
      <section aria-labelledby="hangman-box" className="space-y-2">
        <h4 id="hangman-box" className="font-semibold">Which box</h4>
        <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
          {[any, ...BOXES].map(({ id, name, words }) => {
            const mine = words.filter(({ word }) => found.includes(word)).map(({ word }) => word);
            return (
              <li key={id} className="py-2">
                <button type="button" aria-pressed={box === id} onClick={() => pick({ box: id })} className={`st-hand st-box-row ${box === id ? "st-on" : ""}`}>
                  <span className="font-semibold">{name}</span>
                  <span className="text-sm">{mine.length === words.length ? "All found" : `${mine.length} of ${words.length} found`}</span>
                </button>
                {id !== "any" && mine.length ? <p className="px-3 pt-1 text-sm text-[var(--st-ink-soft)]">{mine.sort().join(", ")}</p> : null}
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-[var(--st-ink-soft)]">Changing the level or the box puts back the word you were on. {wins + losses ? `So far ${wins} found, and ${losses} got away.` : ""}</p>
      </section>
      <button type="button" onClick={onPlay} className="st-hand st-button st-button-primary">Play</button>
    </div>
  );
}
