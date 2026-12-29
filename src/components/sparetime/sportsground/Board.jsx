import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { useYard } from "@/components/sparetime/sportsground/useYard";

/**
 * The scoreboard. It stands on its own two posts beside every picture here, and says what there is to press: `actions`, the main one
 * first, which takes the focus unless the board's `quiet`. Only what's written on it (`children`) scrolls, so what there is to press is always there. `long` is for more than fits.
 */
export default function Board({ title, actions, long = false, quiet = false, className = "", children }) {
  const { mainRef, keyProps } = useFreshKeys(title);
  const { unkept } = useYard();
  return (
    <section aria-label={title} {...keyProps} className={`st-sport-board ${className}`}>
      <div className="st-sport-stand">
        <i aria-hidden="true" /><i aria-hidden="true" />
        <div className="st-sport-face">
          <h2>{title}</h2>
          <div className="st-sport-written" tabIndex={long ? 0 : undefined} role={long ? "group" : undefined} aria-label={long ? title : undefined}>
            {children}
            {unkept ? <p role="status">This browser isn’t letting Sparetime save, so this may not be here next time.</p> : null}
          </div>
          <div className="st-sport-does">
            {actions.map(({ label, onClick }, i) => <button key={label} ref={i === 0 && !quiet ? mainRef : undefined} type="button" onClick={onClick} className={`st-hand ${i === 0 && !quiet ? "st-sport-main" : ""}`}>{label}</button>)}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Both sides, with a number hung up for each once there is one. */
export function Sides({ foe, score }) {
  return (
    <div className="st-sport-sides">
      {["Harbour", foe.replace(/^The /, "")].map((side, i) => [<span key={side}>{side}</span>, <b key={`${side} score`} className="st-sport-plate">{score?.[i]}</b>])}
    </div>
  );
}
