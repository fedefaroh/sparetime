import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useAround } from "@/components/sparetime/nightdrive/useAround";
import { inHand } from "@/components/sparetime/nightdrive/usePad";
import Wheel from "@/components/sparetime/nightdrive/Wheel";
import { useRadioKey } from "@/components/sparetime/nightdrive/useRadioKey";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { carOf } from "@/lib/night-drive";
import { scaleFor } from "@/lib/night-drive-dashboard";
import { INTRO, createOpening, look, onTheWay, places } from "@/lib/night-drive-fork";
import { WITH_FRIENDS } from "@/lib/night-drive-friends";
import { Light } from "@/lib/night-drive-light";
import { leftWords } from "@/lib/night-drive-nights";
import { createShare, nextSize, workersFor } from "@/lib/night-drive-share";
import { wayId } from "@/lib/night-drive-table";
import { planClose } from "@/lib/program-history";
import { isRegisteredProgram } from "@/lib/program-registry";

const PIXELS = [900_000, 520_000, 330_000, 180_000, 105_000]; // about how many it's drawn with, whatever its size on screen
const ALONE = PIXELS.length - 1; // when there are no workers to share it
let settled = null; // where in the list this machine came to rest
const [DARK, GONE] = [13, 26]; // metres down the road when it starts to go dark, and when you're there
// The two ways the road goes: [which side, mode, name, what it is].
const WAYS = [[-1, "job", "Night Shift", "Twelve jobs to do before morning."], [1, "free", "Just Drive", "No clock. Go wherever you like."]];

/** Makes the canvas the size of what's about to go on it. What's there already stays up until then. */
function sizedTo(canvas, { width, height }) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return canvas.getContext("2d");
}

/** The road splitting in front of you. `side` is the way you're pointing at, `going` the way you've chosen, and `state` what's moving, which outlives a change of size. */
function Fork({ box: { width, height, stage, dots }, car, side, going, state, onSide, onGo, onThere }) {
  const { reduceMotion } = useSparetime();
  const ref = useRef(null);
  const veil = useRef(null);
  const helpers = typeof navigator === "undefined" ? 0 : workersFor(navigator.hardwareConcurrency ?? 2);
  const [plain, setPlain] = useState(() => settled ?? (helpers ? (helpers < 4 ? 1 : 0) : ALONE));
  useEffect(() => { settled = plain; }, [plain]);
  const scale = scaleFor(...stage, PIXELS[plain], dots);
  const [w, h] = [Math.max(100, Math.ceil(width / scale)), Math.max(60, Math.ceil(height / scale))];
  const view = useMemo(() => look(w, h, carOf(car).tall), [w, h, car]);
  // It's shared out between workers where there are any. Drawn here it's coarser: on a machine without them, and for the moment before theirs is ready.
  const share = useRef(null);
  const here = useRef(null);
  useEffect(() => {
    const made = createShare(helpers, {
      steady: true,
      spill: 0,
      onPicture: (strips, size) => {
        if (!ref.current) return;
        const context = sizedTo(ref.current, size);
        for (const { from, to, pixels } of strips) context.putImageData(new ImageData(new Uint8ClampedArray(pixels), to - from, size.height), from, 0);
      },
      onPace: (pace) => setPlain((step) => nextSize(PIXELS, step, pace)),
      onFail: () => {
        share.current = null;
        setPlain(ALONE);
      },
    });
    share.current = made;
    return () => {
      share.current = null;
      made?.close();
    };
  }, [helpers]);
  const begun = useRef(false);

  const draw = useCallback((atOnce = false) => {
    const sceneNow = () => {
      const now = state.current;
      const lean = reduceMotion ? side : now.lean;
      const at = now.far ? onTheWay(view, going, now.far) : { yaw: lean * 0.05 };
      return { car, since: now.since, side: lean, pose: { ...at, tick: now.tick, still: reduceMotion, lamps: now.since > INTRO.lamps ? 1 : 0, braking: !going, blink: reduceMotion || now.tick % 40 < 22 ? side : 0 } };
    };
    veil.current.style.opacity = Math.max(0, (state.current.far - DARK) / (GONE - DARK));
    if (share.current && !atOnce) {
      share.current.draw(() => ({ width: w, height: h, scene: { opening: sceneNow() } }));
      return;
    }
    const by = scaleFor(...stage, PIXELS[ALONE], dots);
    const size = { width: Math.max(100, Math.ceil(width / by)), height: Math.max(60, Math.ceil(height / by)) };
    if (here.current?.picture.width !== size.width || here.current.picture.height !== size.height) here.current = { picture: new Light(size.width, size.height), opening: here.current?.opening ?? createOpening() };
    here.current.opening.draw(here.current.picture, sceneNow());
    here.current.picture.show(sizedTo(ref.current, size));
  }, [w, h, view, car, side, going, state, reduceMotion, width, height, stage, dots]);
  useLayoutEffect(() => {
    draw(!begun.current);
    begun.current = true;
  }, [draw]);
  useEffect(() => {
    if (helpers) return undefined;
    let waiting = setTimeout(function ready() { if (here.current?.opening.ahead()) waiting = setTimeout(ready, 45); }, 30);
    return () => clearTimeout(waiting);
  }, [helpers, w, h, view]);
  useGameLoop({
    running: !reduceMotion,
    onStep: () => {
      const now = state.current;
      now.tick += 1;
      now.since += 1;
      now.lean = Math.abs(now.lean - side) < 0.02 ? side : now.lean + (side - now.lean) * 0.13;
      if (!going || now.far > GONE) return;
      now.pace += 0.006;
      now.far += now.pace;
      if (now.far > GONE) onThere();
    },
    onDraw: () => draw(),
  });
  return (
    <>
      <canvas ref={ref} aria-hidden="true" style={{ width: w * scale, height: h * scale }} />
      {places(view).map(({ way, x, y, w: wide, h: high }) => {
        const [, , name, about] = WAYS.find(([each]) => each === way);
        const [from, to] = [Math.max(0, x * scale), Math.min(width, (x + wide) * scale)];
        return <button key={way} type="button" tabIndex={-1} aria-label={`${name}. ${about}`} onClick={() => onGo(way)} onPointerEnter={(event) => event.pointerType === "mouse" && onSide(way)} onPointerLeave={(event) => event.pointerType === "mouse" && onSide(0)} className="st-hand" style={{ left: from, top: y * scale, width: to - from, height: Math.min(height - y * scale, high * scale) }} />;
      })}
      <div ref={veil} className="st-wheel-veil" />
    </>
  );
}

/**
 * The front of Night Drive: the road splits, and you choose which way tonight goes. `road` and `car` are the ones you last chose, or your own, `left` the drive
 * you left part of the way round, or null, and `unkept` whether the browser won't save. `arriving` starts it in the dark, as the program opens.
 */
export default function Front({ road, car, left, unkept, arriving, onChoose, onCarryOn, onClose }) {
  // The road you left is made ready to carry on along, once the lights have come up and there's nothing moving to hold up.
  const [settled, setSettled] = useState(!arriving);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), (INTRO.done / 60) * 1000 + 300);
    return () => clearTimeout(timer);
  }, []);
  useAround(settled ? (left ? wayId(left) : road) : "");
  const { reduceMotion } = useSparetime();
  const router = useRouter();
  const radio = useRadioKey();
  const [side, setSide] = useState(0);
  const [going, setGoing] = useState(0);
  const state = useRef({ tick: 0, since: arriving && !reduceMotion ? 0 : INTRO.done, lean: 0, far: 0, pace: 0 });
  const point = (way) => !going && setSide(way);
  const arrive = () => { state.current.since = Math.max(state.current.since, INTRO.done); };
  const go = (way) => {
    if (going) return;
    arrive();
    setSide(way);
    const mode = WAYS.find(([each]) => each === way)[1];
    if (reduceMotion) onChoose(mode);
    else setGoing(way);
  };
  const back = planClose(router.state.location.state, isRegisteredProgram).origin?.kind === "program" ? "Back" : "Home";
  const pointing = (way) => ({ onPointerEnter: (event) => event.pointerType === "mouse" && point(way), onPointerLeave: (event) => event.pointerType === "mouse" && point(0), onFocus: (event) => (inHand() || event.currentTarget.matches(":focus-visible")) && point(way), onBlur: () => point(0) });
  const home = { id: "home", label: back === "Home" ? "Close Night Drive, back to Home" : "Close Night Drive, back to where you were", words: back, onClick: onClose };
  const ways = WAYS.map(([way, mode, name]) => ({ id: mode, label: name, share: 1.5, on: side === way, onClick: () => go(way), more: pointing(way) }));
  const more = [
    ...(left ? [{ id: "left", label: "Carry on", share: 1.5, onClick: onCarryOn }] : []),
    ...(WITH_FRIENDS ? [{ id: "friends", label: "With Friends", share: 1.5, onClick: () => onChoose("friends") }] : []),
    ...(radio ? [radio] : []),
  ];
  const chosen = WAYS.find(([way]) => way === side);
  const line = chosen ? <><b>{chosen[2]}.</b> {chosen[3]}</> : unkept ? "This browser isn’t letting Sparetime save. You can still drive." : left ? leftWords(left, true) : "Which way tonight?";
  return (
    <Wheel
      heading="Night Drive"
      rows={(width) => (width >= 640 || !more.length ? [[home, ...more, ...ways]] : [ways, [home, ...more]])}
      line={line}
      onEscape={onClose}
      onPointerDown={arrive}
      onKeyDown={(event) => {
        arrive();
        const way = { ArrowLeft: "job", ArrowRight: "free" }[event.key];
        if (way) event.currentTarget.querySelector(`[data-key="${way}"]`)?.focus();
      }}
    >
      {(box) => <Fork box={box} car={car} side={side} going={going} state={state} onSide={point} onGo={go} onThere={() => onChoose(WAYS.find(([way]) => way === going)[1])} />}
    </Wheel>
  );
}
