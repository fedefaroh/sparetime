import { useEffect, useRef } from "react";
import { formatPrice } from "@/lib/paid-catalog";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75 disabled:opacity-50";

const Row = ({ label, value, strong }) => (
  <div className={`flex justify-between gap-3 text-sm ${strong ? "font-medium" : ""}`}>
    <dt>{label}</dt>
    <dd className="tabular-nums">{value}</dd>
  </div>
);

function Body({ quote }) {
  if (quote.kind === "topup") {
    return (
      <>
        <p className="text-sm">One-time Stripe Checkout. Adds {formatPrice(100)} of credit for Sparetime programs only, after payment is confirmed.</p>
        <dl className="space-y-1 border-t border-[var(--st-line)] pt-2">
          <Row label="Balance now" value={formatPrice(quote.balanceBefore)} />
          <Row label="Balance after payment" value={formatPrice(quote.balanceAfter)} strong />
        </dl>
      </>
    );
  }
  return (
    <>
      <ul className="list-disc pl-5 text-sm">{quote.titles.map((t) => <li key={t}>{t}</li>)}</ul>
      <dl className="space-y-1 border-t border-[var(--st-line)] pt-2">
        <Row label="Price" value={formatPrice(quote.listCents)} />
        <Row label="Balance now" value={formatPrice(quote.balanceBefore)} />
        {quote.mode === "short" ? (
          <Row label="More credit needed" value={formatPrice(quote.shortfallCents)} strong />
        ) : (
          <>
            <Row label="Credit applied" value={`-${formatPrice(quote.creditCents)}`} />
            {quote.courtesyCents ? <Row label="Courtesy discount (sandbox rule)" value={`-${formatPrice(quote.courtesyCents)}`} /> : null}
            {quote.dueCents ? <Row label="Due now to Stripe" value={formatPrice(quote.dueCents)} strong /> : null}
            <Row label="Balance after" value={formatPrice(quote.balanceAfter)} strong />
          </>
        )}
      </dl>
    </>
  );
}

/** Review step. Nothing is spent or charged until the visitor confirms here. */
export default function PurchaseDialog({ purchase }) {
  const { state, confirm, topUpFirst, close } = purchase;
  const ref = useRef(null);
  useEffect(() => {
    if (state) ref.current?.focus();
  }, [Boolean(state)]);
  if (!state) return null;
  const { quote, busy, error, done } = state;
  const title = state.scope.type === "topup" ? "Add $1" : state.scope.type === "all" ? "Unlock all remaining programs" : "Unlock program";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" role="presentation">
      <div role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1} onKeyDown={(e) => e.key === "Escape" && !busy && close()}
        className="max-h-full w-full max-w-md space-y-3 overflow-auto rounded-[var(--st-radius-lg)] border border-[var(--st-line)] bg-[var(--st-dialog)] p-5">
        <h2 className="text-[17px] font-semibold">{title}</h2>
        {busy && !quote ? <p className="text-sm">Checking prices...</p> : null}
        {done ? <p role="status" className="text-sm">Unlocked. Your programs are updated and your balance is {formatPrice(quote.balanceAfter)}.</p> : null}
        {quote && !done ? <Body quote={quote} /> : null}
        {error ? <p role="alert" className="text-sm">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          {quote && !done && quote.mode === "short" ? (
            <button type="button" disabled={busy} onClick={topUpFirst} className={BTN}>Add $1 and come back</button>
          ) : null}
          {quote && !done && quote.mode !== "short" ? (
            <button type="button" disabled={busy} onClick={confirm} className={BTN}>
              {quote.mode === "credit" ? `Confirm and spend ${formatPrice(quote.creditCents)}` : `Pay ${formatPrice(quote.dueCents)} with Stripe`}
            </button>
          ) : null}
          <button type="button" disabled={busy} onClick={close} className={BTN}>{done ? "Close" : "Cancel"}</button>
        </div>
      </div>
    </div>
  );
}