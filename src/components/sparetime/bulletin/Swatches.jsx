/** A row of small samples to choose one from. `sample(id)` draws each. */
export default function Swatches({ label, note, name, options, chosen, onChoose, sample }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[15px] font-semibold">{label}</legend>
      {note ? <p className="mb-2 text-sm text-[var(--st-ink-soft)]">{note}</p> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.id} className={`st-hand relative block w-[5.25rem] rounded-[var(--st-radius)] border p-1 text-center text-sm focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--st-ink)] ${chosen === option.id ? "border-[var(--st-ink)] bg-[var(--st-selected)] text-[var(--st-selected-text)]" : "border-[var(--st-line)]"}`}>
            <input type="radio" name={name} value={option.id} checked={chosen === option.id} onChange={() => onChoose(option.id)} className="sr-only" />
            {sample(option.id)}
            <span className="mt-1 block">{option.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
