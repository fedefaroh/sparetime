import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clamp, clear, eyes, tallOf } from "@/lib/blackout-rules";

const PRESSES = { KeyC: ["crouch", true], Space: ["jump", true], KeyQ: ["swap", true], Digit1: ["slot", 0], Digit2: ["slot", 1], KeyE: ["take", true], Enter: ["tap", true], KeyR: ["reload", true], KeyF: ["torch", true] };
const ONE_PRESS = ["tap", "jump", "crouch", "reload", "torch", "swap", "slot", "take"];
const REACH = 46; // how far a thumb goes before the stick comes along with it
const fresh = () => ({ keys: new Set(), press: {}, fire: false, aim: false, since: 0, dx: 0, dy: 0, edgeX: 0, edgeY: 0, free: true, turning: [0, 0], by: "mouse", asAim: false, wheelAt: 0, stick: null });

/**
 * The hands on a night: mouse and keys, keys alone, or two thumbs. `read(w, dt)` gives what they're doing now, in the shape the rules
 * take, and `after(w, left)` puts back single presses that no step has had yet. `fieldRef` is the picture. `onStop` is for P, Escape and losing the mouse.
 */
export function useNightHands({ playing, fieldRef, speed, onStop }) {
  const hand = useRef(null);
  hand.current ??= fresh();
  const knob = useRef(null);
  const latest = useRef({});
  const [touching, setTouching] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const [aiming, setAiming] = useState(false);
  useEffect(() => {
    latest.current = { speed, onStop, touching };
  });

  const setAim = useCallback((on, since = -1) => {
    Object.assign(hand.current, { aim: on, since });
    setAiming(on);
  }, []);
  const letGo = useCallback(() => {
    hand.current = fresh();
    setAiming(false);
    if (knob.current) knob.current.style.transform = "";
  }, []);
  /** Asks for the mouse. The browser can say no, or say no for a second after Escape, so every click asks again until it's given. */
  const hold = useCallback(async () => {
    const field = fieldRef.current;
    if (!field?.requestPointerLock || latest.current.touching || document.pointerLockElement === field) return;
    try {
      await field.requestPointerLock({ unadjustedMovement: true });
    } catch {
      try {
        await field.requestPointerLock();
      } catch {
        // It turns at the edges of the picture instead.
      }
    }
  }, [fieldRef]);

  useEffect(() => {
    const field = fieldRef.current;
    if (!playing || !field) return undefined;
    // Hold the right button, or press it once to stay aimed and once more to stop: a trackpad can't hold one button and press the other.
    const aimDown = () => (hand.current.aim ? setAim(false) : setAim(true, performance.now()));
    const aimUp = () => hand.current.aim && hand.current.since > 0 && performance.now() - hand.current.since > 260 && setAim(false);
    const on = {
      mousemove(event) {
        const h = hand.current;
        if (latest.current.touching) return;
        if (Math.abs(event.movementX) + Math.abs(event.movementY) > 2) h.by = "mouse";
        h.dx += clamp(event.movementX, -260, 260);
        h.dy += clamp(event.movementY, -260, 260);
        if (!h.free) return;
        const box = field.getBoundingClientRect();
        const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
        const inside = x > -0.02 && x < 1.02 && y > -0.02 && y < 1.02;
        h.edgeX = !inside ? 0 : x < 0.25 ? x / 0.25 - 1 : x > 0.75 ? (x - 0.75) / 0.25 : 0;
        h.edgeY = !inside ? 0 : y < 0.15 ? 1 - y / 0.15 : y > 0.85 ? (0.85 - y) / 0.15 : 0;
      },
      mouseup(event) {
        const h = hand.current;
        if (event.button === 2 || (event.button === 0 && h.asAim)) {
          h.asAim = false;
          aimUp();
        } else if (event.button === 0 && !latest.current.touching) h.fire = false;
      },
      keyup: (event) => hand.current.keys.delete(event.code),
    };
    const onKeyDown = (event) => {
      if (event.metaKey || event.altKey || (event.ctrlKey && !event.code.startsWith("Control"))) return;
      if (event.code === "Escape" || event.code === "KeyP") {
        event.preventDefault(); // Escape stops the night, instead of closing the window
        event.stopPropagation();
        if (!event.repeat) latest.current.onStop();
        return;
      }
      // Tab still leaves the picture, and the buttons round it still work.
      if (event.code === "Tab" || ((event.code === "Space" || event.code === "Enter") && event.target.closest?.("button, a, input, select"))) return;
      event.preventDefault();
      if (event.repeat) return;
      const h = hand.current;
      h.keys.add(event.code);
      setTouching(false);
      const press = PRESSES[event.code];
      if (press) [, h.press[press[0]]] = press;
      if (event.code === "KeyV" || event.code === "Slash") setAim(!h.aim);
      if (event.code.startsWith("Shift")) setAim(false);
      if (event.code.startsWith("Arrow") || event.code === "Slash") h.by = "keys";
    };
    const onMouseDown = (event) => {
      if (latest.current.touching) return;
      event.preventDefault();
      field.focus({ preventScroll: true });
      hold();
      const h = hand.current;
      if (event.button === 2 || (event.button === 0 && event.ctrlKey)) { // Control and a click is a right-click on a Mac
        h.asAim = event.button === 0;
        aimDown();
      } else if (event.button === 0) Object.assign(h, { fire: true, press: { ...h.press, tap: true } });
    };
    const onWheel = (event) => {
      event.preventDefault();
      const h = hand.current;
      if (Math.abs(event.deltaY) < 12 || performance.now() - h.wheelAt < 350) return;
      h.wheelAt = performance.now();
      h.press.swap = true;
    };
    const onMenu = (event) => event.preventDefault();
    const onLock = () => {
      if (document.pointerLockElement === field) hand.current.free = false;
      else if (!hand.current.free) latest.current.onStop();
    };
    for (const [name, does] of Object.entries(on)) window.addEventListener(name, does);
    window.addEventListener("keydown", onKeyDown, true);
    field.addEventListener("mousedown", onMouseDown);
    field.addEventListener("wheel", onWheel, { passive: false });
    field.addEventListener("contextmenu", onMenu);
    document.addEventListener("pointerlockchange", onLock);
    return () => {
      for (const [name, does] of Object.entries(on)) window.removeEventListener(name, does);
      window.removeEventListener("keydown", onKeyDown, true);
      field.removeEventListener("mousedown", onMouseDown);
      field.removeEventListener("wheel", onWheel);
      field.removeEventListener("contextmenu", onMenu);
      document.removeEventListener("pointerlockchange", onLock);
      if (document.pointerLockElement === field) document.exitPointerLock();
    };
  }, [playing, fieldRef, hold, setAim]);

  const read = useCallback((w, dt) => {
    const h = hand.current;
    const down = (code) => (h.keys.has(code) ? 1 : 0);
    const rate = 0.0021 * latest.current.speed * (h.aim ? 0.55 : 1);
    let dyaw = -h.dx * rate;
    let dpitch = -h.dy * rate;
    h.dx = h.dy = 0;
    if (h.free) {
      dyaw -= h.edgeX * 2.4 * dt;
      dpitch += h.edgeY * 1.1 * dt;
    }
    const want = [down("ArrowLeft") - down("ArrowRight"), down("ArrowUp") - down("ArrowDown")];
    const top = h.aim ? [0.9, 0.55] : [2.6, 1.3];
    h.turning = h.turning.map((v, i) => v + (want[i] * top[i] - v) * (1 - Math.exp(-dt * (want[i] ? 9 : 20))));
    dyaw += h.turning[0] * dt;
    dpitch += h.turning[1] * dt;
    // Keys and thumbs can't be as fine as a mouse, so aiming goes to whoever's nearest the middle.
    if (h.aim && h.by !== "mouse") {
      const [x, y, z] = eyes(w);
      let best = null;
      let close = h.by === "keys" ? 0.26 : 0.2;
      for (const e of w.crew) {
        if (e.dead || e.state === "gone") continue;
        const far = Math.hypot(e.x - x, e.z - z);
        const a = Math.atan2(-(e.x - x), -(e.z - z)) - w.yaw;
        const [oy, op] = [Math.atan2(Math.sin(a), Math.cos(a)), Math.atan2(tallOf(e) - 0.42 - y, far) - w.pitch];
        const off = Math.hypot(oy, op);
        if (off < close && far < 45 && clear(x, y, z, e.x, tallOf(e) - 0.35, e.z)) {
          close = off;
          best = [oy, op];
        }
      }
      if (best) {
        const t = 1 - Math.exp(-dt * (h.by === "keys" ? 7 : 5));
        dyaw += best[0] * t;
        dpitch += best[1] * t;
      }
    }
    const thumb = h.stick?.push;
    const doing = {
      mx: thumb ? thumb.x : down("KeyD") - down("KeyA"), my: thumb ? -thumb.z : down("KeyW") - down("KeyS"), dyaw, dpitch,
      fire: h.fire || down("Enter"), aim: h.aim, run: down("ShiftLeft") || down("ShiftRight") || Boolean(thumb?.far && !h.aim), use: down("KeyE"), ...h.press,
    };
    h.press = {};
    return doing;
  }, []);
  const after = useCallback((left) => {
    for (const one of ONE_PRESS) if (left[one] !== undefined) hand.current.press[one] = left[one];
  }, []);

  /** A thumb dragged across the picture, or away from Shoot, turns you. */
  const turnProps = useMemo(() => {
    const at = new Map();
    const up = (event) => at.delete(event.pointerId);
    return {
      onPointerDown(event) {
        if (event.pointerType !== "touch" || !playing) return;
        setTouching(true);
        hand.current.by = "thumbs";
        event.currentTarget.setPointerCapture?.(event.pointerId);
        at.set(event.pointerId, [event.clientX, event.clientY]);
      },
      onPointerMove(event) {
        const was = at.get(event.pointerId);
        if (!was) return;
        hand.current.dx += (event.clientX - was[0]) * 2.1;
        hand.current.dy += (event.clientY - was[1]) * 1.7;
        at.set(event.pointerId, [event.clientX, event.clientY]);
      },
      onPointerUp: up,
      onPointerCancel: up,
    };
  }, [playing]);
  /** The stick starts wherever the thumb lands. */
  const stickProps = useMemo(() => {
    const push = (event) => {
      const { stick } = hand.current;
      const [dx, dy] = [event.clientX - stick.x, event.clientY - stick.y];
      const long = Math.hypot(dx, dy);
      const much = long < 7 ? 0 : Math.min(1, long / (REACH * 0.7));
      stick.push = { x: long ? (dx / long) * much : 0, z: long ? (dy / long) * much : 0, far: long > REACH * 0.92 };
      if (long > REACH) {
        stick.x += dx * (1 - REACH / long);
        stick.y += dy * (1 - REACH / long);
      }
      const out = Math.min(long, REACH) / (long || 1);
      knob.current.style.transform = `translate(${dx * out}px, ${dy * out}px)`;
    };
    const up = (event) => {
      if (hand.current.stick?.id !== event.pointerId) return;
      hand.current.stick = null;
      knob.current.style.transform = "";
    };
    return {
      onPointerDown(event) {
        event.preventDefault();
        if (!playing || hand.current.stick) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        hand.current.by = "thumbs";
        hand.current.stick = { id: event.pointerId, x: event.clientX, y: event.clientY };
        push(event);
      },
      onPointerMove: (event) => hand.current.stick?.id === event.pointerId && push(event),
      onPointerUp: up,
      onPointerCancel: up,
      onContextMenu: (event) => event.preventDefault(),
    };
  }, [playing]);
  /** A button under a thumb: "shoot", "aim", or the key it stands in for. */
  const padProps = (what) => {
    const up = (event) => {
      if (what === "shoot") {
        hand.current.fire = false;
        turnProps.onPointerUp(event);
      } else hand.current.keys.delete(what);
    };
    return {
      onPointerDown(event) {
        event.preventDefault();
        if (!playing) return;
        const h = hand.current;
        h.by = "thumbs";
        if (what === "shoot") {
          h.fire = true;
          h.press.tap = true;
          turnProps.onPointerDown(event);
        } else if (what === "aim") setAim(!h.aim);
        else {
          event.currentTarget.setPointerCapture?.(event.pointerId);
          h.keys.add(what);
          const press = PRESSES[what];
          if (press) [, h.press[press[0]]] = press;
        }
      },
      onPointerMove: what === "shoot" ? turnProps.onPointerMove : undefined,
      onPointerUp: up,
      onPointerCancel: up,
      onContextMenu: (event) => event.preventDefault(),
    };
  };
  return { read, after, letGo, hold, setAim, aiming, touching, knob, turnProps, stickProps, padProps };
}
