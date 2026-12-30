const BOX = "st-field-box w-full border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-[16px]";

/** A labelled line or box to write in, with a note under it. */
export default function Field({ id, label, note, problem, lines, ...input }) {
  const described = note || problem ? `${id}-note` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[15px] font-semibold">{label}</label>
      {lines
        ? <textarea id={id} rows={lines} aria-describedby={described} className={`${BOX} block py-2 leading-relaxed`} {...input} />
        : <input id={id} type="text" aria-describedby={described} aria-invalid={problem ? true : undefined} className={`${BOX} min-h-[2.75rem] max-w-[22rem]`} {...input} />}
      {described ? <p id={described} role={problem ? "alert" : undefined} className={`text-sm leading-snug ${problem ? "font-semibold" : "text-[var(--st-ink-soft)]"}`}>{problem || note}</p> : null}
    </div>
  );
}
