import { useCallback, useEffect, useMemo, useRef } from "react";

const LEFT = new Set(["ArrowLeft", "KeyA"]);
const RIGHT = new Set(["ArrowRight", "KeyD"]);
const GO = new Set(["ArrowUp", "KeyW"]);
const STOP = new Set(["ArrowDown", "KeyS"]);
const HAND = "Space";
const DRIVES = new Set([...LEFT, ...RIGHT, ...GO, ...STOP, HAND]);
const FULL = 44; // pixels of thumb for a full turn of the wheel

/**
 * The hands on the car: keys, or thumbs on the picture. With thumbs the left side steers from
 * wherever it was touched, the right side brakes, and the car goes by itself.
 * `onKey(code)` is given the other keys and says whether it used one.
 */
export function useDriving({ driving, onKey }) {
  const keys = useRef(new Set());
  const thumbs = useRef(new Map());
  const byThumb = useRef(false);
  const latest = useRef(onKey);
  useEffect(() => {
    latest.current = onKey;
  });

  const letGo = useCallback(() => {
    keys.current.clear();
    thumbs.current.clear();
  }, []);

  useEffect(() => {
    if (!driving) return undefined;
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const onButton = event.target.closest?.("button, a, input, select");
      // Space and Enter still press whatever button has the focus.
      if (onButton && (event.code === "Space" || event.code === "Enter")) return;
      if (DRIVES.has(event.code)) {
        event.preventDefault();
        byThumb.current = false;
        keys.current.add(event.code);
      } else if (!event.repeat && latest.current(event.code)) event.preventDefault();
    };
    const onKeyUp = (event) => keys.current.delete(event.code);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [driving]);

  /** What the hands are doing now: { steer, gas, brake, hand }. */
  const read = useCallback(() => {
    const down = (set) => [...set].some((code) => keys.current.has(code));
    let steer = (down(RIGHT) ? 1 : 0) - (down(LEFT) ? 1 : 0);
    let braking = down(STOP);
    for (const thumb of thumbs.current.values()) {
      if (thumb.brakes) braking = true;
      else steer = thumb.turn;
    }
    return { steer, gas: !braking && (byThumb.current || down(GO)) ? 1 : 0, brake: braking ? 1 : 0, hand: keys.current.has(HAND) };
  }, []);

  const thumbProps = useMemo(() => {
    const up = (event) => thumbs.current.delete(event.pointerId);
    return {
      onPointerDown(event) {
        if (!driving || (event.pointerType === "mouse" && event.button !== 0)) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        event.currentTarget.focus({ preventScroll: true });
        const { left, width } = event.currentTarget.getBoundingClientRect();
        byThumb.current = true;
        thumbs.current.set(event.pointerId, { brakes: event.clientX > left + width / 2, from: event.clientX, turn: 0 });
      },
      onPointerMove(event) {
        const thumb = thumbs.current.get(event.pointerId);
        if (!thumb || thumb.brakes) return;
        // Past a full turn the middle comes along, so turning back is felt at once.
        thumb.from = Math.max(event.clientX - FULL, Math.min(event.clientX + FULL, thumb.from));
        thumb.turn = (event.clientX - thumb.from) / FULL;
      },
      onPointerUp: up,
      onPointerCancel: up,
      onLostPointerCapture: up,
      onContextMenu: (event) => event.preventDefault(),
    };
  }, [driving]);

  return { read, letGo, thumbProps };
}
