import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import ClockDock from "@/components/sparetime/ClockDock";
import RadioDock from "@/components/sparetime/RadioDock";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import CutFilter from "@/components/sparetime/room/CutFilter";
import { RoomScale } from "@/components/sparetime/room/RoomScale";
import { useWholeScreen } from "@/components/sparetime/room/WholeScreen";
import Cut from "@/components/sparetime/home/Cut";
import { useMinute } from "@/hooks/useMinute";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { useSaves } from "@/hooks/useSaves";
import { shortTime, weekdayDate } from "@/lib/clock-format";
import { dayPart } from "@/lib/day-part";
import { FRAME_MS } from "@/lib/home-scene";
import { BELL, PLINTH } from "@/lib/joinery";
import { PixelBuffer } from "@/lib/pixel-buffer";
import { planClose } from "@/lib/program-history";
import { isRegisteredProgram } from "@/lib/program-registry";
import { sheetOf } from "@/lib/sheet";
import { acceptWindowAction } from "@/lib/window-geometry";
import { HOUR, lay } from "@/lib/wood";

const KEY = { w: 220, h: 40 }; // the piece of wood every key in a room is cut from
const Words = ({ children }) => (children ? <span className="st-room-word"><Cut>{children}</Cut></span> : null);
const typing = () => document.activeElement?.matches("input, textarea") === true;

/**
 * A program that is a room of its own, as Home is: the App Store and Settings. The room is one picture in the light of the
 * hour (`planOf(width, height)`, then `draw(plan, part)`), and `children({ plan, place, part })` lays its buttons and words
 * exactly on it. The beam holds the way back and the time, and the board it stands on holds the radio and a timer while either
 * is on, or `says` (words, or what gives them for the plan) if there's something to say. `bell` going up rings whatever rings. With reduced motion nothing moves by itself.
 *
 * It can also be one screen of a program: `heading` is that screen's name and `goesTo` where its way back leads. `hour` is
 * for a room that's always in the same light. With `foot` false it has no bottom rail, and the program puts those things somewhere of its own.
 * One that's for writing gets `shrinks`: when a keyboard comes up on the screen it's made again in what's left, so the line being written can be seen. `onStep(plan)` gives what the way back and
 * Escape do first, or nothing when they leave.
 */
export default function Room({ programId, title, planOf, draw, bell = 0, still = false, says, heading = title, goesTo = null, hour = null, foot = true, shrinks = false, onStep = null, onClose, children }) {
  useWholeScreen();
  const { reduceMotion } = useSparetime();
  const saves = useSaves();
  const now = useMinute();
  const router = useRouter();
  const openFrom = useOpenFrom(programId);
  const part = now ? hour ?? dayPart(now) : null;
  const [size, setSize] = useState(null);
  const stageRef = useRef(null);
  const artRef = useRef(null);
  const titleRef = useRef(null);
  const lastClose = useRef(null);
  const live = useRef({ frame: 0, look: null, bell: 0 });
  const quiet = reduceMotion || still;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const measure = () => {
      const [w, h] = [stage.clientWidth, stage.clientHeight];
      if (!w || !h) return;
      setSize((was) => {
        // A keyboard on the screen covers the room. It doesn't make it smaller.
        if (was && was.w === w && (was.h === h || (!shrinks && h < was.h && typing()))) return was;
        return { w, h };
      });
      if (typing()) document.activeElement.scrollIntoView({ block: "nearest" });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    measure();
    return () => observer.disconnect();
  }, [shrinks]);

  const plan = useMemo(() => size && planOf(size.w, size.h), [size, planOf]);
  const room = useMemo(() => (plan && part ? draw(plan, part) : null), [plan, part, draw]);
  const wood = useMemo(() => {
    if (!part || !size) return "none";
    const piece = new PixelBuffer(KEY.w, KEY.h);
    lay(piece, 0, 0, KEY.w, KEY.h, Math.min(236, HOUR[part].lip + 10), 131, { strength: 0.6 });
    return sheetOf(piece);
  }, [part, size]);

  useEffect(() => {
    if (bell) live.current.bell = BELL;
  }, [bell]);

  // The living picture. Nothing is drawn while the page is hidden.
  useLayoutEffect(() => {
    const canvas = artRef.current;
    const context = room ? canvas.getContext("2d") : null;
    if (!context) return undefined;
    canvas.width = room.width;
    canvas.height = room.height;
    const image = context.createImageData(room.width, room.height);
    const target = new Uint32Array(image.data.buffer);
    const state = live.current;
    const paint = () => {
      room.frame(target, state.frame, { still: quiet, look: state.look, bell: state.bell });
      context.putImageData(image, 0, 0);
    };
    paint();
    if (quiet || room.steady) return undefined;
    const timer = setInterval(() => {
      if (document.hidden) return;
      state.frame += 1;
      state.bell = Math.max(0, state.bell - 1);
      paint();
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [room, quiet]);

  // Opening it moves focus to its name, unless something in it has it. If what had the focus goes, the name takes it.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage.contains(document.activeElement)) titleRef.current.focus({ preventScroll: true });
    const observer = new MutationObserver(() => {
      if (stage.isConnected && document.activeElement === document.body) titleRef.current?.focus({ preventScroll: true });
    });
    observer.observe(stage, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const step = (plan && onStep?.(plan)) || null; // what the way back does first

  const close = () => {
    const at = performance.now();
    if (!step && !acceptWindowAction(lastClose.current, at)) return;
    lastClose.current = at;
    (step ?? onClose)();
  };
  const place = ({ x, y, w, h }) => ({ position: "absolute", left: x * plan.scale, top: y * plan.scale, width: w * plan.scale, height: h * plan.scale });
  const look = (event) => {
    if (!plan || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    live.current.look = { x: (event.clientX - box.left) / plan.scale, y: (event.clientY - box.top) / plan.scale };
  };
  // Opened from another program, the key goes back to it.
  const back = goesTo ? "Back" : room && planClose(router.state.location.state, isRegisteredProgram).origin?.kind === "program" ? "Back" : "Home";
  const u = (plan?.scale ?? 2) / 2;

  return (
    <div
      ref={stageRef}
      data-sparetime-program-window
      data-window-program={title}
      data-reduce-motion={String(quiet)}
      className="st-room-stage"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || event.repeat || event.nativeEvent.isComposing) return;
        event.preventDefault();
        close();
      }}
    >
      <CutFilter u={u} />
      <h1 ref={titleRef} tabIndex={-1} className="sr-only">{heading}</h1>
      <div
        className="st-home-room st-own-room"
        data-kind={plan?.kind}
        data-reduce-motion={quiet ? "true" : undefined}
        onPointerMove={look}
        onPointerLeave={() => { live.current.look = null; }}
        style={plan ? { "--u": u, "--wood": wood, "--wood-size": `${KEY.w * plan.scale}px ${KEY.h * plan.scale}px`, width: size.w, height: plan.h * plan.scale - size.h > 4 ? plan.h * plan.scale : size.h } : undefined}
      >
        <canvas ref={artRef} aria-hidden="true" style={plan ? { width: plan.w * plan.scale, height: plan.h * plan.scale } : undefined} />
        {room ? (
          <>
            <button type="button" onClick={close} aria-label={step ? "Back" : goesTo ? `Back to ${goesTo}` : back === "Home" ? `Close ${title}, back to Home` : `Close ${title}, back to where you were`} className="st-hand st-room-back" style={place(room.back)}>
              {room.back.w < 30 ? <i aria-hidden="true" /> : <Cut>{step ? "Back" : back}</Cut>}
            </button>
            {room.display ? (
              <p className="st-room-now" style={place(room.display)}>
                {plan.wide ? <span aria-hidden="true">{now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span> : null}
                <span className="sr-only">{`${weekdayDate(now)}, `}</span>
                <b>{shortTime(now)}</b>
              </p>
            ) : <p className="sr-only">{`${weekdayDate(now)}, ${shortTime(now)}`}</p>}
            <RoomScale.Provider value={plan.scale}>{children({ plan, place, room, part })}</RoomScale.Provider>
            {foot ? <div className="st-room-says st-room-foot" style={place({ x: 10, y: plan.h - PLINTH + 1, w: plan.w - 20, h: PLINTH - 2 })}>
              <RadioDock />
              <ClockDock onOpen={() => openFrom("clock", { focus: null }, { view: "timers" })} rest={<Words>{saves === false ? "This browser isn’t keeping your work" : typeof says === "function" ? says(plan) : says}</Words>} />
            </div> : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
