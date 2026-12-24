// The pieces are game artwork: white and black stay white and black in every appearance.
const BASE = "M11 34h23v5H11z";
const SHAPES = {
  p: ["M18 19h9c0 6 2 10 6 15H12c4-5 6-9 6-15z", "M16.5 13a6 6 0 1 1 12 0 6 6 0 0 1-12 0z", BASE],
  r: ["M11 8h5v4h4V8h5v4h4V8h5v9l-4 4v13H15V21l-4-4z", BASE],
  n: ["M13 34c0-8 7-10 8-16-3 1-5 5-9 5-3 0-4-3-3-5l6-7 1-6 5 4c8 0 13 7 13 16v9z", BASE],
  b: ["M22.5 9c5 4 8 9 8 13 0 5-3 7-4 12h-8c-1-5-4-7-4-12 0-4 3-9 8-13z", "M20 7.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0z", BASE],
  q: ["M7 13l7 9 2-13 6.5 11L29 9l2 13 7-9-5 21H12z", BASE],
  k: ["M21 3h3v3h3v3h-3v5h-3V9h-3V6h3z", "M22.5 17c-3-5-14-5-14 4 0 6 4 8 5 13h18c1-5 5-7 5-13 0-9-11-9-14-4z", BASE],
};
const DETAILS = { b: "M22.5 16v8M18.5 20h8", n: "M17 14.5h1", k: "M22.5 17v11" };

export const PIECE_NAMES = { p: "pawn", r: "rook", n: "knight", b: "bishop", q: "queen", k: "king" };

export default function ChessPiece({ type, color, className = "" }) {
  const [fill, line] = color === "w" ? ["#ffffff", "#171717"] : ["#171717", "#f7f7f7"];
  return (
    <svg viewBox="0 0 45 45" aria-hidden="true" className={`pointer-events-none ${className}`} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      {SHAPES[type].map((d) => <path key={d} d={d} fill={fill} stroke={line} />)}
      {DETAILS[type] ? <path d={DETAILS[type]} fill="none" stroke={line} /> : null}
    </svg>
  );
}
