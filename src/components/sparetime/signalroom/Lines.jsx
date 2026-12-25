/** Lines of a transcript, read out as they arrive. */
export default function Lines({ lines, empty }) {
  return (
    <div aria-live="polite" className="space-y-1.5 text-[15px] leading-relaxed">
      {lines.length === 0 ? <p className="text-sm text-[var(--st-ink-soft)]">{empty}</p> : null}
      {lines.map((line) => (
        <p key={line.id}>
          {line.who ? <strong>{line.who}: </strong> : null}
          {line.text}
        </p>
      ))}
    </div>
  );
}
