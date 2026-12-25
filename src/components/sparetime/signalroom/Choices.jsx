/** One answer out of a few. */
export default function Choices({ title, options, chosen, onChoose, disabled = false }) {
  return (
    <div role="group" aria-label={title} className="space-y-2">
      <p aria-hidden="true" className="text-[15px] font-semibold">{title}</p>
      <div className="grid gap-2 window-wide:grid-cols-2">
        {options.map(({ id, label }) => (
          <button key={id} type="button" disabled={disabled} aria-pressed={chosen === id} onClick={() => onChoose(id)} className={`st-hand st-button w-full justify-start whitespace-normal py-2 text-left ${chosen === id ? "st-on" : ""}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
