import { useEffect, useRef } from "react";
import { drawGauge } from "@/lib/plot-wood";

const NAMES = { hp: "Health", food: "Food", breath: "Breath", guard: "Armor" };
function Gauge({ kind, much, back = false }) {
  const ref = useRef(null);
  useEffect(() => drawGauge(ref.current.getContext("2d"), kind, much, back), [kind, much, back]);
  return <canvas ref={ref} width={92} height={9} role="img" aria-label={`${NAMES[kind]}: ${much} of 20`} data-low={kind !== "guard" && much <= 5 ? "true" : undefined} />;
}
/** How you are, over the tray: health and what you're wearing on the left, food and breath on the right. */
export default function Gauges({ hp, food, breath, guard }) {
  return (
    <div className="st-plot-gauges">
      <div>{guard > 0 ? <Gauge kind="guard" much={guard} /> : null}<Gauge kind="hp" much={hp} /></div>
      <div>{breath < 20 ? <Gauge kind="breath" much={breath} back /> : null}<Gauge kind="food" much={food} back /></div>
    </div>
  );
}
