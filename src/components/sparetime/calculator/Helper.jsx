/** The answer of a helper, said plainly, and a way to print it on the tape. */
export function Answer({ value, line, more, onPrint, printed }) {
  return (
    <div className="space-y-3 border-t border-[var(--st-line)] pt-4">
      <div role="status" className="min-h-[5rem]">
        {value ? (
          <>
            <p className="font-display text-[2rem] leading-tight tabular-nums">{value}</p>
            <p className="text-[16px]">{line}</p>
            {more ? <p className="text-[15px] text-[var(--st-ink-soft)]">{more}</p> : null}
          </>
        ) : <p className="text-[15px] text-[var(--st-ink-soft)]">{line}</p>}
      </div>
      <button type="button" aria-disabled={value && !printed ? undefined : true} onClick={() => (value && !printed ? onPrint() : null)} className="st-hand st-button">{printed ? "On the tape" : "Print on the tape"}</button>
    </div>
  );
}

export function Field({ label, id, children }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-[15px] font-semibold">{label}</label>
      {children}
    </div>
  );
}
export const BOX = "h-12 w-full min-w-0 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-[17px]";
