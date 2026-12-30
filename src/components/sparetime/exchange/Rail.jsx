/** Names cut along a strip of the hall. The one that's open is let into the wood. */
export default function Rail({ label, items, at, style, onChange }) {
  return <nav aria-label={label} className="st-hall-rail" style={style}>{items.map(([id, name]) => <button key={id} type="button" aria-current={at === id ? "page" : undefined} onClick={() => onChange(id)} className="st-hand">{name}</button>)}</nav>;
}
