import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { PLACES, beside, between, createView, overlook, planFor, scaleFor } from "@/lib/sports-ground-hill";

const DOWN = 1300; // milliseconds to walk down to somewhere
const BACK = 800;
const EVERY = 3; // frames between one picture and the next, which is plenty from up here
const SWEEP = ["cup", "golf", "football", "track", "soccer", "baseball", "basketball", "penalties"]; // the order the lamps are tried in, as you arrive
const WAYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Whatever's nearest that way, or null. */
function nextTo(boxes, id, [across, down]) {
  const middle = (one) => { const [l, t, r, b] = boxes[one][0]; return [(l + r) / 2, (t + b) / 2]; };
  const [x, y] = middle(id);
  const far = (one) => {
    const [a, b] = middle(one);
    const along = (a - x) * across + (b - y) * down;
    const off = Math.abs((a - x) * down) + Math.abs((b - y) * across);
    return along > 3 && off <= along * 1.6 ? along + off * 4 : Infinity;
  };
  const [best] = PLACES.filter((one) => one !== id).sort((a, b) => far(a) - far(b));
  return far(best) < Infinity ? best : null;
}

/**
 * The front of The Sports Ground: all of it, from the hill. The places are what there is to press, and their names are part of them.
 * `lines` is { [place]: [name, line] }. `from` is where you've just come back up from, if you have. `onArrive(place)` once you've walked down.
 */
export default function Ground({ lines, from, onArrive, onLeave }) {
  const { reduceMotion } = useSparetime();
  const { w, h, unkept } = useYard();
  const canvasRef = useRef(null);
  const placesRef = useRef(null);
  const tick = useRef(60);
  const on = useRef({}); // how far up each place's lamps are
  const [lit, setLit] = useState(from ?? "soccer");
  const [walking, setWalking] = useState(() => (from && !reduceMotion ? { id: from, back: true } : null));
  const [opening, setOpening] = useState(!from && !reduceMotion);
  useEscape(onLeave);
  const arrive = useRef(onArrive);
  useEffect(() => {
    arrive.current = onArrive;
  });

  const scale = scaleFor(w, h);
  const [W, H] = [Math.ceil(w / scale), Math.ceil(h / scale)];
  const plan = planFor(W, H);
  const foot = Math.round((w < 700 ? 92 : h < 480 ? 58 : 88) / scale); // the rail you're leaning on
  const view = useMemo(() => createView(plan, W, H, overlook(plan, W, H, foot), foot), [plan, W, H, foot]);
  const boxes = useMemo(() => view.boxes(), [view]);
  const show = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas.width !== W || canvas.height !== H) [canvas.width, canvas.height] = [W, H];
    view.draw(on.current, tick.current);
    view.p.show(canvas.getContext("2d"));
  }, [view, W, H]);

  // The lamps come on wherever you're looking, and go down again behind you.
  useEffect(() => {
    if (walking) return undefined;
    if (reduceMotion) {
      on.current = { [lit]: 1 };
      show();
      return undefined;
    }
    let frame = null;
    let drawn = false;
    const began = performance.now();
    const go = (now) => {
      frame = requestAnimationFrame(go);
      tick.current += 1;
      const t = (now - began) / 190;
      let moving = !drawn;
      for (const id of PLACES) {
        const i = SWEEP.indexOf(id);
        const want = opening ? (t > i && t < i + 3.4 ? 1 : id === "cup" ? 0.5 : 0) : Number(id === lit);
        const is = on.current[id] ?? 0;
        const next = Math.abs(want - is) < 0.02 ? want : is + (want - is) * (want > is ? 0.3 : 0.12);
        moving ||= next !== is;
        on.current[id] = next;
      }
      if (opening && t > SWEEP.length + 2) setOpening(false);
      if (moving || tick.current % EVERY === 0) show();
      drawn = true;
    };
    frame = requestAnimationFrame(go);
    return () => cancelAnimationFrame(frame);
  }, [lit, opening, show, walking, reduceMotion]);

  // Down the hill to where you're playing, or back up it. It's drawn at half the size, since every picture of it is a new one.
  useEffect(() => {
    if (!walking) return undefined;
    const { id, back } = walking;
    const canvas = canvasRef.current;
    const small = [Math.ceil(W / 2), Math.ceil(H / 2)];
    const [top, there] = [overlook(plan, W, H, foot), beside(plan, id, W, H)];
    let frame = null;
    let began = null;
    const go = (now) => {
      began ??= now;
      const t = Math.min(1, (now - began) / (back ? BACK : DOWN));
      const down = back ? 1 - t : t;
      const cam = between(top, there, down);
      const one = createView(plan, ...small, { ...cam, f: cam.f / 2, hz: cam.hz / 2 }, Math.max(0, Math.round((foot / 2) * (1 - down * 4))));
      [canvas.width, canvas.height] = small;
      tick.current += 1;
      one.draw({ [id]: 1 }, tick.current, 0.9 - down * 0.2);
      one.p.show(canvas.getContext("2d"));
      if (t < 1) frame = requestAnimationFrame(go);
      else if (back) {
        on.current = { [id]: 1 };
        setWalking(null);
      } else arrive.current(id);
    };
    frame = requestAnimationFrame(go);
    return () => cancelAnimationFrame(frame);
  }, [walking, plan, W, H, foot]);

  // Back at the top, you're looking at where you've been.
  useEffect(() => {
    if (from && !walking) placesRef.current?.querySelector(`[data-place="${from}"]`)?.focus({ preventScroll: true });
  }, [from, walking]);

  const look = (id) => {
    setOpening(false);
    setLit(id);
  };
  const choose = (id) => {
    look(id);
    if (reduceMotion) onArrive(id);
    else setWalking({ id });
  };
  const [name, line] = lines[lit];
  return (
    <div
      className="st-sport-hill"
      onKeyDown={(event) => {
        const way = !walking && WAYS[event.key];
        if (!way) return;
        event.preventDefault();
        const next = placesRef.current.contains(document.activeElement) ? nextTo(boxes, lit, way) : lit;
        if (next) placesRef.current.querySelector(`[data-place="${next}"]`).focus();
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      {walking ? <p role="status" className="sr-only">{walking.back ? "Back up the hill." : `Down to ${lines[walking.id][0]}.`}</p> : (
        <>
          <nav ref={placesRef} aria-label="Where to play">
            {/* The track goes under the pitch it runs round. */}
            {["track", ...PLACES.filter((id) => id !== "track")].map((id) => boxes[id].map(([l, t, r, b], i) => (
              <button
                key={`${id}${i}`}
                type="button"
                data-place={i ? undefined : id}
                tabIndex={i ? -1 : undefined}
                aria-hidden={i ? true : undefined}
                aria-label={lines[id].join(". ")}
                onClick={() => choose(id)}
                onPointerEnter={(event) => event.pointerType === "mouse" && look(id)}
                onFocus={() => look(id)}
                className="st-hand"
                style={{ left: l * scale, top: Math.min(t * scale, ((t + b) * scale) / 2 - 22), width: (r - l) * scale, height: Math.max(44, (b - t) * scale) }}
              />
            )))}
          </nav>
          {unkept ? <p role="status" className="st-sport-says">This browser isn’t letting Sparetime save, so your results may not be here next time.</p> : null}
          <div className="st-sport-rail" style={{ height: foot * scale }}>
            <button type="button" onClick={onLeave} className="st-hand st-sport-gate">Leave</button>
            <p className="st-sport-hung" data-blank={opening ? "true" : undefined}><b>{name}</b><span>{line}</span></p>
          </div>
        </>
      )}
    </div>
  );
}
