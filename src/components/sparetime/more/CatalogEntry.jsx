import { formatPrice } from "@/lib/paid-catalog";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px";

/** One paid program: icon, price, details and its open actions. No purchase button yet. */
export default function CatalogEntry({ program, owned, preview, highlighted, checking, onOpen, onUnlock }) {
  const free = preview && !owned;
  return (
    <li
      id={`entry-${program.id}`}
      className={`flex gap-3 border p-3 ${highlighted ? "border-2 border-[var(--st-ink)]" : "border-[var(--st-line)]"}`}
    >
      <img src={program.icon} alt="" width={32} height={32} draggable={false} className="h-8 w-8 shrink-0" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-[1rem] leading-tight">{program.name}</h3>
          {free ? (
            <span className="shrink-0 text-right text-sm">
              <s className="tabular-nums text-[var(--st-ink-soft)]">
                <span className="sr-only">Regular price </span>
                {formatPrice(program.priceCents)}
              </s>{" "}
              Free in this preview
            </span>
          ) : (
            <span className="shrink-0 text-sm tabular-nums">{formatPrice(program.priceCents)}</span>
          )}
        </div>
        <p className="text-sm">
          {program.blurb}
          {program.note ? ` ${program.note}` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {owned || free ? (
            <button type="button" onClick={() => onOpen(program.id)} className={BTN}>
              Open
            </button>
          ) : (
            <button type="button" disabled={checking} onClick={() => onUnlock(program.id)} className={BTN}>
              {checking ? "Checking ownership..." : `Unlock for ${formatPrice(program.priceCents)}`}
            </button>
          )}
          {program.id === "signal-room" ? (
            <button type="button" onClick={() => onOpen("signal-room")} className={BTN}>
              Play free transmission
            </button>
          ) : null}
        </div>
      </div>
    </li>
  );
}