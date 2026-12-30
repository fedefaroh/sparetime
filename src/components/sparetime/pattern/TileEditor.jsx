import { useEffect, useRef, useState } from "react";
import { lineCells } from "@/lib/pixel-draw-math";
import { TILE, beginStroke, endStroke, paintCells } from "@/lib/pattern-store";

const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const clamp = (n) => Math.min(TILE - 1, Math.max(0, n));

// The block, `cell` drawn pixels to a cell. What prints stands up, black with ink; the rest is cut away, with the marks of the
// tool in it and the shadow of what stands beside it.
function drawBlock(cells, cell) {
  const side = TILE * cell, pixels = new Uint8Array(side * side), up = (x, y) => x >= 0 && y >= 0 && x < TILE && y < TILE && cells[y * TILE + x] === 1;
  for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) {
    const [cx, cy, a, b] = [Math.floor(x / cell), Math.floor(y / cell), x % cell, y % cell];
    let gray;
    if (up(cx, cy)) gray = (b === 0 && !up(cx, cy - 1)) || (a === 0 && !up(cx - 1, cy)) ? 104 : 20;
    else {
      const shade = up(cx - 1, cy) || (up(cx - 1, cy - 1) && !up(cx, cy - 1)) ? a < 2 : false;
      gray = shade || (b < 2 && up(cx, cy - 1)) ? 138 : a === cell - 1 || b === cell - 1 ? 190 : (x * 3 + y * 7 + cx * 5) % 11 === 0 && (a + b) % 3 ? 224 : 240;
    }
    pixels[y * side + x] = gray;
  }
  return { side, pixels };
}
function render(canvas, cells, size, cursor) {
  const { side, pixels } = drawBlock(cells, size / TILE), sharp = 2; // twice as fine, for the marker
  const small = document.createElement("canvas");
  [small.width, small.height] = [side, side];
  const from = small.getContext("2d"), image = from.createImageData(side, side), target = new Uint32Array(image.data.buffer);
  pixels.forEach((gray, i) => { target[i] = 0xff000000 | (gray * 0x010101); });
  from.putImageData(image, 0, 0);
  [canvas.width, canvas.height] = [side * sharp, side * sharp];
  const ctx = canvas.getContext("2d"), CELL = (side * sharp) / TILE;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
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

/** The 8 by 8 block in its bed: pointer strokes plus one keyboard focus target. `size` is its side in drawn pixels. */
export default function TileEditor({ cells, value, size, style }) {
  const canvasRef = useRef(null);
  const strokeRef = useRef(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false); // by a pointer, which needs no marker

  useEffect(() => {
    render(canvasRef.current, cells, size, focused && !pressed ? cursor : null);
  }, [cells, cursor, focused, pressed, size]);

  const cellAt = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.floor(((event.clientX - rect.left) / rect.width) * TILE),
      y: Math.floor(((event.clientY - rect.top) / rect.height) * TILE),
    };
  };

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    setPressed(true);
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
    if (MOVES[event.key] || event.key === " " || event.key === "Enter") setPressed(false);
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
    <div style={style}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="The block, 8 by 8 cells. Arrow keys move the cell marker. Space or Enter applies the selected tool."
        style={{ touchAction: "none" }}
        className="block size-full cursor-crosshair bg-white [image-rendering:pixelated]"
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
        {focused ? `Column ${cursor.x + 1}, row ${cursor.y + 1}, ${cells[cursor.y * TILE + cursor.x] ? "black" : "white"}` : ""}
      </p>
    </div>
  );
}