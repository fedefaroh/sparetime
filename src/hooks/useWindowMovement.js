import { useCallback, useEffect, useRef, useState } from "react";
import { clampWindowOffset } from "@/lib/window-geometry";
import { fitWindowBox, resizeWindowBox } from "@/lib/window-resize";

const ORIGIN = { x: 0, y: 0 };
const query = "(min-width: 640px) and (any-pointer: fine)";
const enabled = () => window.matchMedia(query).matches;
const same = (a, b) => a && b && Object.keys(b).every((k) => Math.abs(a[k] - b[k]) < 0.25);

export default function useWindowMovement(shellRef, viewportRef, keyboardBox, limits) {
  const [offset, setOffset] = useState(ORIGIN);
  const [box, setBox] = useState(null);
  const drag = useRef(null);
  const read = useCallback(() => {
    const shell = shellRef.current, viewport = viewportRef.current;
    if (!shell || !viewport) return null;
    const rect = shell.getBoundingClientRect(), area = viewport.getBoundingClientRect();
    return { rect, area, bounds: { width: area.width, height: area.height },
      box: { x: rect.left - area.left, y: rect.top - area.top, width: rect.width, height: rect.height },
      custom: shell.dataset.windowResized === "true",
      offset: { x: parseFloat(shell.style.left) || 0, y: parseFloat(shell.style.top) || 0 } };
  }, [shellRef, viewportRef]);
  const place = useCallback((next) => setBox(old => same(old, next) ? old : next), []);
  const moveDefault = useCallback((desired, data) => {
    const { rect, area, offset: rendered } = data;
    const base = { left: rect.left - rendered.x, right: rect.right - rendered.x,
      top: rect.top - rendered.y, bottom: rect.bottom - rendered.y };
    const next = clampWindowOffset(desired, base, area);
    setOffset(old => same(old, next) ? old : next);
  }, []);
  useEffect(() => {
    const recheck = () => {
      if (!enabled() || keyboardBox) {
        drag.current = null; setBox(null); setOffset(ORIGIN); return;
      }
      const data = read();
      if (!data || drag.current) return;
      if (data.custom) place(fitWindowBox(data.box, data.bounds, limits));
      else moveDefault(data.offset, data);
    };
    const viewportChanged = () => { drag.current = null; recheck(); };
    const media = window.matchMedia(query);
    const contentObserver = new ResizeObserver(recheck);
    const viewportObserver = new ResizeObserver(viewportChanged);
    if (shellRef.current) contentObserver.observe(shellRef.current);
    if (viewportRef.current) viewportObserver.observe(viewportRef.current);
    window.addEventListener("resize", viewportChanged);
    media.addEventListener?.("change", viewportChanged);
    recheck();
    return () => {
      contentObserver.disconnect(); viewportObserver.disconnect();
      window.removeEventListener("resize", viewportChanged);
      media.removeEventListener?.("change", viewportChanged);
    };
  }, [keyboardBox, limits, read, place, moveDefault, shellRef, viewportRef]);

  const start = (event, direction) => {
    if (!enabled() || keyboardBox || event.pointerType !== "mouse" || event.button !== 0 || drag.current) return;
    if (shellRef.current?.querySelector('[role="dialog"][aria-modal="true"]')) return;
    if (!direction && event.target.closest("button, a, input, select, textarea, [contenteditable], [data-window-panel]")) return;
    const data = read();
    if (!data) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, data, direction };
  };
  const move = (event) => {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    const { direction, data } = current;
    const dx = event.clientX - current.x, dy = event.clientY - current.y;
    if (direction) place(resizeWindowBox(data.box, direction, dx, dy, data.bounds, limits));
    else if (data.custom) place(fitWindowBox({ ...data.box, x: data.box.x + dx, y: data.box.y + dy }, data.bounds, limits));
    else {
      const latest = read();
      if (latest) moveDefault({ x: data.offset.x + dx, y: data.offset.y + dy }, latest);
    }
  };
  const end = (event) => { if (drag.current?.id === event.pointerId) drag.current = null; };
  const handlers = { onPointerDown: event => start(event, null), onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end };
  const resizeHandlers = direction => ({ ...handlers, onPointerDown: event => start(event, direction) });
  const keyboardResize = event => {
    if (!enabled() || keyboardBox || drag.current || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return false;
    const change = { ArrowLeft: ["e", -24, 0], ArrowRight: ["e", 24, 0], ArrowUp: ["s", 0, -24], ArrowDown: ["s", 0, 24] }[event.key];
    if (!change) return false;
    const data = read();
    if (!data) return false;
    place(resizeWindowBox(data.box, ...change, data.bounds, limits));
    return true;
  };
  const style = box ? { position: "absolute", left: box.x, top: box.y, width: box.width, height: box.height, maxHeight: "none" } : { left: offset.x, top: offset.y };
  return { offset, box, style, handlers, resizeHandlers, keyboardResize };
}
