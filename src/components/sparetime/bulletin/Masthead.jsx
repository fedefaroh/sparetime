/** Bulletin's name between two pairs of rules, as at the top of an old message board. */
export default function Masthead({ children }) {
  return (
    <header className="border-y-[3px] border-double border-[var(--st-ink)] py-3 text-center">
      <p className="font-display text-[1.75rem] uppercase leading-none tracking-[0.12em]">Bulletin</p>
      {children ? <div className="mt-2 text-sm text-[var(--st-ink-soft)]">{children}</div> : null}
    </header>
  );
}
