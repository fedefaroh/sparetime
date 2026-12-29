import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { Light } from "@/lib/night-drive-light";
import { HIGH, WIDE, drawGround, sportAt } from "@/lib/sports-ground-map";

const EVERY = 3; // sixtieths between one picture and the next, which is plenty from up here

/** The front of the Sports Ground: the whole place from the hill. Press where you want to play, or the clubhouse for The Cup. `sports` is [{ id, name, line }], and `cup` a line about how the week stands. */
export default function Ground({ sports, cup, onChoose }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null);
  const tick = useRef(60);
  const [over, setOver] = useState(null); // what's under the pointer, or has the focus
  const picture = useMemo(() => new Light(WIDE, HIGH), []);
  const lit = over ?? sports[0].id;
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    drawGround(picture, lit, tick.current);
    picture.show(context);
  }, [picture, lit]);
  useEffect(draw, [draw]);
  useGameLoop({ running: !reduceMotion, onStep: () => { tick.current += 1; }, onDraw: () => {
    if (tick.current % EVERY === 0) draw();
  } });
  const under = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    return sportAt(((event.clientX - box.left) / box.width) * WIDE, ((event.clientY - box.top) / box.height) * HIGH);
  };
  const leave = () => setOver(null);
  return (
    <section aria-label="The ground" className="st-sport st-sport-ground">
      <canvas
        ref={canvasRef}
        width={WIDE}
        height={HIGH}
        role="img"
        aria-label="The sports ground in the evening, from the hill above it. There’s soccer on the pitch, with the running track round it, basketball on the court in front, baseball beside it on a field cut out of the hay, football on the field beside it, and golf up behind the clubhouse. The clubhouse has its windows lit, and The Cup is in there."
        onPointerMove={(event) => event.pointerType === "mouse" && setOver(under(event))}
        onPointerLeave={leave}
        onClick={(event) => {
          const id = under(event);
          if (id) onChoose(id);
        }}
        className={`st-sport-map ${over ? "cursor-pointer" : ""}`}
      />
      <div className="st-sport-places">
        {[{ id: "cup", name: "The Cup", line: cup }, ...sports].map(({ id, name, line }) => (
          <button key={id} type="button" onClick={() => onChoose(id)} onPointerEnter={() => setOver(id)} onPointerLeave={leave} onFocus={() => setOver(id)} onBlur={leave} className={`st-hand st-sport-place ${id === "cup" ? "st-sport-place-cup" : ""} ${over === id ? "st-on" : ""}`}>
            <span className="block font-display text-[1.375rem] leading-tight">{name}</span>
            <span className="mt-1 block text-[15px]">{line}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
