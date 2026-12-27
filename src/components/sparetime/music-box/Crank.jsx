import { useRef } from "react";

/** The crank: drag it round, or turn it a step at a time from the keyboard. One turn is one bar. */
export default function Crank({ crankRef, steps, onTurn }) {
  const angle = useRef(null);
  const angleOf = (event) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    return Math.atan2(event.clientY - top - height / 2, event.clientX - left - width / 2);
  };
  const drag = (event) => {
    if (angle.current === null) return;
    const at = angleOf(event);
    const by = Math.atan2(Math.sin(at - angle.current), Math.cos(at - angle.current)); // the short way round
    angle.current = at;
    onTurn((by / (Math.PI * 2)) * steps);
  };
  const letGo = () => {
    angle.current = null;
  };
  return (
    <button
      type="button"
      aria-label="Crank. Drag it round, or press the right arrow key to turn it a step."
      className="st-hand st-crank"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        angle.current = angleOf(event);
      }}
      onPointerMove={drag}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onKeyDown={(event) => {
        if (!["ArrowRight", "ArrowDown", "Enter", " "].includes(event.key)) return;
        event.preventDefault();
        onTurn(1);
      }}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="48" fill="#2b2b2b" />
        <circle cx="50" cy="50" r="43" fill="#c4c4c4" />
        <path d="M50 10v7M50 83v7M10 50h7M83 50h7" stroke="#6b6b6b" strokeWidth="3" />
        <g ref={crankRef} style={{ transformOrigin: "50px 50px" }}>
          <path d="M50 50V20" stroke="#171717" strokeWidth="13" strokeLinecap="round" />
          <path d="M50 50V20" stroke="#8a8a8a" strokeWidth="6" strokeLinecap="round" />
          <circle cx="50" cy="50" r="9" fill="#171717" />
          <circle cx="50" cy="20" r="13" fill="#171717" />
          <circle cx="50" cy="20" r="8" fill="#f3f3f3" />
        </g>
      </svg>
    </button>
  );
}
