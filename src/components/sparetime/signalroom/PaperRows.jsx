/** A typed or pencilled sheet: a time or a label, and what it says. */
export default function PaperRows({ rows }) {
  return (
    <dl className="space-y-2 text-[15px] leading-relaxed">
      {rows.map(([label, text]) => (
        <div key={label} className="flex gap-3">
          <dt className="w-20 shrink-0 tabular-nums text-[var(--st-ink-soft)]">{label}</dt>
          <dd className="min-w-0">{text}</dd>
        </div>
      ))}
    </dl>
  );
}
