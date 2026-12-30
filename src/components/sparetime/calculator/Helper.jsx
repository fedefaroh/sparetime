import { useCallback, useContext } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import { drawPage } from "@/lib/calendar-room";

/** A helper's sheet, laid over the keys so the paper it prints on can still be seen. */
export function Sheet({ plan, place, title, onClose, children }) {
  const part = useContext(Hour);
  const draw = useCallback((w, h) => drawPage(w, h, part), [part]);
  return (
    <section aria-label={title} className="st-vera-paper" style={place(plan.sheet)}>
      <Drawn draw={draw} />
      <header>
        <h2>{title}</h2>
        <button type="button" onClick={onClose} className="st-hand st-wall-word">Back<span className="sr-only"> to the keys</span></button>
      </header>
      {children}
    </section>
  );
}

/** What's written on a sheet, and the answer under it, which stays in sight. */
export const Writing = ({ children }) => <div className="st-vera-writing st-till-writing">{children}</div>;

/** The answer of a helper, said plainly, and a way to print it on the tape. */
export function Answer({ value, line, more, onPrint, printed }) {
  const ready = value && !printed;
  return (
    <div className="st-till-answer">
      <div role="status">
        {value ? <p><b>{value}</b> {line}</p> : <p>{line}</p>}
        {value && more ? <small>{more}</small> : null}
      </div>
      <button type="button" aria-disabled={ready ? undefined : true} onClick={() => (ready ? onPrint() : null)} className="st-hand st-button">{printed ? "On the paper" : "Print it"}</button>
    </div>
  );
}

export function Field({ label, id, children }) {
  return (
    <div>
      <label htmlFor={id}><span>{label}</span></label>
      {children}
    </div>
  );
}
export const LINE = "st-vera-line";

/** One of a few, ruled off in ink. `options` is a list of [id, label]. */
export function Pick({ label, options, value, columns, onChange }) {
  return (
    <div role="group" aria-label={label}>
      <p className="font-bold">{label}</p>
      <div className="st-vera-days" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className="st-hand">{name}</button>)}
      </div>
    </div>
  );
}
