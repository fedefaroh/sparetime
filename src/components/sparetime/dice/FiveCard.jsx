import { BONUS, BONUS_AT, BOXES, BOX_IDS, UPPER, bonusOf, cardTotal, upperOf } from "@/lib/dice-games";

const HALVES = [UPPER, BOX_IDS.slice(6)];
const short = (asks) => asks.replace("Adds up all five dice", "All five dice").replace("Three alike and two alike: ", "3 and 2: ");

/** The card, cut into a board. After a throw, each box this player hasn't used shows what it would score. */
export default function FiveCard({ plan, place, game, names, choosing, onScore }) {
  const { cards, turn, dice } = game, wide = plan.shape === "wide";
  const numbers = (values) => values.map((value, index) => <span key={index} data-turn={(index === turn && !game.over) || undefined}><span className="sr-only">{names[index]}: </span>{value}</span>);
  return (
    <section aria-label="Score card" tabIndex={0} className="st-five" data-two={names.length > 1 || undefined} style={place(plan.board)}>
      <p className="st-five-total">{names.map((name, index) => <span key={name} data-turn={(index === turn && !game.over) || undefined}>{names.length > 1 ? name : "Total"} <b>{cardTotal(cards[index])}</b></span>)}</p>
      <div className="st-five-halves">
        {HALVES.map((ids, half) => (
          <div key={half}>
            {ids.map((id) => {
              const { name, asks, score } = BOXES[id], open = !Object.hasOwn(cards[turn], id);
              const label = <span className="st-five-name"><span>{name}</span>{half && wide ? <small>{short(asks)}</small> : null}</span>;
              if (!choosing || !open) return <div key={id} className="st-five-row">{label}{numbers(cards.map((card) => card[id] ?? "–"))}</div>;
              const worth = score(dice);
              return (
                <button key={id} type="button" aria-label={`${name}: take ${worth}. ${asks}.`} onClick={() => onScore(id)} className="st-hand st-five-row">
                  {label}
                  {cards.map((card, index) => <span key={index} data-turn={index === turn || undefined} data-worth={index === turn ? (worth ? "some" : "none") : undefined}>{index === turn ? worth : card[id] ?? "–"}</span>)}
                </button>
              );
            })}
            {half === 0 ? <div className="st-five-row"><span className="st-five-name"><span>Bonus</span>{wide ? <small>{BONUS} for {BONUS_AT} above</small> : null}</span>{numbers(cards.map((card) => bonusOf(card) || upperOf(card)))}</div> : null}
          </div>
        ))}
      </div>
    </section>
  );
}
