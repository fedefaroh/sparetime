import Thing from "@/components/sparetime/plot/Thing";
import Wood from "@/components/sparetime/plot/Wood";
import { nameOf } from "@/lib/plot-words";

/** The nine things you've got to hand, in a tray. `row` is [what, how many, how much is left of it from 0 to 1]. */
export default function Row({ row, slot, onPick }) {
  return (
    <Wood className="st-plot-row" role="group" aria-label="To hand">
      {row.map(([id, many, left], i) => (
        <button
          key={i}
          type="button"
          tabIndex={-1}
          data-on={i === slot ? "true" : undefined}
          aria-pressed={i === slot}
          aria-label={id ? `${nameOf(id)}${many ? `, ${many}` : ""}` : "Empty"}
          className="st-well"
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onPick(i);
          }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <i>{i + 1}</i>
          {id ? <Thing id={id} /> : null}
          {many > 1 ? <b>{many}</b> : null}
          {left < 1 ? <u style={{ "--left": left }} /> : null}
        </button>
      ))}
    </Wood>
  );
}
