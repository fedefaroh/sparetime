import { TILES, waysToShut } from "@/lib/dice-games";
import { total } from "@/lib/dice-logic";

/** The nine tiles along the back of the well, standing or folded down. One that can't be part of this throw can't be picked, and one that's picked leans. */
export default function Tiles({ plan, place, game, chosen, choosing, onPick }) {
  const ways = choosing ? waysToShut(game.open, total(game.dice)).filter((tiles) => chosen.every((tile) => tiles.includes(tile))) : [];
  return (
    <div role="group" aria-label="Tiles" className="st-numbers">
      {TILES.map((tile, i) => {
        const at = place(plan.tiles[i]);
        if (!game.open.includes(tile)) return <span key={tile} className="st-number" data-shut style={at}><i aria-hidden="true">{tile}</i><span className="sr-only">{`${tile} is shut`}</span></span>;
        const picked = chosen.includes(tile), fits = picked || ways.some((tiles) => tiles.includes(tile));
        return <button key={tile} type="button" aria-pressed={picked} aria-disabled={fits ? undefined : true} data-fits={(choosing && fits) || undefined} data-not={(choosing && !fits) || undefined} aria-label={String(tile)} onClick={() => (fits ? onPick(tile) : null)} className="st-hand st-number" style={at}><i aria-hidden="true">{tile}</i></button>;
      })}
    </div>
  );
}
