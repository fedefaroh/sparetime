import { useEffect, useRef, useState } from "react";
import { floodCells, lineCells } from "@/lib/pixel-draw-math";
import { SIZE, beginStroke, endStroke, paintCells } from "@/lib/pixel-draw-store";

const MOVES = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const clamp = (n) => Math.min(SIZE - 1, Math.max(0, n));

function render(canvas, cells, cellPx, cursor, fold) {
  const total = SIZE * cellPx;
  canvas.width = total;
  canvas.height = total;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, total, total);
  const fine = Math.max(1, Math.round(cellPx / 16));
  for (const i of [...Array(SIZE + 1).keys()].sort((a, b) => (a % 8 === 0) - (b % 8 === 0))) { // a faint grid, a little firmer every eight
    ctx.fillStyle = i % 8 ? "#dadada" : "#a6a6a6";
    ctx.fillRect(Math.min(i * cellPx, total - fine), 0, fine, total);
    ctx.fillRect(0, Math.min(i * cellPx, total - fine), total, fine);
  }
  if (fold) {
    ctx.fillStyle = "#8c8c8c"; // the crease down the middle
    const wide = Math.max(1, Math.round(cellPx / 9));
    ctx.fillRect((total - wide) >> 1, 0, wide, total);
  }
  ctx.fillStyle = "#000000";
  for (let i = 0; i < cells.length; i += 1) {
    if (cells[i]) ctx.fillRect((i % SIZE) * cellPx, Math.floor(i / SIZE) * cellPx, cellPx, cellPx);
  }
  if (cursor) {
    const x = cursor.x * cellPx;
    const y = cursor.y * cellPx;
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 2.5, y + 2.5, cellPx - 5, cellPx - 5);
  }
}

/** The page on the easel: pointer strokes plus one keyboard focus target. `tool` is pencil, eraser or ink, and a `fold` does the same on the other half. */
export default function PixelCanvas({ cells, version, tool, fold, style }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const strokeRef = useRef(null);
  const [metrics, setMetrics] = useState({ cellPx: 8, dpr: 1 });
  const [cursor, setCursor] = useState({ x: 16, y: 16 });
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false); // by a pointer, which needs no marker

  useEffect(() => {
    const wrap = wrapRef.current;
    const measure = () => {
      const dpr = window.devicePixelRatio || 1;
      const cellPx = Math.max(4, Math.floor((wrap.clientWidth * dpr) / SIZE));
      setMetrics((m) => (m.cellPx === cellPx && m.dpr === dpr ? m : { cellPx, dpr }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    render(canvasRef.current, cells, metrics.cellPx, focused && !pressed ? cursor : null, fold);
  }, [cells, version, metrics, cursor, focused, pressed, fold]);

  const cellAt = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.floor(((event.clientX - rect.left) / rect.width) * SIZE),
      y: Math.floor(((event.clientY - rect.top) / rect.height) * SIZE),
    };
  };

  const mark = (points) => paintCells(fold ? points.flatMap((at) => [at, { x: SIZE - 1 - at.x, y: at.y }]) : points, tool === "eraser" ? 0 : 1);
  const pour = (at) => {
    if (at.x < 0 || at.y < 0 || at.x >= SIZE || at.y >= SIZE) return;
    const value = cells[at.y * SIZE + at.x] ? 0 : 1; // ink over black takes it off again
    const points = floodCells(cells, at);
    beginStroke();
    paintCells(fold ? [...points, ...floodCells(cells, { x: SIZE - 1 - at.x, y: at.y }, 1 - value)] : points, value);
    endStroke();
  };

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    setPressed(true);
    if (strokeRef.current) return; // one stroke at a time; a second finger is ignored
    canvasRef.current.setPointerCapture(event.pointerId);
    canvasRef.current.focus({ preventScroll: true });
    const start = cellAt(event);
    setCursor({ x: clamp(start.x), y: clamp(start.y) });
    if (tool === "ink") {
      pour(start);
      return;
    }
    strokeRef.current = { id: event.pointerId, last: start };
    beginStroke();
    mark([start]);
  };

  const onPointerMove = (event) => {
    const stroke = strokeRef.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const events = samples.length ? samples : [event.nativeEvent];
    const points = [];
    for (const sample of events) {
      const next = cellAt(sample);
      points.push(...lineCells(stroke.last, next));
      stroke.last = next;
    }
    mark(points);
    setCursor({ x: clamp(stroke.last.x), y: clamp(stroke.last.y) });
  };

  const finish = (event) => {
    const stroke = strokeRef.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    strokeRef.current = null;
    endStroke();
  };

  const onKeyDown = (event) => {
    if (MOVES[event.key] || event.key === " " || event.key === "Enter") setPressed(false);
    const move = MOVES[event.key];
    if (move) {
      event.preventDefault();
      setCursor((c) => ({ x: clamp(c.x + move[0]), y: clamp(c.y + move[1]) }));
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (event.repeat) return;
      if (tool === "ink") {
        pour(cursor);
        return;
      }
      beginStroke();
      mark([cursor]);
      endStroke();
    }
  };

  const cssSize = (SIZE * metrics.cellPx) / metrics.dpr;
  return (
    <div ref={wrapRef} style={style}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="Drawing, 32 by 32 cells. Arrow keys move the cell marker. Space or Enter applies the selected tool."
        style={{ width: cssSize, aspectRatio: "1 / 1", height: "auto", touchAction: "none" }}
        className="mx-auto block max-w-full cursor-crosshair bg-white [image-rendering:pixelated]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); setPressed(false); }}
      />
      <p className="sr-only" aria-live="polite">
        {focused ? `Column ${cursor.x + 1}, row ${cursor.y + 1}, ${cells[cursor.y * SIZE + cursor.x] ? "black" : "white"}` : ""}
      </p>
    </div>
  );
}