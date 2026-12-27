import { useEffect, useMemo, useRef, useState } from "react";
import { useSize } from "@/hooks/use-size";
import { Light } from "@/lib/night-drive-light";
import { traceOf } from "@/lib/night-drive-maker";
import { STRIP, drawMap, frameOf, pieceAt, toMap, toPicture } from "@/lib/night-drive-map";

const [WIDTH, HEIGHT] = [176, 99];

/** A small map of a road, on its own. */
export function SmallMap({ plan, className = "border-b border-[var(--st-line)]" }) {
  const ref = useRef(null);
  useEffect(() => {
    // The climb along its foot falls off the bottom.
    const picture = new Light(WIDTH, HEIGHT + STRIP);
    drawMap(picture, plan);
    picture.show(ref.current.getContext("2d"));
  }, [plan]);
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} aria-hidden="true" className={`block w-full bg-[#0d0d0d] ${className}`} style={{ imageRendering: "pixelated" }} />;
}

/**
 * The road being made, from above. Pressing a piece picks it, and the ring at the end of the one that's picked can be
 * dragged: `onBend(x, z, done)` says where to, in metres. `words` are what it shows, for anybody who can't see it.
 */
export default function RoadMap({ plan, chosen, thing, close, words, onPick, onBend }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const [held, setHeld] = useState(null); // the map as it was when the ring was picked up, so it keeps still
  const size = useSize(boxRef);
  const scale = size ? Math.max(1, Math.round(size.width / 370)) : 1;
  const [width, height] = size ? [Math.max(120, Math.ceil(size.width / scale)), Math.max(100, Math.ceil(size.height / scale))] : [330, 200];
  const picture = useMemo(() => new Light(width, height), [width, height]);
  const trace = useMemo(() => traceOf(plan), [plan]);
  const at = plan.pieces.findIndex(({ id }) => id === chosen);
  const usual = useMemo(() => frameOf(trace, width, height, close ? at : null), [trace, width, height, close, at]);
  const frame = held ?? usual;
  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    drawMap(picture, plan, { frame, chosen: at, thing });
    picture.show(context);
  }, [picture, plan, frame, at, thing]);

  const placeOf = (event) => {
    const { left, top } = boxRef.current.getBoundingClientRect();
    return [(event.clientX - left) / scale, (event.clientY - top) / scale];
  };
  const pick = (event) => {
    const found = pieceAt(trace, frame, width, height, ...placeOf(event), 26 / scale);
    if (found !== null) onPick(plan.pieces[found].id);
  };
  const end = trace.ends[at + 1];
  const [x, y] = toPicture(frame, width, height)(end.x, end.z).map((part) => part * scale);
  const bend = (event, done) => onBend(...toMap(frame, width, height)(...placeOf(event)), done);
  const letGo = (event) => {
    if (!held) return;
    setHeld(null);
    bend(event, true);
  };
  return (
    <div ref={boxRef} className="st-night-map relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#0d0d0d]">
      <canvas ref={canvasRef} width={width} height={height} role="img" aria-label={words} onClick={pick} className="absolute left-0 top-0 cursor-pointer select-none" style={{ width: width * scale, height: height * scale, imageRendering: "pixelated" }} />
      <div
        aria-hidden="true"
        onPointerDown={(event) => {
          if (event.button) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          setHeld(frame);
        }}
        onPointerMove={(event) => held && bend(event, false)}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
        style={{ left: x, top: y }}
      >
        <span className="h-4 w-4 rounded-full border border-[#0d0d0d] bg-[#f3f3f3] p-[3px]"><span className="block h-full w-full rounded-full bg-[#0d0d0d]" /></span>
      </div>
    </div>
  );
}
