import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import { drawPage } from "@/lib/calendar-room";
import { SIDE, TILE, densest, pieceOf } from "@/lib/pattern-math";

const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const most = SIDE - TILE;
const within = (n) => Math.min(most, Math.max(0, n));

/** A drawing from Pixel Draw, with a square to move over it. What's in the square is the block. `onLook` shows it printed before it's cut. */
export default function FromDrawing({ drawings, style, onLook, onCut, onClose, onDraw }) {
  const part = useContext(Hour);
  const page = useCallback((w, h) => drawPage(w, h, part), [part]);
  const [at, setAt] = useState(0);
  const cells = useMemo(() => (drawings[at] ? Uint8Array.from(drawings[at], Number) : null), [drawings, at]);
  const [spot, setSpot] = useState(() => (cells ? densest(cells) : { x: 0, y: 0 }));
  const canvasRef = useRef(null), grip = useRef(null), titleRef = useRef(null);
  const piece = useMemo(() => (cells ? pieceOf(cells, spot) : null), [cells, spot]);

  useEffect(() => titleRef.current.focus({ preventScroll: true }), []);
  useEffect(() => onLook(piece), [piece, onLook]);
  useEffect(() => {
    const context = cells && canvasRef.current?.getContext("2d");
    if (!context) return;
    const image = context.createImageData(SIDE, SIDE), target = new Uint32Array(image.data.buffer);
    cells.forEach((on, i) => {
      const [x, y] = [i % SIDE, Math.floor(i / SIDE)], inside = x >= spot.x && x < spot.x + TILE && y >= spot.y && y < spot.y + TILE;
      target[i] = on ? (inside ? 0xff000000 : 0xff6e6e6e) : inside ? 0xffffffff : 0xffdcdcdc;
    });
    context.putImageData(image, 0, 0);
  }, [cells, spot]);

  const cellAt = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * SIDE, y: ((event.clientY - box.top) / box.height) * SIDE };
  };
  const follow = (event) => {
    if (grip.current?.id !== event.pointerId) return;
    const { x, y } = cellAt(event);
    setSpot({ x: within(Math.round(x - grip.current.x)), y: within(Math.round(y - grip.current.y)) });
  };
  const turn = (by) => {
    const next = (at + by + drawings.length) % drawings.length;
    setAt(next);
    setSpot(densest(Uint8Array.from(drawings[next], Number)));
  };
  return (
    <section aria-label="A piece of a drawing" className="st-vera-paper st-piece" style={style}>
      <Drawn draw={page} />
      <header>
        <h2 ref={titleRef} tabIndex={-1}>A piece of a drawing</h2>
        <button type="button" onClick={onClose} className="st-hand st-wall-word">Back<span className="sr-only"> to the block</span></button>
      </header>
      {cells ? (
        <div className="st-piece-body">
          <div
            role="application" tabIndex={0} className="st-piece-page"
            aria-label="The drawing, with a square 8 cells wide. Arrow keys move the square."
            onPointerDown={(event) => {
              if (event.pointerType === "mouse" && event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.focus({ preventScroll: true });
              event.currentTarget.setPointerCapture(event.pointerId);
              const { x, y } = cellAt(event), held = x >= spot.x && x < spot.x + TILE && y >= spot.y && y < spot.y + TILE;
              grip.current = { id: event.pointerId, x: held ? x - spot.x : TILE / 2, y: held ? y - spot.y : TILE / 2 };
              follow(event);
            }}
            onPointerMove={follow}
            onPointerUp={() => { grip.current = null; }}
            onPointerCancel={() => { grip.current = null; }}
            onKeyDown={(event) => {
              const move = MOVES[event.key];
              if (!move) return;
              event.preventDefault();
              setSpot((was) => ({ x: within(was.x + move[0]), y: within(was.y + move[1]) }));
            }}
          >
            <canvas ref={canvasRef} width={SIDE} height={SIDE} className="block size-full bg-white [image-rendering:pixelated]" />
            <i aria-hidden="true" style={{ left: `${(spot.x / SIDE) * 100}%`, top: `${(spot.y / SIDE) * 100}%` }} />
          </div>
          <p className="sr-only" aria-live="polite">{`Column ${spot.x + 1}, row ${spot.y + 1}`}</p>
          <div className="st-piece-keys">
            {drawings.length > 1 ? (
              <div role="group" aria-label="Which drawing">
                <button type="button" onClick={() => turn(-1)} aria-label="The drawing before" className="st-hand st-button">‹</button>
                <span aria-live="polite">{at + 1} of {drawings.length}</span>
                <button type="button" onClick={() => turn(1)} aria-label="The next drawing" className="st-hand st-button">›</button>
              </div>
            ) : null}
            <button type="button" onClick={() => onCut(piece)} className="st-hand st-button">Cut this piece</button>
          </div>
        </div>
      ) : (
        <div className="st-piece-none">
          <p>Nothing is drawn yet. Draw something in Pixel Draw, and a piece of it can become a pattern here.</p>
          {onDraw ? <button type="button" onClick={onDraw} className="st-hand st-button">Open Pixel Draw</button> : null}
        </div>
      )}
    </section>
  );
}
