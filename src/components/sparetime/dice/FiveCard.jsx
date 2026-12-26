import { BONUS, BONUS_AT, BOXES, BOX_IDS, UPPER, bonusOf, cardTotal, upperOf } from "@/lib/dice-games";

const HALVES = [UPPER, BOX_IDS.slice(6)];

/** The card. After a throw, each box this player hasn't used shows what it would score. */
export default function FiveCard({ game, names, choosing, onScore }) {
  const { cards, turn, dice } = game;
  const numbers = (values, strong = false) => values.map((value, index) => (
    <span key={index} className={`st-score-number ${strong || index === turn ? "" : "text-[var(--st-ink-soft)]"} ${strong ? "font-semibold" : ""}`}>
      <span className="sr-only">{names[index]}: </span>{value}
    </span>
  ));
  const heading = (
    <div className="st-score-row !min-h-[2.25rem] text-[13px]">
      <span className="flex-1" />
      {names.map((name, index) => <span key={name} className={`st-score-number !w-auto min-w-[2.25rem] ${index === turn && !game.over ? "font-semibold" : "text-[var(--st-ink-soft)]"}`}>{name.replace("Player ", "P")}</span>)}
    </div>
  );
  return (
    <section aria-label="Score card" className="space-y-2">
      <div className="st-score-card">
        {HALVES.map((ids, half) => (
          <div key={half}>
            {names.length > 1 ? heading : null}
            {ids.map((id) => {
              const { name, asks, score } = BOXES[id];
              const open = !Object.hasOwn(cards[turn], id);
              const label = <span className="min-w-0 flex-1"><span className="block">{name}</span>{half ? <span className="block text-[13px] text-[var(--st-ink-soft)]">{asks.replace("Adds up all five dice", "All five dice").replace("Three alike and two alike: ", "3 and 2: ")}</span> : null}</span>;
              if (!choosing || !open) {
                return <div key={id} className="st-score-row">{label}{numbers(cards.map((card) => card[id] ?? "–"))}</div>;
              }
              const worth = score(dice);
              return (
                <button key={id} type="button" aria-label={`${name}: take ${worth}. ${asks}.`} onClick={() => onScore(id)} className="st-hand st-score-row">
                  {label}
                  {cards.map((card, index) => (
                    <span key={index} className={`st-score-number ${index === turn ? "" : "text-[var(--st-ink-soft)]"}`}>
                      {index === turn ? <span className={`inline-block min-w-[2rem] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] px-1 py-1 text-center ${worth ? "bg-[var(--st-selected)] font-semibold text-[var(--st-selected-text)]" : ""}`}>{worth}</span> : card[id] ?? "–"}
                    </span>
                  ))}
                </button>
              );
            })}
            {half === 0 ? (
              <div className="st-score-row"><span className="min-w-0 flex-1">Bonus<span className="block text-[13px] text-[var(--st-ink-soft)]">{BONUS} for {BONUS_AT} above</span></span>{numbers(cards.map((card) => bonusOf(card) || `${upperOf(card)}`))}</div>
            ) : null}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5 border-t-2 border-[var(--st-ink)] px-1 pt-2"><span className="flex-1 font-semibold">Total</span>{numbers(cards.map(cardTotal), true)}</div>
    </section>
  );
}
