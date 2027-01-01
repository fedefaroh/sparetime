import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { carOf } from "@/lib/night-drive";
import { scaleFor } from "@/lib/night-drive-dashboard";
import { INTRO, createOpening, look, onTheWay } from "@/lib/night-drive-fork";
import { Light } from "@/lib/night-drive-light";
import { createShare, nextSize, workersFor } from "@/lib/night-drive-share";

const PIXELS = [900_000, 520_000, 330_000, 180_000, 105_000]; // about how many it's drawn with, whatever its size on screen
const ALONE = PIXELS.length - 1; // when there are no workers to share it
let settled = null; // where in the list this machine came to rest
const [DARK, GONE] = [13, 26]; // metres down the road when it starts to go dark, and when you're there

/** Makes the canvas the size of what's about to go on it. What's there already stays up until then. */
function sizedTo(canvas, { width, height }) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return canvas.getContext("2d");
}

/** The road splitting in front of you, painted, for a machine with nothing to draw the real place with. `side` is the way you're pointing at, and `going` the way you've chosen. */
export default function PaintedFork({ box: { width, height, stage, dots }, car, side, going, onThere }) {
  const { reduceMotion } = useSparetime();
  const state = useRef({ tick: 0, since: reduceMotion ? INTRO.done : 0, lean: 0, far: 0, pace: 0 });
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
      <div ref={veil} className="st-wheel-veil" />
    </>
  );
}

