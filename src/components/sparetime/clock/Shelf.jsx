import { useContext, useMemo } from "react";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import Instrument from "@/components/sparetime/clock/Instrument";
import Cut from "@/components/sparetime/home/Cut";
import { LIP, drawClockShelves } from "@/lib/clock-room";
import { sheetOf } from "@/lib/sheet";

/** The shelves, with a clock on them for each of `items`: { key, name, line, says, on, draw, onPress }. The one being held is marked. */
export default function Shelf({ plan, place, label, items, now, children }) {
  const part = useContext(Hour);
  const wood = useMemo(() => sheetOf(drawClockShelves(plan, part)), [plan, part]);
  const { scale, shelf, foot, row, columns } = plan;
  return (
    <section aria-label={label}>
      <div className="st-vera-shelf" style={place(shelf)}>
        <ul style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridAutoRows: row * scale, backgroundImage: wood, backgroundSize: `${shelf.w * scale}px ${row * 3 * scale}px` }}>
          {items.map(({ key, name, line, says, on, draw, onPress }) => (
            <li key={key}>
              <button type="button" aria-label={says} aria-pressed={on} onClick={onPress} className="st-hand" style={{ paddingTop: plan.above * scale }}>
                <Instrument draw={draw} scale={scale} now={now} />
                <span style={{ height: LIP * scale }}><b><Cut>{name}</Cut></b><small><Cut>{line}</Cut></small></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="st-vera-foot" style={place(foot)}>{children}</div>
    </section>
  );
}
