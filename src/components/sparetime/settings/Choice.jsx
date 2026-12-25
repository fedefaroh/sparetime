/** One setting to tick or pick: the whole row is the control's label. */
export default function Choice({ type = "checkbox", label, detail, picture, ...input }) {
  return (
    <label className="st-hand st-choice">
      <input type={type} className="h-4 w-4 shrink-0 accent-[var(--st-ink)]" {...input} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px]">{label}</span>
        {detail ? <span className="block text-xs leading-snug text-[var(--st-ink-soft)]">{detail}</span> : null}
      </span>
      {picture}
    </label>
  );
}
