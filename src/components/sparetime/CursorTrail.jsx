import { useEffect, useRef } from "react";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { CURSORS } from "@/lib/cursors";

const GHOSTS = [0, 1, 2];
const FADE_MS = 200;
const SPACING_MS = 28;

/**
 * The pointer trail, on until it is turned off in Settings: three quickly fading copies of the cursor behind a
 * mouse pointer. Purely visual (pointer-events: none), so clicks are never
 * intercepted. Off for touch-only devices and with reduced motion.
 */
export default function CursorTrail() {
  const { trail, cursor } = usePreferences();
  const { reduceMotion } = useSparetime();
  const nodes = useRef([]);
  const [hx, hy] = CURSORS[cursor].hotspot;

  useEffect(() => {
    if (!trail || reduceMotion || !window.matchMedia("(any-pointer: fine)").matches) return;
    const samples = [];
    let frame = 0;

    const draw = () => {
      frame = 0;
      const now = performance.now();
      let alive = false;
      GHOSTS.forEach((i) => {
        const node = nodes.current[i];
        const sample = samples[samples.length - 2 - i];
        if (!node) return;
        const opacity = sample ? Math.max(0, 1 - (now - sample.t) / FADE_MS) * (0.45 - i * 0.12) : 0;
        node.style.opacity = String(opacity);
        if (sample) node.style.transform = `translate(${sample.x - hx}px, ${sample.y - hy}px)`;
        if (opacity > 0) alive = true;
      });
      if (alive) frame = requestAnimationFrame(draw);
    };

    const onMove = (event) => {
      if (event.pointerType !== "mouse") return;
      const t = performance.now();
      const last = samples[samples.length - 1];
      if (last && t - last.t < SPACING_MS) {
        Object.assign(last, { x: event.clientX, y: event.clientY });
      } else {
        samples.push({ x: event.clientX, y: event.clientY, t });
        if (samples.length > GHOSTS.length + 1) samples.shift();
      }
      if (!frame) frame = requestAnimationFrame(draw);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      nodes.current.forEach((node) => node && (node.style.opacity = "0"));
    };
  }, [trail, reduceMotion, hx, hy]);

  if (!trail || reduceMotion) return null;
  return (
    <div aria-hidden="true" className="st-cursor-trail pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      {GHOSTS.map((i) => (
        <img
          key={i}
          ref={(node) => (nodes.current[i] = node)}
          src={CURSORS[cursor].image}
          alt=""
          width={32}
          height={32}
          draggable={false}
          className="absolute left-0 top-0 h-8 w-8 opacity-0 [image-rendering:pixelated]"
        />
      ))}
    </div>
  );
}