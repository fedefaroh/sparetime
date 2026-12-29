import { useEffect, useRef } from "react";

const PER = 30; // dots to a metre
const [WIDE, HIGH, FOOT] = [25, 46, 0.37];
const PARTS = [[1.59, 0.19, 0.95], [1.21, 0.3, 0.72], [0.67, 0.25, 0.56]]; // as the board is: how far up, how big, and its tone
const PAINT = [[1.63, 1.8, 0.24], [1.385, 1.44, 0.34], [0.86, 0.91, 0.24]]; // hat, scarf and belt
const inside = (u, v) => {
  const tone = PARTS.find(([cy, r]) => Math.hypot(u, v - cy) <= r + 0.012)?.[2] ?? (Math.abs(u) < 0.2 && v > 0.7 && v < 1.1 ? 0.72 : 0);
  return tone && (PAINT.find(([from, to]) => v > from && v < to)?.[2] ?? tone);
};

/** What the last shot did: the board as you saw it with the holes in it, the newest ringed, and the same in words. `note` is the yard's. */
export default function ShotNote({ note }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    if (!note) return;
    const g = canvasRef.current.getContext("2d");
    const dot = (x, y, v, w = 1, h = 1) => {
      const n = Math.round(v * 255);
      g.fillStyle = `rgb(${n},${n},${n})`;
      g.fillRect(x, y, w, h);
    };
    const at = (x, y) => inside((x - (WIDE - 1) / 2) / PER, FOOT + (HIGH - 1.5 - y) / PER);
    g.clearRect(0, 0, WIDE, HIGH);
    for (let y = 0; y < HIGH; y += 1) for (let x = 0; x < WIDE; x += 1) {
      const tone = at(x, y);
      if (tone) dot(x, y, tone);
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) dot(x, y, 0);
    }
    note.holes.forEach(({ u, v }, i) => {
      const [x, y] = [Math.round(u * PER + (WIDE - 1) / 2), Math.round(HIGH - 1.5 - (v - FOOT) * PER)];
      if (i >= note.holes.length - note.fresh && note.fresh < 3) {
        dot(x - 2, y - 1, 0, 5, 3);
        dot(x - 1, y - 2, 0, 3, 5);
        dot(x - 1, y - 1, 1, 3, 3);
        dot(x, y, 0);
      } else {
        dot(x, y - 1, 0, 1, 3);
        dot(x - 1, y, 0, 3, 1);
      }
    });
  }, [note]);
  if (!note) return null;
  return (
    <div className="st-blackout-note">
      <canvas ref={canvasRef} width={WIDE} height={HIGH} />
      <p><b>{note.title}</b><span>{note.line}</span></p>
    </div>
  );
}
