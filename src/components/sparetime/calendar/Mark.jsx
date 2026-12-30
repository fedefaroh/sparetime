import { useMemo } from "react";
import { pieceUrl } from "@/lib/piece";

/** A small drawn thing on the paper, a pixel for a pixel. `draw()` gives it; keep it the same between renders. */
export default function Mark({ draw, scale, className = "" }) {
  const art = useMemo(() => { const piece = draw(); return { width: piece.width * scale, height: piece.height * scale, backgroundImage: pieceUrl(piece) }; }, [draw, scale]);
  return <i aria-hidden="true" className={`st-wall-mark ${className}`} style={art} />;
}
