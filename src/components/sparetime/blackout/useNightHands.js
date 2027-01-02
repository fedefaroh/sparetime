import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { inHand } from "@/components/sparetime/game/usePad";
import { clamp, clear, eyes, fovOf, tallOf } from "@/lib/blackout-rules";
import { usesHere } from "@/lib/blackout-words";
import { holdPad, padInHand, pushOf, readPad } from "@/lib/gamepad";

const PRESSES = { KeyC: ["crouch", true], Space: ["jump", true], KeyQ: ["swap", true], Digit1: ["slot", 0], Digit2: ["slot", 1], KeyE: ["take", true], Enter: ["tap", true], KeyR: ["reload", true], KeyF: ["torch", true], KeyG: ["throw", true] };
const ON_PAD = { a: "jump", b: "crouch", y: "swap", lb: "throw", rb: "torch" }; // a controller's buttons that are one press each
const ONE_PRESS = ["tap", "jump", "crouch", "reload", "torch", "swap", "slot", "take", "throw"];
const REACH = 46; // how far a thumb goes before the stick comes along with it
const fresh = () => ({ keys: new Set(), press: {}, fire: false, aim: false, since: 0, dx: 0, dy: 0, edgeX: 0, edgeY: 0, turning: [0, 0], by: "mouse", asAim: false, wheelAt: 0, stick: null, pad: { ready: false, aims: false, uses: false, runs: false, full: 0 } });

/**
 * The hands on a night: mouse and keys, keys alone, a controller, or two thumbs. `read(w, dt)` gives what they're doing now, in the shape the rules
 * take, and `after(w, left)` puts back single presses that no step has had yet. `fieldRef` is the picture. `speed`
 * and `aim` are how quick it turns, and `by` how the right button aims. `onStop` is for P, Escape and losing the mouse, and `onTask` for T.
 * `grip` is how the browser is with the mouse: "held", "loose" until you click, or "never" if it won't give it.
 */
export function useNightHands({ playing, fieldRef, speed, aim, by, onStop, onTask }) {
  const hand = useRef(null);
  hand.current ??= fresh();
  const knob = useRef(null);
  const latest = useRef({});
  const [touching, setTouching] = useState(() => window.matchMedia("(pointer: coarse)").matches && !inHand());
  const [aiming, setAiming] = useState(false);
  const [grip, setGrip] = useState("loose");
  const gripped = useRef({ now: "loose", lost: -9e9, no: 0 }); // `no` is how many times running it's been refused
  const setGripped = useCallback((now) => {
    gripped.current.now = now;
    setGrip(now);
  }, []);
  useEffect(() => {
    latest.current = { speed, aim, by, onStop, onTask, touching };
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
  /** Asks for the mouse. The browser can say no, or say no for a second after Escape, so every click asks again until it's given. `early` is while you're still on your way out, when a no doesn't count. */
  const hold = useCallback(async (early = false) => {
    const field = fieldRef.current;
    if (!field?.requestPointerLock || latest.current.touching || inHand() || document.pointerLockElement === field) return;
    try {
      await field.requestPointerLock({ unadjustedMovement: true });
    } catch {
      try {
        await field.requestPointerLock();
      } catch {
        const g = gripped.current;
        if (early === true || performance.now() - g.lost < 2000) return; // it always says no just after Escape
        g.no += 1;
        if (g.no > 1) setGripped("never"); // so it turns at the edges of the picture instead
      }
    }
  }, [fieldRef, setGripped]);

  useEffect(() => {
    const field = fieldRef.current;
    if (!playing || !field) return undefined;
    // Held, or pressed on and off, or either: a trackpad can't hold one button and press the other.
    const aimDown = () => (hand.current.aim && latest.current.by !== "hold" ? setAim(false) : setAim(true, performance.now()));
    const aimUp = () => {
      const { aim: on, since } = hand.current;
      if (on && latest.current.by !== "press" && since > 0 && (latest.current.by === "hold" || performance.now() - since > 260)) setAim(false);
    };
    const on = {
      mousemove(event) {
        const h = hand.current;
        if (latest.current.touching) return;
        if (Math.abs(event.movementX) + Math.abs(event.movementY) > 2) h.by = "mouse";
        h.dx += clamp(event.movementX, -260, 260);
        h.dy += clamp(event.movementY, -260, 260);
        if (gripped.current.now !== "never") return;
        const box = field.getBoundingClientRect();
        const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
        const inside = x > -0.02 && x < 1.02 && y > -0.02 && y < 1.02;
        h.edgeX = !inside ? 0 : x < 0.12 ? x / 0.12 - 1 : x > 0.88 ? (x - 0.88) / 0.12 : 0;
        h.edgeY = !inside ? 0 : y < 0.08 ? 1 - y / 0.08 : y > 0.92 ? (0.92 - y) / 0.08 : 0;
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
      if (event.code === "KeyT") latest.current.onTask();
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
      if (document.pointerLockElement === field) {
        gripped.current.no = 0;
        setGripped("held");
      } else if (gripped.current.now === "held") {
        gripped.current.lost = performance.now();
        setGripped("loose");
        latest.current.onStop();
      }
    };
    if (document.pointerLockElement === field) setGripped("held"); // since you were in the shed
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
      if (document.pointerLockElement === field) {
        gripped.current.lost = performance.now();
        setGripped("loose");
        document.exitPointerLock();
      }
    };
  }, [playing, fieldRef, hold, setAim, setGripped]);

  // A controller's buttons, each as it goes down. Two of them want to know what's in front of you, so they wait for the next look.
  useEffect(() => {
    if (!playing) return undefined;
    return holdPad((button) => {
      const h = hand.current;
      if (button === "start") latest.current.onStop();
      else if (button === "l3") h.pad.runs = !h.pad.runs;
      else if (button === "rt") h.press.tap = true;
      else if (button === "lt" && latest.current.by === "press") setAim(!h.aim);
      else if (button === "x") h.pad.asks = true;
      else if (button === "up") h.pad.tells = true;
      else if (ON_PAD[button]) h.press[ON_PAD[button]] = true;
    });
  }, [playing, setAim]);
  /** What a controller's sticks and triggers are doing: { walk, turn, fire, aim, run, use }, or null if it isn't in anybody's hands. */
  const padNow = useCallback((w, dt) => {
    const held = inHand() ? padInHand() : null;
    if (!held) return null;
    const h = hand.current;
    const { pad } = h;
    const now = readPad(held);
    if (pad.asks) { // whatever's here, or the gun
      pad.asks = false;
      pad.uses = usesHere(w);
      h.press[pad.uses ? "take" : "reload"] = true;
    }
    if (pad.tells) { // what there is to do, and in the yard that's always the gun wall
      pad.tells = false;
      if (w.yard) h.press.take = true;
      else latest.current.onTask();
    }
    if (!now.down.has("x")) pad.uses = false;
    if (now.gas < 0.1) pad.ready = true; // one that was down already doesn't shoot
    const aims = latest.current.by === "press" ? h.aim : now.brake > 0.3;
    const walk = pushOf(now.stick);
    const turn = pushOf(now.look, 1.9);
    if (-walk[1] < 0.5 || aims || now.gas > 0.3) pad.runs = false;
    if (Math.abs(walk[0]) + Math.abs(walk[1]) + Math.abs(turn[0]) + Math.abs(turn[1]) + now.gas + now.brake > 0.05) h.by = "pad";
    pad.full = Math.abs(turn[0]) > 0.97 && !aims ? Math.min(1, pad.full + dt * 3) : 0; // held right over, it comes round quicker still
    return { walk, turn, fire: pad.ready && now.gas > 0.3, aim: aims, run: pad.runs, use: pad.uses, quick: 1 + pad.full * 0.5 };
  }, []);

  const read = useCallback((w, dt) => {
    const h = hand.current;
    const pad = padNow(w, dt);
    const aims = h.aim || Boolean(pad?.aim);
    if (pad && latest.current.touching) setTouching(false);
    const down = (code) => (h.keys.has(code) ? 1 : 0);
    // Bringing the sights up slows your hand by as much as it brings the street closer, so what's in the middle moves the same.
    const aimed = 0.55 * latest.current.aim * (Math.tan((fovOf({ ...w, aim: 1 }) * Math.PI) / 360) / Math.tan((25 * Math.PI) / 180));
    const rate = 0.0021 * latest.current.speed * (1 + (aimed - 1) * w.aim);
    let dyaw = -h.dx * rate;
    let dpitch = -h.dy * rate;
    h.dx = h.dy = 0;
    if (gripped.current.now === "never") {
      dyaw -= h.edgeX * 2.4 * dt;
      dpitch += h.edgeY * 1.1 * dt;
    }
    const want = [down("ArrowLeft") - down("ArrowRight"), down("ArrowUp") - down("ArrowDown")];
    const top = aims ? [0.9, 0.55] : [2.6, 1.3];
    h.turning = h.turning.map((v, i) => v + (want[i] * top[i] - v) * (1 - Math.exp(-dt * (want[i] ? 9 : 20))));
    dyaw += h.turning[0] * dt;
    dpitch += h.turning[1] * dt;
    if (pad) {
      const slow = 1 + (aimed - 1) * w.aim;
      dyaw -= pad.turn[0] * 3.1 * pad.quick * latest.current.speed * slow * dt;
      dpitch -= pad.turn[1] * 1.9 * latest.current.speed * slow * dt;
    }
    // Keys, thumbs and sticks can't be as fine as a mouse, so aiming goes to whoever's nearest the middle. A stick that's being pushed has more say than that.
    if (aims && h.by !== "mouse") {
      const [x, y, z] = eyes(w);
      let best = null;
      let close = h.by === "keys" ? 0.26 : h.by === "pad" ? 0.13 : 0.2;
      for (const e of w.crew) {
        if (e.dead || e.state === "gone") continue;
        const far = Math.hypot(e.x - x, e.z - z);
        const a = Math.atan2(-(e.x - x), -(e.z - z)) - w.yaw;
        const [oy, op] = [Math.atan2(Math.sin(a), Math.cos(a)), Math.atan2(tallOf(e) - 0.42 - y, far) - w.pitch];
        const off = Math.hypot(oy, op);
        if (off < close && far < 45 && clear(x, y, z, e.x, tallOf(e) - 0.35, e.z) && !(e.y && e.tall < 0.4)) {
          close = off;
          best = [oy, op];
        }
      }
      if (best) {
        const t = 1 - Math.exp(-dt * (h.by === "keys" ? 7 : h.by === "pad" ? 4 * (1 - 0.75 * Math.min(1, Math.hypot(...(pad?.turn ?? [0, 0])))) : 5));
        dyaw += best[0] * t;
        dpitch += best[1] * t;
      }
    }
    const thumb = h.stick?.push;
    const doing = {
      mx: thumb ? thumb.x : down("KeyD") - down("KeyA") || (pad?.walk[0] ?? 0), my: thumb ? -thumb.z : down("KeyW") - down("KeyS") || -(pad?.walk[1] ?? 0), dyaw, dpitch,
      fire: h.fire || down("Enter") || Boolean(pad?.fire), aim: aims, run: down("ShiftLeft") || down("ShiftRight") || Boolean(thumb?.far && !h.aim) || Boolean(pad?.run), use: down("KeyE") || Number(Boolean(pad?.use)), ...h.press,
    };
    h.press = {};
    return doing;
  }, [padNow]);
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
  return { read, after, letGo, hold, setAim, aiming, touching, grip, knob, turnProps, stickProps, padProps };
}
