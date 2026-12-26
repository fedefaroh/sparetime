import { useCallback } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useArt } from "@/hooks/useArt";
import { WAITING, WORTH } from "@/lib/dice-point";
import { SEA, drawSea } from "@/lib/dice-sea";

const some = (number, one, many) => `${number} ${number === 1 ? one : many}`;
const LANES = [...WAITING.slice(0, 3), 7, ...WAITING.slice(3)];

/** The sea, and the numbers boats wait on. `landedAt` is when the last throw came to rest. */
export function PointSea({ game, landedAt }) {
  const { reduceMotion } = useSparetime();
  const { out, dice, last } = game;
  const draw = useCallback(
    (ctx, palette, t) => drawSea(ctx, palette, { out, dice, last, since: landedAt && !reduceMotion ? Date.now() - landedAt : null }, t),
    [out, dice, last, landedAt, reduceMotion],
  );
  const ref = useArt(draw, true);
  return (
    <div>
      <canvas ref={ref} width={SEA.width} height={SEA.height} aria-hidden="true" className="st-sea" />
      <ul aria-label="Numbers" className="st-lanes">
        {LANES.map((number) => {
          const here = out.includes(number);
          return (
            <li key={number} className={here ? "is-out" : ""}>
              <span className="block font-display text-[1.25rem] leading-tight">{number}</span>
              <span className="block text-[13px]">{number === 7 ? "fog" : `+${WORTH[number]}`}</span>
              {here ? <span className="sr-only">, a boat is waiting</span> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** What each player has brought home, and has left. */
export function PointScores({ game, names }) {
  return (
    <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
      {names.map((name, index) => {
        const turn = game.turn === index && !game.over;
        return (
          <li key={name} aria-current={turn || undefined} className="flex items-baseline gap-3 py-2">
            <span className="min-w-0 flex-1">
              <span className={`block ${turn ? "font-semibold" : ""}`}>{name}</span>
              <span className="block text-sm text-[var(--st-ink-soft)]">{some(game.fleets[index], "boat", "boats")} in harbor · {some(game.flares[index], "flare", "flares")}</span>
            </span>
            <span className="font-display text-[1.5rem] leading-none tabular-nums">{game.scores[index]}<span className="sr-only"> points</span></span>
          </li>
        );
      })}
    </ul>
  );
}
