/** What every game of cards has round it: how it stands, the table, the buttons, and how it's played. */
export default function Frame({ status, score, ratio, table, children, rules }) {
  return (
    <div className="mx-auto space-y-3" style={{ width: `min(100%, 44rem, max(19rem, calc((100dvh - 20rem) * ${ratio})))` }}>
      <div className="flex min-h-[2.75rem] flex-wrap items-center justify-between gap-x-4">
        <p role="status" className="min-w-0 flex-1 basis-[14rem] text-[15px] font-semibold leading-snug">{status}</p>
        <p className="text-sm text-[var(--st-ink-soft)]">{score}</p>
      </div>
      <div className="relative overflow-hidden rounded-[var(--st-radius-lg)]">{table}</div>
      {children}
      <details className="text-[15px]">
        <summary className="st-hand flex min-h-[var(--st-touch)] w-fit cursor-pointer items-center font-semibold underline underline-offset-4">How it’s played</summary>
        <div className="space-y-2 pb-2">{rules.map((text) => <p key={text}>{text}</p>)}</div>
      </details>
    </div>
  );
}
