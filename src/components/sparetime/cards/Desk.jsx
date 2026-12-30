import { useCallback } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import { paintHouse } from "@/lib/card-house";

/** A key that covers two places, if it says so, else one. */
const across = (keys, at, span) => (span ? { ...keys[at], w: keys[at + 1].x + keys[at + 1].w - keys[at].x } : keys[at]);

/**
 * What every game of cards is played at: the felt, how it stands, the four keys, and the house of cards.
 * `keys` is up to four of { label, onPress, off, ready, span }, or null where there's none.
 */
export default function Desk({ plan, place, status, score, keys, won, children }) {
  const { house, scale, tally } = plan;
  const paint = useCallback((target) => { paintHouse(target, house.w, house.h, won); return false; }, [house, won]);
  return (
    <>
      <div className="st-cards-felt" style={place(plan.felt)}>{children}</div>
      <div className="st-cards-says" style={place(plan.says)}>
        <p role="status">{status}</p>
        {score && !tally ? <p>{score}</p> : null}
      </div>
      {tally ? <p className="st-cards-tally" style={place(tally)}>{score || (house ? "A card for every win" : null)}</p> : null}
      {house ? <div role="img" aria-label={`A house of cards, one card for every game you win: ${Math.min(won, 15)} of 15`} style={place(house)}><Picture box={house} scale={scale} paint={paint} still /></div> : null}
      {keys.map((key, at) => (key ? (
        <div key={at} className="st-bench-keys" data-fill style={place(across(plan.keys, at, key.span))}>
          <button type="button" data-main={at === 0 || undefined} data-ready={key.ready ? "" : undefined} aria-label={key.name} aria-disabled={key.off || undefined} onClick={() => (key.off ? null : key.onPress())} className="st-hand st-button">{key.label}</button>
        </div>
      ) : null))}
    </>
  );
}
