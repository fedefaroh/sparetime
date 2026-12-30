import { useEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { Unkept } from "@/components/sparetime/blackout/FuseBoard";
import Girder, { Plate } from "@/components/sparetime/roundhouse/Girder";
import { useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { useSize } from "@/hooks/use-size";
import { ARRIVE, DOORS, NAME, arriving, createFront } from "@/lib/roundhouse-front";
import { DOT } from "@/lib/roundhouse-shed";

const WAYS = {
  computer: ["Against the computer", "One fight. You choose who’s in it."],
  ladder: ["Five in a row", "All the others, one after another."],
  friend: ["Against a friend", "Two of you, on one keyboard."],
};
const IN = 950; // how long it takes to walk in, in ms

/** The yard outside, as a picture. The door you're looking at slides open, and `going` walks you through it. */
function Yard({ at, going, since, onOver, onHeld, onGo }) {
  const { tall } = useYard();
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const size = useSize(boxRef);
  const [w, h] = size ? [Math.ceil(size.width / DOT), Math.ceil(size.height / DOT)] : [0, 0];
  const front = useMemo(() => (w > 60 && h > 60 ? createFront(w, h, tall) : null), [w, h, tall]);
  const open = useRef([0, 0, 0]);
  const latest = useRef(at);
  useEffect(() => { latest.current = at; });

  useEffect(() => {
    if (!front) return undefined;
    const ctx = canvasRef.current.getContext("2d");
    let [frame, before, last] = [null, -1, ""];
    // Twenty times a second, like the shed inside.
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      since.current ??= now;
      const beat = Math.floor(now / 50);
      if (beat === before || document.hidden) return;
      before = beat;
      const t = (now - since.current) / 1000, on = arriving(t);
      open.current = DOORS.map(([id], i) => {
        const to = t >= ARRIVE.done && id === latest.current ? 1 : 0, is = open.current[i];
        return reduceMotion || Math.abs(to - is) < 0.03 ? to : is + (to - is) * 0.26;
      });
      const key = JSON.stringify(open.current);
      if (reduceMotion && key === last) return;
      last = key;
      front.paint({ ...on, open: open.current }, reduceMotion ? 0 : beat * 3).show(ctx);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [front, since, reduceMotion]);

  const door = front?.plan.doors.find(({ id }) => id === going);
  const into = door ? { transformOrigin: `${door.cx * DOT}px ${(door.arch.y + door.arch.h * 0.72) * DOT}px`, transform: "scale(5)" } : null;
  return (
    <div ref={boxRef} role="group" aria-label="Which way to fight" className="st-hall-picture">
      {front ? (
        <>
          <canvas ref={canvasRef} width={w} height={h} className="st-front-yard" style={{ width: w * DOT, height: h * DOT, ...into }} aria-hidden="true" />
          <div className="st-front-dark" data-on={going ? "true" : undefined} />
          {front.plan.doors.map(({ id, hit }, i) => (
            <button
              key={id} type="button" className="st-hand st-bay" aria-label={WAYS[id].join(". ")} aria-current={at === id ? "true" : undefined}
              style={{ left: hit.x * DOT, top: hit.y * DOT, width: hit.w * DOT, height: hit.h * DOT }}
              onClick={() => onGo(id)}
              onPointerEnter={(event) => event.pointerType === "mouse" && onOver(id)} onPointerLeave={() => onOver(null)} onFocus={() => onHeld(id)}
              onKeyDown={(event) => {
                const to = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
                if (!to) return;
                event.preventDefault();
                event.currentTarget.parentElement.querySelectorAll("button")[i + to]?.focus();
              }}
            />
          ))}
        </>
      ) : null}
    </div>
  );
}

/**
 * The way in: the shed at night, with a door for each way to fight. `mode` is the one you last went in by. With `opening` you arrive
 * in the dark and it lights up, unless you press something, which lights it all at once.
 */
export default function Front({ mode, runs, opening, onGo, onHow, onLeave }) {
  const { reduceMotion } = useSparetime();
  const [held, setHeld] = useState(mode);
  const [over, setOver] = useState(null);
  const [going, setGoing] = useState(null);
  const since = useRef(opening && !reduceMotion ? null : -1e6); // when you arrived
  const mainRef = useRef(null);
  const at = going ?? over ?? held;
  useEscape(onLeave);
  useEffect(() => mainRef.current?.focus({ preventScroll: true }), []);
  const latest = useRef(onGo);
  useEffect(() => { latest.current = onGo; });
  useEffect(() => {
    if (!going) return undefined;
    const timer = setTimeout(() => latest.current(going), reduceMotion ? 0 : IN);
    return () => clearTimeout(timer);
  }, [going, reduceMotion]);
  const light = () => { since.current = -1e6; };
  const go = (id) => {
    light();
    setHeld(id);
    setGoing((now) => now ?? id);
  };
  const [name, line] = WAYS[at];
  const done = at === "ladder" && runs ? ` You’ve done it ${runs === 1 ? "once" : `${runs} times`}.` : "";
  return (
    <section aria-label={NAME[0] + NAME.slice(1).toLowerCase()} className="st-hall" onPointerDown={light} onKeyDown={light}>
      <Yard at={at} going={going} since={since} onOver={(id) => !going && setOver(id)} onHeld={(id) => !going && setHeld(id)} onGo={go} />
      <Girder className="st-front-girder">
        <Plate label="Home" onClick={onLeave} />
        <Plate label="How to play" onClick={onHow} />
        <div role="status" className="st-well st-front-words"><b>{name}</b><p>{line}{done}</p><Unkept /></div>
        <Plate main mainRef={mainRef} label="Go in" onClick={() => go(at)} />
      </Girder>
    </section>
  );
}
