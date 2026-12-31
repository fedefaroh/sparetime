import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MATS, matOf } from "@/lib/plot-land";
import { clamp, has, hold } from "@/lib/plot-rules";

const PRESSES = { Space: ["jump", true], KeyQ: ["shape", 1], KeyR: ["turn", true], KeyC: ["careful", true], KeyZ: ["undo", true], KeyF: ["use", true], KeyG: ["let", true], KeyX: ["fit", true], BracketRight: ["by", 1], BracketLeft: ["by", -1], Slash: ["laid", true], KeyV: ["laid", true] };
export const ONE_PRESS = ["jump", "shape", "turn", "careful", "undo", "use", "by", "slot", "laid", "pick", "let", "fit"];
/** The letters on the rail, and what each one opens. */
export const TABS = { KeyE: "pockets", KeyT: "goals", KeyH: "guide", KeyM: "map", KeyP: "settings" };
const REACH = 46; // how far a thumb goes before the stick comes along with it
const fresh = () => ({ keys: new Set(), press: {}, dig: false, lay: false, asLay: false, dx: 0, dy: 0, edgeX: 0, edgeY: 0, settled: false, was: null, free: true, turning: [0, 0], wheelAt: 0, stick: null });

/**
 * The hands in Plot: mouse and keys, keys alone, or two thumbs. `read(w, dt)` gives what they're doing now, in the shape the
 * rules take, and `after(left)` puts back single presses that no step has had yet. The mark in the middle is always what aims, and moving
 * the mouse turns you. When the browser won't give up the mouse, it carries on turning at the edges of the picture. `onOpen(what)` is for the letters on
 * the rail (`TABS`), and for Escape and losing the mouse, which open Settings.
 */
export function usePlotHands({ playing, fieldRef, speed, onOpen, onDid }) {
  const hand = useRef(null);
  hand.current ??= fresh();
  const knob = useRef(null);
  const latest = useRef({});
  const [touching, setTouching] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  useEffect(() => {
    latest.current = { speed, onOpen, onDid, touching };
  });

  const letGo = useCallback(() => {
    hand.current = fresh();
    if (knob.current) knob.current.style.transform = "";
  }, []);
  /** Asks for the mouse. The browser can say no, or say no for a second after Escape, so every click asks again until it's given. */
  const take = useCallback(async () => {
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
  const press = useCallback((code, back = false) => {
    if (TABS[code]) return latest.current.onOpen(TABS[code]);
    const h = hand.current;
    h.keys.add(code);
    const one = PRESSES[code];
    if (one) {
      h.press[one[0]] = back && one[0] === "shape" ? -1 : one[1];
      latest.current.onDid(one[0]);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const field = fieldRef.current;
    if (!playing || !field) return undefined;
    /** How far into the edge of the picture the mouse is, for when it can't go any further. Not until it's been in the middle, so coming in from the rail doesn't turn you. */
    const edge = (event) => {
      const box = field.getBoundingClientRect();
      const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
      const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      const into = (v, most) => (!inside ? 0 : v < most ? v / most - 1 : v > 1 - most ? (v - 1 + most) / most : 0);
      const h = hand.current;
      const [edgeX, edgeY] = [into(x, 0.12), -into(y, 0.08)];
      h.settled = inside && (h.settled || (!edgeX && !edgeY));
      Object.assign(h, h.settled ? { edgeX, edgeY } : { edgeX: 0, edgeY: 0 });
      return inside;
    };
    const on = {
      mousemove(event) {
        const h = hand.current;
        if (latest.current.touching) return;
        let [dx, dy] = [event.movementX, event.movementY];
        if (h.free) { // measured from where it was: not every browser says how far it's moved until it's given up the mouse
          const { was } = h;
          h.was = edge(event) ? [event.clientX, event.clientY] : null; // null once it's gone to the rail, or away
          if (!h.was || !was) return;
          [dx, dy] = [event.clientX - was[0], event.clientY - was[1]];
        }
        h.dx += clamp(dx, -260, 260);
        h.dy += clamp(dy, -260, 260);
      },
      mouseup(event) {
        const h = hand.current;
        if (latest.current.touching) return;
        if (event.button === 2 || (event.button === 0 && h.asLay)) Object.assign(h, { lay: false, asLay: false });
        else if (event.button === 0) h.dig = false;
      },
      keyup: (event) => hand.current.keys.delete(event.code),
    };
    const onKeyDown = (event) => {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      if (event.code === "Escape") {
        event.preventDefault(); // Escape stops for a moment, instead of closing the window
        event.stopPropagation();
        if (!event.repeat) latest.current.onOpen("settings");
        return;
      }
      // Tab still leaves the picture, and the buttons round it still work.
      if (event.code === "Tab" || ((event.code === "Space" || event.code === "Enter") && event.target.closest?.("button, a, input, select"))) return;
      event.preventDefault();
      if (event.repeat) return;
      setTouching(false);
      if (/^Digit[1-9]$/.test(event.code)) hand.current.press.slot = Number(event.code[5]) - 1;
      press(event.code, event.shiftKey);
    };
    const onMouseDown = (event) => {
      if (latest.current.touching) return;
      event.preventDefault();
      field.focus({ preventScroll: true });
      const h = hand.current;
      if (h.free) take();
      if (event.button === 2 || (event.button === 0 && event.ctrlKey)) { // Control and a click is a right-click on a Mac
        Object.assign(h, { lay: true, asLay: event.button === 0 });
        h.press.laid = true;
      } else if (event.button === 0) h.dig = true;
      else if (event.button === 1) h.press.pick = true;
    };
    const onWheel = (event) => {
      event.preventDefault();
      const h = hand.current;
      if (Math.abs(event.deltaY) < 8 || performance.now() - h.wheelAt < 110) return;
      h.wheelAt = performance.now();
      h.press.by = event.deltaY > 0 ? 1 : -1;
    };
    const onMenu = (event) => event.preventDefault();
    const onLeave = () => Object.assign(hand.current, { edgeX: 0, edgeY: 0, settled: false, was: null });
    const onLock = () => {
      if (document.pointerLockElement === field) Object.assign(hand.current, { free: false, edgeX: 0, edgeY: 0 });
      else if (!hand.current.free) latest.current.onOpen("settings");
    };
    for (const [name, does] of Object.entries(on)) window.addEventListener(name, does);
    window.addEventListener("keydown", onKeyDown, true);
    field.addEventListener("mousedown", onMouseDown);
    field.addEventListener("mouseleave", onLeave);
    field.addEventListener("wheel", onWheel, { passive: false });
    field.addEventListener("contextmenu", onMenu);
    document.addEventListener("pointerlockchange", onLock);
    return () => {
      for (const [name, does] of Object.entries(on)) window.removeEventListener(name, does);
      window.removeEventListener("keydown", onKeyDown, true);
      field.removeEventListener("mousedown", onMouseDown);
      field.removeEventListener("mouseleave", onLeave);
      field.removeEventListener("wheel", onWheel);
      field.removeEventListener("contextmenu", onMenu);
      document.removeEventListener("pointerlockchange", onLock);
      if (document.pointerLockElement === field) document.exitPointerLock();
    };
  }, [playing, fieldRef, take, press]);

  const read = useCallback((w, dt) => {
    const h = hand.current;
    const down = (code) => (h.keys.has(code) ? 1 : 0);
    const rate = 0.0021 * latest.current.speed;
    let dyaw = -h.dx * rate;
    let dpitch = -h.dy * rate;
    h.dx = h.dy = 0;
    if (h.free) {
      dyaw -= h.edgeX * 2.3 * dt;
      dpitch += h.edgeY * 1.3 * dt;
    }
    const want = [down("ArrowLeft") - down("ArrowRight"), down("ArrowUp") - down("ArrowDown")];
    h.turning = h.turning.map((v, i) => v + (want[i] * [2.4, 1.4][i] - v) * (1 - Math.exp(-dt * (want[i] ? 9 : 20))));
    dyaw += h.turning[0] * dt;
    dpitch += h.turning[1] * dt;
    const thumb = h.stick?.push;
    const doing = {
      mx: thumb ? thumb.x : down("KeyD") - down("KeyA"), my: thumb ? -thumb.z : down("KeyW") - down("KeyS"), dyaw, dpitch,
      run: down("ShiftLeft") || down("ShiftRight") || Boolean(thumb?.far), up: down("Space"), down: down("KeyC"), dig: h.dig || down("Enter"), lay: h.lay || down("Slash") || down("KeyV"),
      ...h.press,
    };
    if (doing.laid) doing.lay = true;
    if (doing.pick && w.look) { // what you're looking at, if you've got some
      const { id } = MATS[matOf(w.look.c)];
      if (has(w, id)) hold(w, id);
    }
    h.press = {};
    return doing;
  }, []);
  const after = useCallback((left) => {
    for (const one of ONE_PRESS) if (left[one] !== undefined) hand.current.press[one] ??= left[one];
  }, []);

  /** A thumb dragged across the picture, or away from Dig, turns you. */
  const turnProps = useMemo(() => {
    const at = new Map();
    const up = (event) => at.delete(event.pointerId);
    return {
      onPointerDown(event) {
        if (event.pointerType !== "touch" || !playing) return;
        setTouching(true);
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
        hand.current.stick = { id: event.pointerId, x: event.clientX, y: event.clientY };
        push(event);
      },
      onPointerMove: (event) => hand.current.stick?.id === event.pointerId && push(event),
      onPointerUp: up,
      onPointerCancel: up,
      onContextMenu: (event) => event.preventDefault(),
    };
  }, [playing]);
  /** A button under a thumb: "dig", "lay", or the key it stands in for. */
  const padProps = (what) => {
    const held = what === "dig" || what === "lay";
    const up = (event) => {
      if (held) {
        hand.current[what] = false;
        turnProps.onPointerUp(event);
      } else hand.current.keys.delete(what);
    };
    return {
      onPointerDown(event) {
        event.preventDefault();
        if (!playing) return;
        if (held) {
          hand.current[what] = true;
          if (what === "lay") hand.current.press.laid = true;
          turnProps.onPointerDown(event);
        } else {
          event.currentTarget.setPointerCapture?.(event.pointerId);
          press(what);
        }
      },
      onPointerMove: held ? turnProps.onPointerMove : undefined,
      onPointerUp: up,
      onPointerCancel: up,
      onContextMenu: (event) => event.preventDefault(),
    };
  };
  return { read, after, letGo, take, touching, knob, turnProps, stickProps, padProps };
}
