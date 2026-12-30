import { useCallback, useLayoutEffect, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { opaque } from "@/lib/joinery";
import { drawCord } from "@/lib/line-room";

const SWING = 300, REACH = 22; // ms from socket to socket, and how near one a plug has to be let go

/** The cord. It swings over to socket `at` when a site is asked for, or it can be picked up and plugged in by hand. The names on the board do the same with the keyboard. */
export default function Cord({ plan, at, onPlug }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null), gripRef = useRef(null), pose = useRef(null), swing = useRef(0), held = useRef(null);
  const rest = at < 0 ? plan.loose : plan.jacks[at];

  const paint = useCallback((spot, plugged) => {
    pose.current = { x: spot.x, y: spot.y, plan };
    const canvas = canvasRef.current, context = canvas?.getContext("2d");
    if (!context) return;
    if (canvas.width !== plan.w || canvas.height !== plan.h) [canvas.width, canvas.height] = [plan.w, plan.h];
    const image = context.createImageData(plan.w, plan.h), target = new Uint32Array(image.data.buffer);
    const put = (color) => (x, y, gray) => { if (x >= 0 && y >= 0 && x < plan.w && y < plan.h) target[y * plan.w + x] = color ?? opaque(gray); };
    drawCord(put(null), put(0x4d000000), plan, spot, plugged);
    context.putImageData(image, 0, 0);
    const near = held.current && nearest(plan, spot);
    canvas.parentElement?.querySelectorAll(".st-socket").forEach((socket, i) => socket.toggleAttribute("data-near", i === near));
  }, [plan]);

  const swingTo = useCallback((to, plugged) => {
    cancelAnimationFrame(swing.current);
    const from = pose.current;
    if (!from || from.plan !== plan || reduceMotion || Math.hypot(from.x - to.x, from.y - to.y) < 2) return paint(to, plugged);
    let start = null;
    const step = (time) => {
      start ??= time;
      const t = Math.min(1, (time - start) / SWING), ease = t * t * (3 - 2 * t);
      paint({ x: from.x + (to.x - from.x) * ease, y: from.y + (to.y - from.y) * ease - Math.sin(t * Math.PI) * 5 }, t === 1 && plugged);
      if (t < 1) swing.current = requestAnimationFrame(step);
    };
    swing.current = requestAnimationFrame(step);
    return undefined;
  }, [plan, reduceMotion, paint]);

  useLayoutEffect(() => {
    if (!held.current) swingTo(rest, at >= 0);
    return () => cancelAnimationFrame(swing.current);
  }, [swingTo, rest, at]);

  const spotOf = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * plan.w, y: ((event.clientY - box.top) / box.height) * plan.h };
  };
  const letGo = (event, dropped) => {
    if (held.current?.id !== event.pointerId) return;
    const { moved } = held.current, near = dropped && moved ? nearest(plan, spotOf(event)) : -1;
    held.current = null;
    gripRef.current.removeAttribute("data-held");
    if (near >= 0 && near !== at) { paint(plan.jacks[near], true); onPlug(near); } else swingTo(rest, at >= 0);
    if (dropped && !moved && at >= 0) onPlug(at); // only pressed: the same as its name
  };
  const u = plan.scale, size = 24;
  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="st-cord" style={{ width: plan.w * u, height: plan.h * u }} />
      <div
        ref={gripRef} aria-hidden="true" className="st-hand st-cord-grip"
        style={{ left: (rest.x - (at < 0 ? 18 : size / 2)) * u, top: (rest.y - size / 2) * u, width: (at < 0 ? 28 : size) * u, height: (at < 0 ? size - 7 : size) * u }}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          event.preventDefault();
          cancelAnimationFrame(swing.current);
          event.currentTarget.setPointerCapture(event.pointerId);
          held.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
        }}
        onPointerMove={(event) => {
          const grip = held.current;
          if (grip?.id !== event.pointerId) return;
          if (!grip.moved && Math.hypot(event.clientX - grip.x, event.clientY - grip.y) < 5) return;
          grip.moved = true;
          event.currentTarget.setAttribute("data-held", "");
          paint(spotOf(event), false);
        }}
        onPointerUp={(event) => letGo(event, true)}
        onPointerCancel={(event) => letGo(event, false)}
      />
    </>
  );
}
/** The socket a plug at `spot` would go in, or -1. */
function nearest(plan, spot) {
  const far = plan.jacks.map(({ x, y }) => Math.hypot(x - spot.x, y - spot.y)), least = Math.min(...far);
  return least < REACH ? far.indexOf(least) : -1;
}
