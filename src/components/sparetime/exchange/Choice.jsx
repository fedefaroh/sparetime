/** A row of keys, one of them down. */
export default function Choice({ label, options, value, onChange }) {
  return <div role="group" aria-label={label} className="st-bench-keys" data-fill="true">{options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className="st-hand st-button">{name}</button>)}</div>;
}
