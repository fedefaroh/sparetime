/** The charge. The shaded part reaches the goal, and rises higher the further along it you let go. */
export default function PowerBar({ power, lo, hi }) {
  return (
    <div className="space-y-1">
      <div
        role="progressbar"
        aria-label="Kick power"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={power}
        className="relative h-6 overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)]"
      >
        <div aria-hidden="true" className="absolute inset-y-0 border-x border-[var(--st-border-strong)] bg-[var(--st-paper-deep)]" style={{ left: `${lo * 100}%`, right: `${100 - hi * 100}%` }} />
        <div aria-hidden="true" className="absolute inset-y-1.5 left-0 bg-[var(--st-ink)]" style={{ width: `${power}%` }} />
      </div>
      <div aria-hidden="true" className="relative h-4 text-[13px] leading-none text-[var(--st-ink-soft)]">
        <span className="absolute left-0">Short</span>
        <span className="absolute" style={{ left: `${lo * 100}%` }}>Low</span>
        <span className="absolute -translate-x-full" style={{ left: `${hi * 100}%` }}>High</span>
      </div>
    </div>
  );
}
