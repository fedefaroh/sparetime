import { useCallback, useRef } from "react";

const where = (event, canvas, glass) => {
  const box = canvas.getBoundingClientRect();
  return [((event.clientX - box.left) / box.width) * glass.width, ((event.clientY - box.top) / box.height) * glass.height];
};

/**
 * Lets a mouse gliding over a misted picture, or a finger drawn across it, wipe the mist.
 * `current()` gives { glass, canvas } once there is something to wipe. Returns the handlers.
 */
export function useMistedGlass(current, { drip = false, onWipe } = {}) {
  const last = useRef(null);
  const onPointerMove = useCallback(
    (event) => {
      const { glass, canvas } = current() ?? {};
      if (!glass) return;
      const between = event.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const moment of between.length ? between : [event]) {
        const here = where(moment, canvas, glass);
        glass.wipe(...(last.current ?? here), ...here, { drip });
        last.current = here;
      }
      onWipe?.();
    },
    [current, drip, onWipe],
  );
  const onPointerEnd = useCallback(() => {
    last.current = null;
  }, []);
  return { onPointerMove, onPointerDown: onPointerMove, onPointerLeave: onPointerEnd, onPointerCancel: onPointerEnd };
}
