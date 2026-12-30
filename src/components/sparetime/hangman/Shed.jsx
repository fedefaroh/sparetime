import { useMemo } from "react";
import Cut from "@/components/sparetime/home/Cut";
import { CRATES } from "@/lib/field-room";
import { BOXES, LEVELS, choose } from "@/lib/hangman-logic";
import { playHangman } from "@/lib/hangman-store";
import { keySound } from "@/lib/system-sounds";

const EVERY = BOXES.flatMap(({ words }) => words);

/** Which words come out: a crate and a level. The one that's chosen has the words found in it chalked up beside it. */
export default function Shed({ plan, place, game, onField }) {
  const { box, level, found, wins, losses } = game;
  const crates = useMemo(() => CRATES.map((id) => { const { name, words } = BOXES.find((one) => one.id === id) ?? { name: "Any box", words: EVERY }; return { id, name, many: words.length, mine: words.filter(({ word }) => found.includes(word)).map(({ word }) => word).sort() }; }), [found]);
  const pick = (change) => { keySound(); playHangman((current) => choose(current, change)); };
  const { name, mine, many } = crates.find(({ id }) => id === box), [first, , third] = plan.levels;
  return (
    <>
      <div role="group" aria-label="How hard" className="st-bench-keys" data-fill style={place({ ...first, w: third.x + third.w - first.x })}>
        {Object.entries(LEVELS).map(([id, label]) => <button key={id} type="button" aria-pressed={level === id} onClick={() => pick({ level: id })} className="st-hand st-button">{label}</button>)}
      </div>
      <div role="group" aria-label="Which box">
        {crates.map((crate, i) => (
          <button key={crate.id} type="button" aria-pressed={box === crate.id} onClick={() => pick({ box: crate.id })} className="st-hand st-crate" style={place(plan.crates[i])}>
            <b><Cut>{crate.name}</Cut></b><small><Cut>{crate.mine.length === crate.many ? "All found" : `${crate.mine.length} of ${crate.many}`}</Cut></small>
          </button>
        ))}
      </div>
      <section aria-labelledby="hangman-found" tabIndex={0} className="st-shed-words" style={place(plan.words)}>
        <h2 id="hangman-found">{name}</h2>
        <p className="sr-only">{`${mine.length} of ${many} found.`}</p>
        <ul>
          {mine.map((word) => <li key={word}>{word}</li>)}
          {box === "any" ? null : Array.from({ length: many - mine.length }, (_, i) => <li key={i} aria-hidden="true" />)}
        </ul>
        {box === "any" && !mine.length ? <p>The words you find are chalked up here.</p> : null}
        <p><small>Hard words aren’t the long ones. They’re the ones with letters nobody tries.{wins + losses ? ` So far ${wins} found, and ${losses} got away.` : ""}</small></p>
      </section>
      <div className="st-bench-keys" data-fill style={place(plan.out)}><button type="button" data-ready="" onClick={onField} className="st-hand st-button">Out to the field</button></div>
    </>
  );
}
