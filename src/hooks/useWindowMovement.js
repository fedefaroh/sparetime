import { useCallback, useEffect, useRef, useState } from "react";
import { clampWindowOffset } from "@/lib/window-geometry";

const ORIGIN = { x: 0, y: 0 };
const canMove = () => window.matchMedia("(min-width: 640px) and (any-pointer: fine)").matches;

export default function useWindowMovement(shellRef, viewportRef, keyboardBox) {
  const [offset, setOffset] = useState(ORIGIN);
  const position = useRef(ORIGIN);
  const drag = useRef(null);
  const update = useCallback((desired) => {
    const shell = shellRef.current, viewport = viewportRef.current;
    if (!shell || !viewport) return;
    const rect = shell.getBoundingClientRect();
    const base = { left: rect.left - position.current.x, right: rect.right - position.current.x,
      top: rect.top - position.current.y, bottom: rect.bottom - position.current.y };
    const next = canMove() && !keyboardBox ? clampWindowOffset(desired, base, viewport.getBoundingClientRect()) : ORIGIN;
    setOffset((previous) => previous.x === next.x && previous.y === next.y ? previous : next);
  }, [shellRef, viewportRef, keyboardBox]);

  // Track the rendered rather than merely requested position (React may batch moves).
  useEffect(() => { position.current = offset; }, [offset]);
  useEffect(() => {
    const recheck = () => { drag.current = null; update(position.current); };
    const media = window.matchMedia("(min-width: 640px) and (any-pointer: fine)");
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(recheck);
    if (shellRef.current) observer?.observe(shellRef.current);
    if (viewportRef.current) observer?.observe(viewportRef.current);
    window.addEventListener("resize", recheck);
    media.addEventListener?.("change", recheck);
    recheck();
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", recheck);
      media.removeEventListener?.("change", recheck);
    };
  }, [update, shellRef, viewportRef]);

  const start = (event) => {
    if (!canMove() || keyboardBox || event.pointerType !== "mouse" || event.button !== 0 ||
        event.target.closest("button, a, input, select, textarea, [contenteditable], [data-window-panel]")) return;
    event.preventDefault();
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: position.current };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event) => {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    update({ x: current.origin.x + event.clientX - current.x, y: current.origin.y + event.clientY - current.y });
  };
  const end = (event) => { if (drag.current?.id === event.pointerId) drag.current = null; };
  return { offset, handlers: { onPointerDown: start, onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end } };
}
