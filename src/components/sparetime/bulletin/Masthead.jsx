/** Bulletin's name between two pairs of rules, as at the top of an old message board, with a word to whoever came in. */
export default function Masthead({ greeting, children }) {
  return (
    <header className="border-y-[3px] border-double border-[var(--st-ink)] py-4 text-center">
      <p className="font-display text-[2rem] uppercase leading-none tracking-[0.12em]">Bulletin</p>
      {greeting ? <p className="mt-3 text-[17px] leading-snug">{greeting}</p> : null}
      {children ? <p className="mt-1 text-sm leading-snug text-[var(--st-ink-soft)]">{children}</p> : null}
    </header>
  );
}
