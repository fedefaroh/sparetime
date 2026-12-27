import { backOf, faceOf } from "@/components/sparetime/cards/Table";
import { BACKS, SUITS, nameOf } from "@/lib/cards-deck";

const PLACES = ["the mast at night", "the town", "the wood", "the hills"];

/** The deck itself: choose its back, and look through it. */
export default function Deck({ back, onBack }) {
  return (
    <div className="mx-auto w-full max-w-[44rem] space-y-6">
      <div role="group" aria-label="Back of the cards" className="space-y-3">
        <p className="text-[15px] font-semibold">The back you play with</p>
        <div className="grid max-w-[28rem] grid-cols-4 gap-3">
          {Object.entries(BACKS).map(([id, name]) => (
            <button key={id} type="button" aria-pressed={back === id} onClick={() => onBack(id)} className="st-hand space-y-1 rounded-[var(--st-radius)] text-center text-sm">
              <span aria-hidden="true" className={`st-card w-full ${back === id ? "outline outline-[3px] outline-offset-2 outline-[var(--st-ink)]" : ""}`} style={backOf(id)} />
              <span className={`block pt-1 ${back === id ? "font-semibold" : ""}`}>{name}</span>
            </button>
          ))}
        </div>
      </div>
      {SUITS.map((suit, index) => (
        <div key={suit} className="space-y-2">
          <p className="text-[15px]"><span className="font-semibold capitalize">{suit}</span>{`: ${PLACES[index]}`}</p>
          <div role="img" aria-label={`The ${suit}, from the ${nameOf(index * 13)} to the ${nameOf(index * 13 + 12)}`} className="flex pr-[9%]">
            {Array.from({ length: 13 }, (_, rank) => <span key={rank} className="w-[calc(100%/13)] flex-none"><span className="st-card w-[220%]" style={faceOf(index * 13 + rank)} /></span>)}
          </div>
        </div>
      ))}
    </div>
  );
}
