import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import MistedWindow from "@/components/sparetime/entrance/MistedWindow";
import CutFilter from "@/components/sparetime/room/CutFilter";
import { useMinute } from "@/hooks/useMinute";
import { dayPart } from "@/lib/day-part";
import { PICTURES, THINGS, drawCase, drawKey, machineOf, show } from "@/lib/entrance-machine";
import { WEATHER_MS } from "@/lib/entrance-scene";
import { journey } from "@/lib/entrance-journey";
import { COMING_BACK_MS } from "@/lib/entrance-transition";
import { keepEntrance, leftHome } from "@/lib/left-glass";
import { welcomeBack } from "@/lib/person";
import { sheetOf } from "@/lib/sheet";

const LipRadio = lazy(() => import("@/components/sparetime/entrance/LipRadio"));

/**
 * The entrance: Sparetime as a little wooden computer. Its misted window has the name written in it, the radio, the plant
 * and the mug stand on its lip, and on its front are a line cut into the wood and one key, which goes in. Once that's
 * pressed (`phase` waking) the page is kept as it is for home to carry on from (useComingIn), and the lamp beside the key
 * comes on; it blinks if home is slow to get ready (`buffer`). `returning` welcomes someone who has been here before, by
 * `name` if they gave one.
 */
export default function Entrance({ onEnter, phase = "idle", head = 0, reduceMotion = false, returning = false, name = "" }) {
  const { isInstalled } = useInstalledPrograms();
  const leaving = phase !== "idle";
  const moving = !reduceMotion && !leaving;
  const now = useMinute();
  const part = now ? dayPart(now) : null;
  const [size, setSize] = useState(null);
  const [out, setOut] = useState(null); // home as it was left, when stepping back out of it
  const stageRef = useRef(null);
  const behindRef = useRef(null);
  const sceneRef = useRef(null);
  const caseRef = useRef(null);
  const canvases = useRef({});
  const heard = useRef(null);
  const sway = useRef({ lean: 0, push: 0 });

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const measure = () => stage.clientWidth && stage.clientHeight && setSize((was) => (was?.w === stage.clientWidth && was.h === stage.clientHeight ? was : { w: stage.clientWidth, h: stage.clientHeight }));
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    measure();
    setOut((was) => was ?? leftHome());
    return () => observer.disconnect();
  }, []);

  const plan = useMemo(() => size && part && machineOf(size.w, size.h), [size, part]);
  const face = useMemo(() => (plan ? sheetOf(drawKey(plan, part)) : "none"), [plan, part]);
  useLayoutEffect(() => {
    if (!plan) return;
    const picture = drawCase(plan, part);
    show(caseRef.current, picture, (i) => picture.open[i] === 1);
  }, [plan, part]);

  // Stepping back out of home is coming in, backwards: the casing closes round the window again.
  useLayoutEffect(() => {
    if (!plan || !out) return undefined;
    const clear = () => setOut(null);
    if (reduceMotion || !stageRef.current.animate || out.w !== size.w || out.h !== size.h) {
      clear();
      return undefined;
    }
    behindRef.current.replaceChildren(out.element);
    const moves = journey({ ...out, element: stageRef.current, machine: plan, room: out.element }, { duration: COMING_BACK_MS, direction: "reverse" });
    moves[0].onfinish = clear;
    window.addEventListener("pointerdown", clear, true);
    window.addEventListener("keydown", clear, true);
    return () => {
      moves.forEach((move) => {
        move.onfinish = null;
        move.cancel();
      });
      window.removeEventListener("pointerdown", clear, true);
      window.removeEventListener("keydown", clear, true);
    };
  }, [plan, size, out, reduceMotion]);

  // What stands on the lip: the radio's dial and speaker, the steam, and the plant where it's been brushed.
  useLayoutEffect(() => {
    if (!plan) return undefined;
    let n = 0;
    const paint = () => {
      const { radio, mug, plant } = canvases.current;
      show(radio, PICTURES.radio(part, n, heard.current && { ...heard.current, level: moving ? Math.min(1, heard.current.level()) : 0.3 }));
      // Its steam shows dark against the mist, and light where the glass has been wiped.
      const glass = sceneRef.current?.glass;
      const behind = glass ? glass.fog[(plan.stand.base - 18 - plan.open.y) * glass.width + plan.stand.mug + 5 - plan.open.x] : 255;
      show(mug, PICTURES.mug(part, n, plan.small, behind > 70));
      show(plant, PICTURES.plant(part, Math.round(sway.current.lean)));
    };
    paint();
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (moving) {
        n += 1;
        const s = sway.current;
        s.push = (s.push - s.lean * 0.55) * 0.72;
        s.lean = Math.abs(s.lean) < 0.4 && Math.abs(s.push) < 0.4 ? 0 : s.lean + s.push;
      }
      paint();
    }, moving ? WEATHER_MS : 500);
    return () => clearInterval(timer);
  }, [plan, part, moving]);

  const come = () => {
    if (!leaving && !reduceMotion) keepEntrance(stageRef.current, plan, sceneRef.current?.glass);
    onEnter();
  };
  const [radioComes, setRadioComes] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setRadioComes(true), 300);
    return () => clearTimeout(timer);
  }, []);

  const place = ({ x, y, w, h }) => ({ position: "absolute", left: x * plan.scale, top: y * plan.scale, width: w * plan.scale, height: h * plan.scale });
  const thing = (id) => ({ x: plan.stand[id] - THINGS[id].x, y: plan.stand.base - THINGS[id].h, w: THINGS[id].w, h: THINGS[id].h });
  const brush = (event) => {
    if (!moving) return;
    sway.current.push += event.type === "pointerdown" ? 3 : Math.max(-3, Math.min(3, event.movementX * 0.35));
  };
  const lit = leaving && !(phase === "buffer" && head & 4);

  return (
    <main
      ref={stageRef}
      className="st-hand st-entrance"
      data-kind={plan ? (plan.small ? "small" : plan.short ? "short" : "wide") : undefined}
      data-tight={plan && plan.words.w < (plan.small ? 156 : 250) ? "true" : undefined}
      data-reduce-motion={String(reduceMotion)}
      data-leaving={leaving ? "true" : undefined}
      style={plan ? { "--u": plan.scale / 2 } : undefined}
    >
      <CutFilter u={(plan?.scale ?? 2) / 2} />
      <h1 className="sr-only">Sparetime</h1>
      {out ? <div ref={behindRef} aria-hidden="true" className="st-entrance-behind" /> : null}
      {plan ? (
        <div data-part="glass" style={{ ...place(plan.open), transformOrigin: "0 0" }}>
          <MistedWindow moving={moving} size={{ width: plan.open.w, height: plan.open.h, small: plan.small }} part={part} clear={Boolean(out) && !reduceMotion} sceneRef={sceneRef} />
        </div>
      ) : null}
      <div className="st-entrance-parts" data-ready={plan ? "true" : undefined}>
        <div data-part="case" style={plan ? { transformOrigin: `${(plan.open.x + plan.open.w / 2) * plan.scale}px ${(plan.open.y + plan.open.h / 2) * plan.scale}px` } : undefined}>
          <canvas ref={caseRef} aria-hidden="true" style={plan ? { width: plan.w * plan.scale, height: plan.h * plan.scale } : undefined} />
          <div className="st-entrance-line" style={plan ? place(plan.words) : undefined}>
            <p>{returning ? welcomeBack(name) : "A quiet little computer for spare moments."}</p>
          </div>
          {plan ? <i aria-hidden="true" className="st-entrance-lamp" data-lit={lit ? "true" : undefined} style={place({ x: plan.lamp.x - 2, y: plan.lamp.y - 2, w: 5, h: 5 })} /> : null}
          <button type="button" onClick={come} className="st-hand st-door-key" style={plan ? place(plan.key) : undefined}>
            <i aria-hidden="true" style={{ backgroundImage: face }} />
            <span className="st-cut">Come in</span>
          </button>
        </div>
        {plan ? Object.keys(THINGS).map((id) => (
          <canvas key={id} ref={(canvas) => { canvases.current[id] = canvas; }} data-part={id} aria-hidden="true" onPointerMove={id === "plant" ? brush : undefined} onPointerDown={id === "plant" ? brush : undefined} style={place(thing(id))} />
        )) : null}
        {plan && radioComes && isInstalled("radio") ? <Suspense fallback={null}><LipRadio heard={heard} style={place({ x: plan.stand.radio - 2, y: plan.stand.base - 28, w: 50, h: 29 })} /></Suspense> : null}
      </div>
      <p role="status" className="sr-only">{phase === "buffer" ? "Loading" : ""}</p>
    </main>
  );
}
