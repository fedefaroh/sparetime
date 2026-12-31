import { useImperativeHandle, useLayoutEffect, useRef } from "react";
import { drawCrank } from "@/lib/music-works";
import { Light } from "@/lib/night-drive-light";

/** The crank: drag it round, or turn it a step at a time from the keyboard. One turn is one bar. `crankRef` is how it's told where to be. */
export default function Crank({ crankRef, size, scale, steps, onTurn, style }) {
  const angle = useRef(null), canvasRef = useRef(null), at = useRef(0);
  const show = (turn) => {
    const canvas = canvasRef.current, context = canvas?.getContext("2d");
    at.current = turn;
    if (!context) return;
    const light = new Light(size, size), image = context.createImageData(size, size);
    light.level.fill(-1);
    drawCrank(light, size, turn);
    light.onto(new Uint32Array(image.data.buffer));
    light.level.forEach((value, i) => { if (value < 0) image.data[i * 4 + 3] = 0; });
    context.putImageData(image, 0, 0);
  };
  useImperativeHandle(crankRef, () => show);
  useLayoutEffect(() => show(at.current));
  const angleOf = (event) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    return Math.atan2(event.clientY - top - height / 2, event.clientX - left - width / 2);
  };
  const drag = (event) => {
    if (angle.current === null) return;
    const to = angleOf(event), by = Math.atan2(Math.sin(to - angle.current), Math.cos(to - angle.current)); // the short way round
    angle.current = to;
    onTurn((by / (Math.PI * 2)) * steps);
  };
  const letGo = () => { angle.current = null; };
  return (
    <button
      type="button"
      aria-label="Crank. Drag it round, or press the right arrow key to turn it a step."
      className="st-hand st-crank"
      style={style}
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
      <canvas ref={canvasRef} width={size} height={size} aria-hidden="true" style={{ display: "block", width: size * scale, height: size * scale, imageRendering: "pixelated" }} />
    </button>
  );
}
