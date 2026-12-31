import { useEffect, useRef, useState } from "react";
import Wood from "@/components/sparetime/plot/Wood";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { newPlot } from "@/lib/plot-rules";
import { createScenes } from "@/lib/plot-scenes";
import { plotSound } from "@/lib/plot-sound";
import { waysIn } from "@/lib/plot-words";

/**
 * The way in: the land itself, and three ways to have it. Pointing at one shows what it's like, and the picture answers the pointer
 * and a press. A finger can't point, so there the first press shows one and the second goes in.
 */
export default function Front({ saved, last, onStart, onLeave }) {
  const { reduceMotion } = useSparetime();
  const { tall } = useYard();
  const [way, setWay] = useState(last);
  const [fingers, setFingers] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const [[w, scenes]] = useState(() => {
    const land = Object.assign(newPlot(saved.plot ?? undefined, 1), { day: 0, seed: 1, hour: 9 }); // a copy, so nothing here touches what's been built
    return [land, createScenes(land)];
  });
  const hostRef = useRef(null);
  const now = useRef({ way, aim: null, presses: [] });
  const touched = useRef(false);
  useEffect(() => {
    now.current.way = way;
  }, [way]);
  useEscape(onLeave);
  useEffect(() => {
    let gone = false;
    let made = null;
    let frame = null;
    const canvas = document.createElement("canvas");
    hostRef.current.append(canvas);
    let before = null;
    const tick = (time) => {
      const dt = Math.min(0.05, before === null ? 0.016 : (time - before) / 1000);
      before = time;
      frame = requestAnimationFrame(tick);
      if (document.hidden) return;
      const { way: to, aim, presses } = now.current;
      scenes.show(to, reduceMotion);
      for (const [x, y] of presses.splice(0)) scenes.press(made.toward(x, y));
      scenes.tick(dt, aim, aim && made.toward(...aim));
      for (const event of scenes.seen.splice(0)) {
        made.took(event, w);
        if (!["pound", "chip"].includes(event.type)) plotSound(event);
      }
      w.time += dt;
      made.draw(w, dt, reduceMotion, scenes.seat);
    };
    import("@/lib/plot-view").then(({ createView }) => {
      if (gone) return;
      made = createView(canvas, w);
      frame = requestAnimationFrame(tick);
    }).catch(() => {}); // the keys still work, and the plot itself says so if it can't be drawn
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      made?.dispose();
      canvas.remove();
    };
  }, [w, scenes, reduceMotion]);
  const aimOf = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2];
  };
  const pictureProps = {
    onPointerMove: (event) => { now.current.aim = aimOf(event); },
    onPointerLeave: () => { now.current.aim = null; },
    onPointerDown: (event) => {
      now.current.aim = aimOf(event);
      now.current.presses.push(now.current.aim);
    },
    onPointerUp: (event) => {
      if (event.pointerType === "touch") now.current.aim = null;
    },
  };
  return (
    <div className="st-plot-room">
      <div ref={hostRef} {...pictureProps} className="st-plot-picture" />
      <Wood className={`st-plot-gate ${tall ? "st-plot-gate-tall" : ""}`}>
        <h2>Plot</h2>
        <div className="st-plot-ways" role="group" aria-label="Ways to play">
          {waysIn(saved).map(({ id, name, says }) => (
            <button
              key={id}
              type="button"
              autoFocus={id === last}
              data-on={id === way ? "true" : undefined}
              onPointerDown={(event) => {
                touched.current = event.pointerType === "touch" && id !== way;
                if (event.pointerType === "touch") setFingers(true);
              }}
              onPointerEnter={(event) => event.pointerType !== "touch" && setWay(id)}
              onFocus={() => !touched.current && setWay(id)}
              onClick={() => {
                const only = touched.current;
                touched.current = false;
                if (only) setWay(id);
                else onStart(id);
              }}
              className="st-hand st-fuse"
            >
              <span><b>{name}</b>{fingers && id === way ? "Press again to go in" : says}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={onLeave} className="st-hand st-fuse st-plot-leave"><span>Leave</span></button>
      </Wood>
    </div>
  );
}
