import { useState } from "react";
import { backOf, faceOf } from "@/components/sparetime/cards/Table";
import { BACKS, SUITS, nameOf } from "@/lib/cards-deck";
import { cardSound } from "@/lib/game-sounds";

const PLACES = ["the mast at night", "the town", "the wood", "the hills"];

/** The deck itself, laid out in its case: choose the back you play with, and look through the suits. */
export default function Deck({ plan, place, back, onBack }) {
  const [seen, setSeen] = useState(null); // the card being looked at
  const look = (event, index) => {
    const box = event.currentTarget.getBoundingClientRect(), rank = Math.max(0, Math.min(12, Math.floor(((event.clientX - box.left) / box.width) * 13.6)));
    setSeen(index * 13 + rank);
  };
  return (
    <div className="st-cards-deck" style={place(plan.page)}>
      <div role="group" aria-label="Back of the cards">
        <p>The back you play with</p>
        <div>
          {Object.entries(BACKS).map(([id, name]) => (
            <button key={id} type="button" aria-pressed={back === id} onClick={() => { cardSound(); onBack(id); }} className="st-hand">
              <span aria-hidden="true" className="st-card" style={backOf(id)} />
              <b>{name}</b>
            </button>
          ))}
        </div>
      </div>
      <ul>
        {SUITS.map((suit, index) => (
          <li key={suit}>
            <p><b>{suit}</b>{`: ${PLACES[index]}`}</p>
            <div role="img" aria-label={`The ${suit}, from the ${nameOf(index * 13)} to the ${nameOf(index * 13 + 12)}`} className="st-cards-row" onPointerMove={(event) => look(event, index)} onPointerDown={(event) => look(event, index)} onPointerLeave={() => setSeen(null)}>
              {Array.from({ length: 13 }, (_, rank) => <span key={rank} data-seen={seen === index * 13 + rank ? "" : undefined} className="st-card" style={faceOf(index * 13 + rank)} />)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
