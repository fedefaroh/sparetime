import { useState } from "react";
import Sprig from "@/components/sparetime/windowsill/Sprig";
import { canWater, giftFor } from "@/lib/windowsill";
import { PLANTS, plantOf, stageOf } from "@/lib/windowsill-plants";

const about = (days) => (days < 0.6 ? "less than a day" : days < 1.5 ? "about a day" : `about ${Math.round(days)} days`);

/** How a plant is doing, in words. */
function standing({ full, dry, water, toGo }) {
  if (full) return dry ? "Full grown, and it’ll stay that way. It doesn’t mind being dry." : "Full grown, and it’ll stay that way.";
  if (dry) return `Dry, so it’s waiting where it is, for as long as you like. With water, ${about(toGo)} to go.`;
  return `Growing, with ${about(toGo)} to go. The water will last ${about(water)}.`;
}

/** What can be done with the pot that's chosen. */
export default function PotTools({ sill, index, view, now, onSow, onWater, onTurn, onPick, onGive, onEmpty }) {
  const [asking, setAsking] = useState(null); // "give" or "empty"
  const pot = sill.pots[index];
  if (!pot) {
    return (
      <section aria-label="The seed tin" className="space-y-3">
        <h3 className="font-display text-[1.25rem] leading-tight">An empty pot</h3>
        <p className="text-[15px]">Choose something from the seed tin. It’s watered in for you.</p>
        <ul className="grid grid-cols-1 gap-3 window-wide:grid-cols-2">
          {PLANTS.map(({ id, name, line, days }) => (
            <li key={id}>
              <button type="button" onClick={() => onSow(id)} className="st-hand st-seed">
                <Sprig kind={id} />
                <span className="min-w-0">
                  <span className="block font-semibold">{name}</span>
                  <span className="block text-[15px]">{line}</span>
                  <span className="block text-sm text-[var(--st-ink-soft)]">{`${days} days, with water`}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const plant = plantOf(pot.kind);
  const thirsty = canWater(pot, now);
  const gift = giftFor(sill, pot.kind);
  return (
    <section aria-label={plant.name} className="space-y-3">
      <div>
        <h3 className="font-display text-[1.25rem] leading-tight">{plant.name}</h3>
        <p className="text-[16px]">{stageOf(plant, view.along)}</p>
        <p className="text-[15px] text-[var(--st-ink-soft)]">{standing(view)}</p>
      </div>
      {asking ? (
        <div className="space-y-2">
          <p role="status" className="text-[15px]">{asking === "give" ? `${gift.who}, at ${gift.house}, would have it. It goes to live there, and the pot’s free again.` : `Dig up the ${plant.name.toLowerCase()}? It can’t be put back.`}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={asking === "give" ? onGive : onEmpty} className="st-hand st-button">{asking === "give" ? "Give it" : "Dig it up"}</button>
            <button type="button" autoFocus onClick={() => setAsking(null)} className="st-hand st-button st-button-primary">Keep it</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {view.full ? <button type="button" onClick={onPick} className="st-hand st-button st-button-primary">{plant.pick}</button> : <button type="button" aria-disabled={!thirsty || undefined} onClick={() => thirsty && onWater()} className="st-hand st-button st-button-primary">{thirsty ? "Water it" : "Damp enough"}</button>}
          <button type="button" onClick={onTurn} className="st-hand st-button">Turn it round</button>
          {view.full ? <button type="button" onClick={() => setAsking("give")} className="st-hand st-button">Give it away</button> : null}
          <button type="button" onClick={() => setAsking("empty")} className="st-hand st-button st-button-quiet">Dig it up</button>
        </div>
      )}
    </section>
  );
}
