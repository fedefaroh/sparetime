import { useEffect, useRef, useState } from "react";
import { lineCells } from "@/lib/pixel-draw-math";
import { TILE, beginStroke, endStroke, paintCells } from "@/lib/pattern-store";

const CELL = 32; // canvas pixels per cell; the canvas is scaled by CSS only
const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const clamp = (n) => Math.min(TILE - 1, Math.max(0, n));

function render(canvas, cells, cursor) {
  const total = TILE * CELL;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, total, total);
  ctx.fillStyle = "#cfcfc9"; // editing grid: never part of the preview or export
  for (let i = 0; i <= TILE; i += 1) {
    ctx.fillRect(Math.min(i * CELL, total - 1), 0, 1, total);
    ctx.fillRect(0, Math.min(i * CELL, total - 1), total, 1);
  }
  ctx.fillStyle = "#000000";
  cells.forEach((on, i) => {
    if (on) ctx.fillRect((i % TILE) * CELL, Math.floor(i / TILE) * CELL, CELL, CELL);
  });
  if (cursor) {
    const x = cursor.x * CELL;
    const y = cursor.y * CELL;
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 5, y + 5, CELL - 10, CELL - 10);
  }
}

/** The 8 x 8 editing grid: pointer strokes plus one keyboard focus target. */
export default function TileEditor({ cells, value }) {
  const canvasRef = useRef(null);
  const strokeRef = useRef(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    render(canvasRef.current, cells, focused ? cursor : null);
  }, [cells, cursor, focused]);

  const cellAt = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.floor(((event.clientX - rect.left) / rect.width) * TILE),
      y: Math.floor(((event.clientY - rect.top) / rect.height) * TILE),
    };
  };

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (strokeRef.current) return;
    event.preventDefault();
    canvasRef.current.setPointerCapture(event.pointerId);
    canvasRef.current.focus({ preventScroll: true });
    const start = cellAt(event);
    strokeRef.current = { id: event.pointerId, last: start };
    beginStroke();
    paintCells([start], value);
    setCursor({ x: clamp(start.x), y: clamp(start.y) });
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
    paintCells(points, value);
    setCursor({ x: clamp(stroke.last.x), y: clamp(stroke.last.y) });
  };

  const finish = (event) => {
    const stroke = strokeRef.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    strokeRef.current = null;
    endStroke();
  };

  const onKeyDown = (event) => {
    const move = MOVES[event.key];
    if (move) {
      event.preventDefault();
      setCursor((c) => ({ x: clamp(c.x + move[0]), y: clamp(c.y + move[1]) }));
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (event.repeat) return;
      beginStroke();
      paintCells([cursor], value);
      endStroke();
    }
  };

  return (
    <div className="w-full">
      <canvas
        ref={canvasRef}
        width={TILE * CELL}
        height={TILE * CELL}
        tabIndex={0}
        role="application"
        aria-label="Tile, 8 by 8 cells. Arrow keys move the cell marker. Space or Enter applies the selected tool."
        style={{ touchAction: "none" }}
        className="mx-auto block aspect-square w-full cursor-crosshair border border-[var(--st-border-strong)] bg-white [image-rendering:pixelated]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      <p className="sr-only" aria-live="polite">
        {focused ? `Column ${cursor.x + 1}, row ${cursor.y + 1}, ${cells[cursor.y * TILE + cursor.x] ? "black" : "white"}` : ""}
      </p>
    </div>
  );
}