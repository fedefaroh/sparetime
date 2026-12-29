import Thing from "@/components/sparetime/plot/Thing";
import { nameOf } from "@/lib/plot-words";

/** The nine things you've got to hand. */
export default function Row({ row, slot, onPick }) {
  return (
    <div className="st-plot-row" role="group" aria-label="To hand">
      {row.map(([id, many], i) => (
        <button
          key={i}
          type="button"
          tabIndex={-1}
          aria-pressed={i === slot}
          aria-label={id ? `${nameOf(id)}, ${many}` : "Empty"}
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onPick(i);
          }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <i>{i + 1}</i>
          {id ? <Thing id={id} /> : null}
          {id ? <b>{many}</b> : null}
        </button>
      ))}
    </div>
  );
}
