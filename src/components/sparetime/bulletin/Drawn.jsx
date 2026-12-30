import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { RoomScale } from "@/components/sparetime/room/RoomScale";
import { useSize } from "@/hooks/use-size";
import { paintPiece } from "@/lib/piece";

/** The part of the day outside, for everything Bulletin draws. */
export const Hour = createContext("day");

/** Something drawn to fill whatever holds it, a pixel for a pixel. `draw(w, h)` is told the size in drawn pixels; keep it the same between renders. */
export default function Drawn({ draw, className = "" }) {
  const scale = useContext(RoomScale) ?? 2;
  const box = useRef(null), art = useRef(null);
  const size = useSize(box);
  const w = size ? Math.max(8, Math.floor(size.width / scale)) : 0, h = size ? Math.max(8, Math.floor(size.height / scale)) : 0;
  useLayoutEffect(() => {
    if (!w || !h) return;
    const canvas = paintPiece(art.current, draw(w, h));
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.style.height = `${canvas.height * scale}px`;
  }, [draw, w, h, scale]);
  return <span ref={box} aria-hidden="true" className={`st-drawn ${className}`}><canvas ref={art} width="0" height="0" /></span>;
}
