import { useEffect, useRef } from "react";
import { EXPORT_SCALE, drawPattern } from "@/lib/pattern-math";

/** The 4 x 4 arrangement, drawn by the same code as the PNG export. No grid or markers. */
export default function PatternPreview({ pixels }) {
  const ref = useRef(null);
  useEffect(() => {
    drawPattern(ref.current, pixels, EXPORT_SCALE);
  }, [pixels]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Pattern preview, 4 by 4 tiles"
      className="mx-auto block aspect-square w-full border border-[var(--st-border-strong)] bg-white [image-rendering:pixelated]"
    />
  );
}