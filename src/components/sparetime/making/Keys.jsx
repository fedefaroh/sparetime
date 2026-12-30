/** The row of keys under what's being made. A key with nothing to do stays where it is, quieter. */
export default function Keys({ label, style, keys }) {
  return (
    <div role="group" aria-label={label} className="st-bench-keys st-making-keys" data-fill="true" style={style}>
      {keys.map(({ name, says = name, off, does }) => <button key={name} type="button" aria-label={says} aria-disabled={off || undefined} onClick={() => (off ? null : does())} className="st-hand st-button">{name}</button>)}
    </div>
  );
}
