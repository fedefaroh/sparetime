import { inHand } from "@/components/sparetime/game/usePad";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
import { GOING, SPOTS, createValley, scaleFor } from "@/lib/blackout-valley";

const HOLD = 1.2; // seconds with everything on
const EACH = 0.23;
const WAYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** How bright something is, `t` seconds after its power went. */
const going = (t) => (t < 0 ? 1 : t > 0.8 ? 0 : [0.15, 0.85, 0.2, 0.05, 0.6, 0.1, 0.3, 0.05][Math.floor(t * 10)] ?? 0);

/** Whatever's nearest that way, or null. */
function nextTo(boxes, id, [across, down]) {
  const middle = (one) => [(boxes[one][0] + boxes[one][2]) / 2, (boxes[one][1] + boxes[one][3]) / 2];
  const [x, y] = middle(id);
  const far = (one) => {
    const [a, b] = middle(one);
    const along = (a - x) * across + (b - y) * down;
    const off = Math.abs((a - x) * down) + Math.abs((b - y) * across);
    return along > 3 && off <= along * 1.8 ? along + off * 3 : Infinity;
  };
  const [best] = SPOTS.filter((one) => one !== id).sort((a, b) => far(a) - far(b));
  return far(best) < Infinity ? best : null;
}

/**
 * The valley from the hill, and the picture's what there is to press. `lit` is the places whose power's back, `at` the one your torch is on, or null, and
 * `names` says each one: { [place]: "The hotel, dark" }. With `opening` it starts with all of it lit, and the power goes. `onPoint(place)` is the mouse
 * on one, or null when it has gone; `onLook(place)` is a thumb or the keyboard, which stays. `onGo(place, byMouse)` is a click on any of them, or a
 * thumb on the one it's already on.
 */
export default function Valley({ lit, at, names, opening, onPoint, onLook, onGo }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const torch = useRef(at ? { [at]: 1 } : {});
  const leaving = useRef(null);
  const began = useRef(null);
  const pressed = useRef(null); // which one your torch was on when a thumb came down: the first press looks, and the next goes
  const size = useSize(boxRef);
  const [w, h] = size ? [Math.round(size.width), Math.round(size.height)] : [0, 0];
  const scale = scaleFor(w, h);
  const view = useMemo(() => (w && h ? createValley(Math.ceil(w / scale), Math.ceil(h / scale)) : null), [w, h, scale]);
  const [out, setOut] = useState(!opening || reduceMotion); // whether it's all gone out
  // From one place to the next there's a bit of field: only somewhere the mouse stays is it off them all.
  const point = (id) => {
    clearTimeout(leaving.current);
    if (id) onPoint(id);
    else leaving.current = setTimeout(() => onPoint(null), 160);
  };
  useEffect(() => () => clearTimeout(leaving.current), []);
  const draw = useCallback((now) => {
    began.current ??= now;
    const t = out ? 99 : (now - began.current) / 1000 - HOLD;
    const on = Object.fromEntries(SPOTS.map((id) => [id, lit.includes(id) ? 1 : going(t - GOING.indexOf(id) * EACH)]));
    view.draw(on, torch.current, reduceMotion ? 0 : now / 1000, going(t - GOING.length * EACH));
    view.p.show(canvasRef.current.getContext("2d"));
    if (!out && t > GOING.length * EACH + 1) setOut(true);
  }, [view, lit, out, reduceMotion]);
  useEffect(() => {
    if (!view) return undefined;
    if (reduceMotion) {
      torch.current = at ? { [at]: 1 } : {};
      draw(0);
      return undefined;
    }
    let frame = null;
    let drawn = -1e9;
    const go = (now) => {
      frame = requestAnimationFrame(go);
      let moving = !out;
      for (const id of SPOTS) {
        const [is, want] = [torch.current[id] ?? 0, Number(out && id === at)];
        torch.current[id] = Math.abs(want - is) < 0.02 ? want : is + (want - is) * (want ? 0.22 : 0.3);
        moving ||= torch.current[id] !== is;
      }
      if (moving || now - drawn > (at ? 45 : 90)) { // the stars and the river are in no hurry
        drawn = now;
        draw(now);
      }
    };
    frame = requestAnimationFrame(go);
    return () => cancelAnimationFrame(frame);
  }, [view, draw, at, out, reduceMotion]);
  return (
    <div
      ref={boxRef}
      className="st-dark-picture"
      onKeyDown={(event) => {
        const way = WAYS[event.key];
        if (!way || !view) return;
        event.preventDefault();
        const next = at ? nextTo(view.boxes, at, way) : "street";
        if (!next) return;
        onLook(next);
        boxRef.current.querySelector(`[data-place="${next}"]`).focus();
      }}
    >
      <canvas ref={canvasRef} width={Math.ceil(w / scale) || 1} height={Math.ceil(h / scale) || 1} aria-hidden="true" style={{ width: Math.ceil(w / scale) * scale, height: Math.ceil(h / scale) * scale }} />
      <nav aria-label="Where to go">
        {view ? SPOTS.map((id) => {
          const [l, t, r, b] = view.boxes[id].map((one) => one * scale);
          return <button key={id} type="button" data-place={id} aria-label={names[id]} aria-pressed={id === at} onFocus={(event) => (inHand() || event.currentTarget.matches(":focus-visible")) && onLook(id)} onPointerEnter={(event) => event.pointerType === "mouse" && point(id)} onPointerLeave={(event) => event.pointerType === "mouse" && point(null)} onPointerDown={(event) => { pressed.current = event.pointerType === "mouse" ? id : at; }} onClick={(event) => (event.detail && pressed.current !== id ? onLook(id) : onGo(id, event.detail > 0 && event.nativeEvent.pointerType === "mouse"))} className="st-hand st-dark-place" style={{ left: l, top: t, width: r - l, height: b - t }} />;
        }) : null}
      </nav>
    </div>
  );
}
