import { TILES, waysToShut } from "@/lib/dice-games";
import { total } from "@/lib/dice-logic";

/** The nine tiles, standing or shut. A tile that can't be part of this throw can't be picked. */
export default function Tiles({ game, names, chosen, choosing, onPick }) {
  const ways = choosing ? waysToShut(game.open, total(game.dice)).filter((tiles) => chosen.every((tile) => tiles.includes(tile))) : [];
  const open = total(game.open);
  return (
    <div className="space-y-2">
      <div role="group" aria-label="Tiles" className="st-box-tiles">
        {TILES.map((tile) => {
          const shut = !game.open.includes(tile);
          if (shut) return <span key={tile} className="st-box-tile is-shut">{tile}<span className="sr-only"> is shut</span></span>;
          const picked = chosen.includes(tile);
          const fits = picked || ways.some((tiles) => tiles.includes(tile));
          return (
            <button key={tile} type="button" aria-pressed={picked} aria-disabled={fits ? undefined : true} onClick={() => (fits ? onPick(tile) : null)} className={`st-hand st-box-tile ${picked ? "st-on" : ""} ${choosing && !fits ? "!text-[var(--st-ink-soft)]" : ""}`}>
              {tile}
            </button>
          );
        })}
      </div>
      <p className="flex flex-wrap justify-between gap-x-4 text-[15px] text-[var(--st-ink-soft)]">
        <span>Still open: {open}</span>
        {names.length > 1 ? <span>{names.map((name, index) => `${name} ${game.scores[index] ?? "–"}`).join(" · ")}</span> : null}
      </p>
    </div>
  );
}
