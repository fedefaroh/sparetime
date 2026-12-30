import { useLayoutEffect, useRef } from "react";
import { paintPiece } from "@/lib/piece";

/** One drawn piece, as large as what holds it. */
export default function Piece({ piece }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    paintPiece(ref.current, piece);
  }, [piece]);
  return <canvas ref={ref} aria-hidden="true" className="st-notes-piece" />;
}
