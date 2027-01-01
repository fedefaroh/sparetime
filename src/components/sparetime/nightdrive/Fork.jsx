import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import PaintedFork from "@/components/sparetime/nightdrive/PaintedFork";
import { useFork } from "@/components/sparetime/nightdrive/useFork";
import { inHand } from "@/components/sparetime/nightdrive/usePad";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { padInHand, readPad } from "@/lib/gamepad";
import { carOf } from "@/lib/night-drive";
import { scaleFor } from "@/lib/night-drive-dashboard";
import { places } from "@/lib/night-drive-fork";
import { nextStep } from "@/lib/night-drive-share";
import { airOf } from "@/lib/night-drive-sky";
import { COMES, atRest, createCarAt, lookOn, stepCar } from "@/lib/night-drive-split";

const PIXELS = [900_000, 520_000, 330_000, 180_000]; // about how many it's drawn with, whatever its size on screen
const [COUNT, SLOW, EASY, STOPPED] = [90, 24, 17.5, 100]; // pictures between one look at how it's keeping up and the next, and ms between them that are too many, few enough to try for more, and that mean the page was put aside
let settled = 0; // where in the list this machine came to rest

/**
 * Where the road splits, as a real place with your car in it. `side` is the way you're pointing at, `going` the way you've chosen, `ways` what each is called ({ way, label }), and `hands`
 * a ref to { gas, brake, steer } for driving it yourself. `driven` is a ref that's true once you have. `onThere(way, canvas)` is told which way you went, with the last you saw of it, and `next` is the road to have ready after it.
 */
export default function Fork({ box, car, time, weather, arriving, side, going, ways, hands, driven, next, onReady, onSide, onGo, onThere }) {
  const { width: W, height: H, stage, dots } = box;
  const { reduceMotion } = useSparetime();
  const ref = useRef(null);
  const [plain, setPlain] = useState(settled);
  useEffect(() => { settled = plain; }, [plain]);
  const scale = scaleFor(...stage, PIXELS[plain], dots);
  const [width, height] = [Math.max(100, Math.ceil(W / scale)), Math.max(60, Math.ceil(H / scale))];
  const { world, failed } = useFork(width, height, car, next);
  const { tall } = carOf(car);
  const view = useMemo(() => lookOn(width, height, tall), [width, height, tall]);
  const air = useMemo(() => airOf(time, weather), [time, weather]);
  const [state] = useState(() => createCarAt(view, arriving && !reduceMotion));
  const [resting, setResting] = useState(!state.coming); // the signs can be pressed where they are in the picture
  const spent = useRef({ count: 0, sum: 0, at: null });
  const there = useRef(false);

  const draw = useCallback((part = 1) => {
    const canvas = ref.current;
    if (!canvas || !world || there.current) return;
    const context = canvas.getContext("2d");
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    const at = reduceMotion ? { ...state, lean: side, since: COMES.done } : state;
    context.drawImage(world.draw({ width, height, car, state: at, air, blink: reduceMotion || state.tick % 40 < 22 ? side : 0, still: reduceMotion, part }), 0, 0);
    const [now, taken] = [performance.now(), spent.current];
    const since = taken.at === null ? STOPPED : now - taken.at;
    taken.at = now;
    if (since >= STOPPED) return;
    taken.sum += since;
    taken.count += 1;
    if (taken.count < COUNT) return;
    taken.pace = nextStep({ ...taken.pace, step: plain }, taken.sum / COUNT, { slow: SLOW, easy: EASY, fewest: PIXELS.length - 1 });
    if (taken.pace.step !== plain) setPlain(taken.pace.step);
    Object.assign(taken, { count: 0, sum: 0 });
  }, [world, width, height, car, state, air, side, plain, reduceMotion]);
  // The car stands where the picture's shape puts it.
  useLayoutEffect(() => { if (atRest(state, view) && !state.coming) state.z = view.carAt; }, [state, view]);
  // Kept still, it's already there, even when that's only found out on the way.
  useLayoutEffect(() => {
    if (!reduceMotion) return;
    Object.assign(state, createCarAt(view, false));
    setResting(true);
  }, [reduceMotion, state, view]);
  useLayoutEffect(() => { draw(); }, [draw]);
  useEffect(() => { if (world || failed) onReady(!failed); }, [world, failed, onReady]);
  useGameLoop({
    running: Boolean(world) && !reduceMotion,
    onStep: () => {
      if (there.current) return;
      const held = inHand() && padInHand() ? readPad(padInHand()) : null;
      const now = { ...hands.current };
      if (held && (held.gas > 0.1 || held.brake > 0.1 || state.driven)) Object.assign(now, { gas: held.gas, brake: held.brake, steer: held.move[0] });
      const way = stepCar(state, view, now, side, going);
      driven.current = state.driven;
      const still = atRest(state, view);
      if (still !== resting) setResting(still);
      if (!way) return;
      draw();
      there.current = true;
      onThere(way, ref.current);
    },
    onDraw: draw,
  });

  if (failed) return <><PaintedFork box={box} car={car} side={side} going={going} onThere={() => onThere(going, null)} /><Signs {...{ view, scale, W, H, ways, onSide, onGo }} /></>;
  return (
    <>
      <canvas ref={ref} aria-hidden="true" style={{ width: width * scale, height: height * scale }} />
      {resting && !going ? <Signs {...{ view, scale, W, H, ways, onSide, onGo }} /> : null}
    </>
  );
}

/** The signs themselves, each with the road under it, to press. */
function Signs({ view, scale, W, H, ways, onSide, onGo }) {
  return places(view).map(({ way, x, y, w, h }) => {
    const [from, to] = [Math.max(0, x * scale), Math.min(W, (x + w) * scale)];
    return <button key={way} type="button" tabIndex={-1} aria-label={ways.find((each) => each.way === way).label} onClick={() => onGo(way)} onPointerEnter={(event) => event.pointerType === "mouse" && onSide(way)} onPointerLeave={(event) => event.pointerType === "mouse" && onSide(0)} className="st-hand" style={{ left: from, top: y * scale, width: to - from, height: Math.min(H - y * scale, h * scale) }} />;
  });
}
