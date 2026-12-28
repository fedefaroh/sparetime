import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// The same keys for every sport here.
const KEYS = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", " ": "fast", shift: "fast", a: "pass", s: "shoot", KeyA: "pass", KeyS: "shoot" };
const doing = (event) => KEYS[event.key.toLowerCase()] ?? KEYS[event.code];
const REACH = 44; // how far a thumb goes before the stick comes along with it
const same = (a, b) => a.size === b.size && [...a].every((one) => b.has(one));

/**
 * The hands on a game: keys, or a thumb stick and three buttons. `read()` says what they're doing now: { x, z, fast, pass, shoot }.
 * `down` is the set of what's held, for showing it, and `touching` whether it's thumbs. `onPause` is for P and Escape.
 */
export function useHands({ playing, onPause }) {
  const held = useRef(new Set());
  const stick = useRef(null); // { id, x, y, push: { x, z } } while a thumb is on it
  const knob = useRef(null);
  const [down, setDown] = useState(() => new Set());
  const [touching, setTouching] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const show = useCallback(() => setDown((now) => (same(now, held.current) ? now : new Set(held.current))), []);
  const latest = useRef(onPause);
  useEffect(() => {
    latest.current = onPause;
  });

  const letGo = useCallback(() => {
    held.current.clear();
    stick.current = null;
    if (knob.current) knob.current.style.transform = "";
    show();
  }, [show]);

  useEffect(() => {
    if (!playing) return undefined;
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "p" || key === "escape") {
        event.preventDefault(); // Escape pauses, instead of closing the window
        if (!event.repeat) latest.current();
        return;
      }
      const does = doing(event);
      // Space still presses whatever button has the focus.
      if (!does || (key === " " && event.target.closest?.("button, a, input, select"))) return;
      event.preventDefault();
      held.current.add(does);
      setTouching(false);
      show();
    };
    const onKeyUp = (event) => {
      held.current.delete(doing(event));
      show();
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [playing, show]);

  const read = useCallback(() => {
    const has = (what) => held.current.has(what);
    const way = stick.current?.push ?? { x: has("right") - has("left"), z: has("down") - has("up") };
    return { ...way, fast: has("fast"), pass: has("pass"), shoot: has("shoot") };
  }, []);

  /** The stick starts wherever the thumb lands. */
  const stickProps = useMemo(() => {
    const push = (event) => {
      const thumb = stick.current;
      const [dx, dy] = [event.clientX - thumb.x, event.clientY - thumb.y];
      const long = Math.hypot(dx, dy);
      thumb.push = long < 7 ? { x: 0, z: 0 } : { x: dx / long, z: dy / long };
      if (long > REACH) {
        thumb.x += dx * (1 - REACH / long);
        thumb.y += dy * (1 - REACH / long);
      }
      const out = Math.min(long, REACH);
      knob.current.style.transform = `translate(${thumb.push.x * out}px, ${thumb.push.z * out}px)`;
    };
    const up = (event) => {
      if (stick.current?.id !== event.pointerId) return;
      stick.current = null;
      knob.current.style.transform = "";
    };
    return {
      onPointerDown(event) {
        event.preventDefault();
        if (!playing || stick.current) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        stick.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        push(event);
      },
      onPointerMove: (event) => stick.current?.id === event.pointerId && push(event),
      onPointerUp: up,
      onPointerCancel: up,
      onContextMenu: (event) => event.preventDefault(),
    };
  }, [playing]);

  /** A button held just like its key. */
  const padProps = (what) => {
    const up = () => {
      held.current.delete(what);
      show();
    };
    return {
      onPointerDown(event) {
        event.preventDefault();
        if (!playing) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        held.current.add(what);
        show();
      },
      onPointerUp: up,
      onPointerCancel: up,
      onContextMenu: (event) => event.preventDefault(),
    };
  };
  const onTouch = useCallback((event) => {
    if (event.pointerType === "touch") setTouching(true);
  }, []);

  return { read, letGo, down, touching, onTouch, knob, stickProps, padProps };
}
