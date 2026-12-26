import { PIG_GOAL } from "@/lib/dice-games";

/** Each player's points on the way to 100, with what this turn has made still in the balance. */
export default function PigBoard({ game, names }) {
  return (
    <ul className="space-y-3">
      {names.map((name, index) => {
        const turn = game.turn === index && !game.over;
        const pot = turn ? game.pot : 0;
        const across = (points) => `${Math.min(100, (points / PIG_GOAL) * 100)}%`;
        return (
          <li key={name} aria-current={turn || undefined}>
            <p className="flex items-baseline justify-between gap-3">
              <span className={turn ? "font-semibold" : "text-[var(--st-ink-soft)]"}>{name}{names.length === 1 ? <span className="font-normal text-[var(--st-ink-soft)]"> · {game.turns} {game.turns === 1 ? "turn" : "turns"}</span> : null}</span>
              <span className="tabular-nums"><span className="font-display text-[1.5rem] leading-none">{game.scores[index]}</span>{pot ? <span className="text-[var(--st-ink-soft)]"> + {pot}</span> : null}</span>
            </p>
            <div aria-hidden="true" className="relative mt-1 h-2.5 overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border-strong)]">
              <div className="absolute inset-y-0 left-0 bg-[var(--st-line)]" style={{ width: across(game.scores[index] + pot) }} />
              <div className="absolute inset-y-0 left-0 bg-[var(--st-ink)]" style={{ width: across(game.scores[index]) }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
