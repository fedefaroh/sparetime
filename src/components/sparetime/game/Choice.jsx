import { evenRows } from "@/lib/even-rows";

/** A labelled row of buttons where one is chosen. `options` is a list of [id, label]. */
export default function Choice({ label, options, value, onChange }) {
  const spans = evenRows(options.map(([, name]) => name)); // for the rooms that lay them out evenly
  return (
    <div role="group" aria-label={label} className="st-choice space-y-2">
      <p className="text-[15px] font-semibold">{label}</p>
      <div className="st-choice-keys flex flex-wrap gap-2">
        {options.map(([id, name], i) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} style={{ "--span": spans[i] }} className={`st-hand st-button ${value === id ? "st-on" : ""}`}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
