import { useEffect, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { SILL, paintSill, weatherOn } from "@/lib/windowsill-draw";
import { plantOf, stageOf } from "@/lib/windowsill-plants";

const FRAME = 120; // ms
const WEATHER = { clear: "clear", cloud: "cloudy", rain: "raining" };

/** The window and the five pots. `views` is how each pot stands now, or null where one is empty. */
export default function SillView({ views, now, chosen, onChoose }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null);
  const time = useRef(0);
  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    const draw = () => paintSill(ctx, views, new Date(now), time.current, chosen);
    draw();
    if (reduceMotion) return undefined;
    const timer = setInterval(() => {
      if (document.hidden) return;
      time.current += 1;
      draw();
    }, FRAME);
    return () => clearInterval(timer);
  }, [views, now, chosen, reduceMotion]);
  return (
    <div className="st-sill">
      <canvas ref={canvasRef} width={SILL.width} height={SILL.height} role="img" aria-label={`A window over the valley. It’s ${WEATHER[weatherOn(new Date(now))]} out.`} />
      <div role="group" aria-label="The pots">
        {views.map((view, index) => (
          <button key={index} type="button" aria-pressed={chosen === index} onClick={() => onChoose(index)} className="st-hand st-sill-pot" style={{ left: `${((SILL.pots[index] - 23) / SILL.width) * 100}%` }}>
            <span className="sr-only">{view ? `${plantOf(view.kind).name}. ${stageOf(plantOf(view.kind), view.along)}${view.dry && !view.full ? " Dry." : ""}` : `Empty pot, number ${index + 1}`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
