import { PROGRAM_CLASS, PROGRAM_CLASSES } from "@/lib/access-policy";
import { formatPrice, SHOW_FREE_PROGRAM_PRICES } from "@/lib/paid-catalog";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/** One catalog entry with its regular price and current access actions. */
export default function CatalogEntry({ program, owned, preview, highlighted, checking, onOpen, onUnlock }) {
  const canOpen = owned || preview;
  const showFree = SHOW_FREE_PROGRAM_PRICES || (preview && !owned);
  return (
    <li
      id={`entry-${program.id}`}
      className={`flex gap-3 rounded-[var(--st-radius-lg)] border p-3 ${highlighted ? "border-[var(--st-ink)] bg-[var(--st-surface-2)]" : "border-[var(--st-line)]"}`}
    >
      <img src={program.icon} alt="" width={32} height={32} draggable={false} className="h-8 w-8 shrink-0" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <h3 className="text-[16px] font-semibold leading-tight">{program.name}</h3>
          {showFree ? (
            <span className="shrink-0 text-right text-sm">
              <s className="tabular-nums text-[var(--st-ink-soft)]">
                <span className="sr-only">Regular price </span>
                {formatPrice(program.priceCents)}
              </s>{" "}
              {SHOW_FREE_PROGRAM_PRICES ? '"Free"' : "Free in this preview"}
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
          {canOpen ? (
            <button type="button" id={`open-${program.id}`} onClick={() => onOpen(program.id, `open-${program.id}`)} className={BTN}>
              Open
            </button>
          ) : SHOW_FREE_PROGRAM_PRICES ? (
            <span className="text-sm text-[var(--st-ink-soft)]">
              {checking
                ? "Checking preview access..."
                : PROGRAM_CLASSES[program.id] === PROGRAM_CLASS.PREVIEW
                  ? "Full investigation: preview access required"
                  : "Preview access required"}
            </span>
          ) : (
            <button type="button" disabled={checking} onClick={() => onUnlock(program.id)} className={BTN}>
              {checking ? "Checking ownership..." : `Unlock for ${formatPrice(program.priceCents)}`}
            </button>
          )}
          {program.id === "signal-room" ? (
            <button type="button" id="open-free-signal-room" onClick={() => onOpen("signal-room", "open-free-signal-room")} className={BTN}>
              Play free transmission
            </button>
          ) : null}
        </div>
      </div>
    </li>
  );
}