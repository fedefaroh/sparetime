import { useEffect, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { besideBoard, useYard } from "@/components/sparetime/sportsground/useYard";
import { beside, createView, planFor, scaleFor } from "@/lib/sports-ground-hill";

const EVERY = 3; // frames between one picture and the next

/** What you see once you've walked down to the place `id`, for one that has no picture of its own yet. */
export default function StillPlace({ id }) {
  const { reduceMotion } = useSparetime();
  const yard = useYard();
  const ref = useRef(null);
  const { w, h, tall } = yard;
  const high = tall ? Math.round(besideBoard(yard)[0] * 0.72) : h; // there's a lot to read under it on a phone
  const scale = scaleFor(w, h);
  const [W, H] = [Math.ceil(w / scale), Math.ceil(high / scale)];
  useEffect(() => {
    const plan = planFor(w, h);
    const view = createView(plan, W, H, beside(plan, id, W, H));
    const context = ref.current.getContext("2d");
    let tick = 60;
    let frame = null;
    const go = () => {
      if (tick % EVERY === 0) {
        view.draw({ [id]: 1 }, tick, 0.7);
        view.p.show(context);
      }
      tick += 1;
      if (!reduceMotion) frame = requestAnimationFrame(go);
    };
    go();
    return () => cancelAnimationFrame(frame);
  }, [id, w, h, W, H, reduceMotion]);
  return <canvas ref={ref} width={W} height={H} aria-hidden="true" className="st-sport-still" style={{ height: high }} />;
}
