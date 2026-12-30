import { useLayoutEffect, useRef } from "react";
import { drawWheels } from "@/lib/calculator-pieces";
import { paintPiece } from "@/lib/piece";

const STEPS = 5;
/** The number wheels: they turn from what they said to what they say. */
export default function Wheels({ box, scale, text, shut, quiet }) {
  const ref = useRef(null), said = useRef(text);
  const { w, h } = box;
  useLayoutEffect(() => {
    const from = said.current;
    said.current = text;
    const paint = (turn) => { const canvas = paintPiece(ref.current, drawWheels(w, h, { text, from, turn, shut })); canvas.style.width = `${w * scale}px`; canvas.style.height = `${h * scale}px`; };
    if (quiet || shut || from === text) { paint(1); return undefined; }
    let step = 1;
    paint(step / STEPS);
    const timer = setInterval(() => { step += 1; paint(step / STEPS); if (step >= STEPS) clearInterval(timer); }, 28);
    return () => clearInterval(timer);
  }, [w, h, scale, text, shut, quiet]);
  return <canvas ref={ref} aria-hidden="true" width="0" height="0" />;
}
