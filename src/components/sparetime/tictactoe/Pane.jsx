import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { cellsOf, createPane } from "@/lib/misted-pane";
import { SQUARE_NAMES } from "@/lib/ttt-logic";

const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const OFTEN = 32, SELDOM = 110; // ms between drawings, while something's moving and while only the rain is
const DRAGS = 5; // CSS pixels before a press is a finger drawing

/** The misted window with the round on it. A press draws a mark in a square; a finger dragged anywhere leaves a trail that mists over. `bus` going up sends the number four by. */
export default function Pane({ plan, part, marks, line, turn, locked, bus, label, onSquare }) {
  const { reduceMotion } = useSparetime();
  const { glass, board, scale } = plan;
  const canvasRef = useRef(null), groupRef = useRef(null), finger = useRef(null), stop = useRef(null);
  const pane = useMemo(() => createPane(glass.w, glass.h, board, part), [glass, board, part]);
  const ghost = useRef(null); // the square with a faint mark breathed in it
  const shown = useRef(null), redraw = useRef(() => {});
  const cells = useMemo(() => cellsOf(board), [board]);

  // What's already there when it opens, or when it's made again at another size, is simply there. After that it's drawn as it happens.
  useLayoutEffect(() => {
    pane.show(marks, line, shown.current === pane && !reduceMotion ? performance.now() : null);
    pane.hint(null);
    ghost.current = null;
    shown.current = pane;
    redraw.current();
  }, [pane, marks, line, reduceMotion]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current, context = canvas.getContext("2d");
    if (!context) return undefined;
    [canvas.width, canvas.height] = [glass.w, glass.h];
    const image = context.createImageData(glass.w, glass.h), target = new Uint32Array(image.data.buffer);
    const paint = () => { pane.paint(target, performance.now(), reduceMotion); context.putImageData(image, 0, 0); };
    redraw.current = paint;
    paint();
    if (reduceMotion) return () => { redraw.current = () => {}; };
    let last = 0, frame = requestAnimationFrame(function step(time) {
      frame = requestAnimationFrame(step);
      if (time - last < (finger.current || pane.busy(performance.now()) ? OFTEN : SELDOM) - 4) return;
      last = time;
      if (ghost.current !== null && !groupRef.current.children[ghost.current].matches(":hover, :focus-visible")) { ghost.current = null; pane.hint(null); }
      paint();
    });
    return () => { cancelAnimationFrame(frame); redraw.current = () => {}; };
  }, [pane, glass, reduceMotion]);

  useEffect(() => { if (bus && !reduceMotion) pane.pass(performance.now()); }, [bus, pane, reduceMotion]);
  useEffect(() => () => stop.current?.(), []);

  const spotOf = (event) => { const box = canvasRef.current.getBoundingClientRect(); return [((event.clientX - box.left) / box.width) * glass.w, ((event.clientY - box.top) / box.height) * glass.h]; };
  const begin = (event) => {
    if (finger.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    finger.current = { id: event.pointerId, at: spotOf(event), x: event.clientX, y: event.clientY, drawing: false };
    const move = (next) => {
      const it = finger.current;
      if (next.pointerId !== it?.id) return;
      if (!it.drawing && Math.hypot(next.clientX - it.x, next.clientY - it.y) < DRAGS) return;
      it.drawing = true;
      const at = spotOf(next);
      pane.rub(it.at, at);
      it.at = at;
      if (reduceMotion) redraw.current();
    };
    const end = (next) => {
      if (next.pointerId !== finger.current?.id) return;
      const drew = finger.current.drawing;
      stop.current();
      if (drew && reduceMotion) { pane.clear(); redraw.current(); }
    };
    stop.current = () => { finger.current = null; stop.current = null; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };
  const hint = (square) => {
    ghost.current = square === null || locked || marks.some(({ cell }) => cell === square) ? null : square;
    pane.hint(ghost.current === null ? null : turn, square);
    if (reduceMotion) redraw.current();
  };
  const box = ({ x, y, w, h }) => ({ left: x * scale, top: y * scale, width: w * scale, height: h * scale });
  return (
    <div className="st-pane" style={box(glass)} onPointerDown={begin}>
      <canvas ref={canvasRef} aria-hidden="true" style={{ width: glass.w * scale, height: glass.h * scale }} />
      <div
        ref={groupRef} role="group" aria-label={label}
        onKeyDown={(event) => {
          const step = MOVES[event.key], at = [...groupRef.current.children].indexOf(event.target);
          if (!step || at < 0) return;
          event.preventDefault();
          const [x, y] = [(at % 3) + step[0], Math.floor(at / 3) + step[1]];
          if (x >= 0 && x < 3 && y >= 0 && y < 3) groupRef.current.children[y * 3 + x].focus({ preventScroll: true });
        }}
      >
        {cells.map((cell, square) => (
          <button
            key={SQUARE_NAMES[square]} type="button" style={box(cell)} className="st-hand"
            aria-label={`${SQUARE_NAMES[square]}, ${marks.find((one) => one.cell === square)?.mark ?? "empty"}${line?.includes(square) ? ", winning square" : ""}`}
            onClick={() => onSquare(square)}
            onPointerEnter={(event) => event.pointerType === "mouse" && hint(square)} onPointerLeave={() => hint(null)}
            onFocus={(event) => event.target.matches(":focus-visible") && hint(square)} onBlur={() => hint(null)}
          />
        ))}
      </div>
    </div>
  );
}
