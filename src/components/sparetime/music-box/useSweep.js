import { useRef } from "react";

/**
 * Running a finger along the teeth, or the stars: each `[data-tooth]` sounds as it's reached, and a
 * quick hand misses none between: `onTooth(tooth, after)` is told how many seconds behind the first it comes. Give what this
 * returns to what holds them.
 */
export function useSweep(onTooth) {
  const last = useRef(null);
  const reach = (event) => {
    const one = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-tooth]");
    const tooth = one && event.currentTarget.contains(one) ? Number(one.dataset.tooth) : null;
    if (tooth === null || tooth === last.current) return;
    const from = last.current ?? tooth, way = Math.sign(tooth - from), many = Math.abs(tooth - from);
    if (many === 0) onTooth(tooth, 0);
    for (let i = 1; i <= many; i += 1) onTooth(from + way * i, (i - 1) * 0.035);
    last.current = tooth;
  };
  const end = () => { last.current = null; };
  return {
    onPointerDown: (event) => {
      if (event.button !== 0) return;
      if (event.target.hasPointerCapture?.(event.pointerId)) event.target.releasePointerCapture(event.pointerId);
      reach(event);
    },
    onPointerMove: (event) => { if (event.buttons & 1) reach(event); },
    onPointerUp: end,
    onPointerLeave: end,
    onPointerCancel: end,
    // From a keyboard there's a click and no pointer.
    onClick: (event) => {
      const one = event.detail === 0 ? event.target.closest("[data-tooth]") : null;
      if (one) onTooth(Number(one.dataset.tooth), 0);
    },
  };
}
