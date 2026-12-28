import { useEffect, useRef, useState } from "react";
import Keys from "@/components/sparetime/blackout/Keys";
import Panel from "@/components/sparetime/blackout/Panel";
import Choice from "@/components/sparetime/game/Choice";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { DARK } from "@/lib/blackout-rules";
import { LEVELS } from "@/lib/blackout-saved";
import { HIGH, PLACES, WIDE, drawValley, placeAt } from "@/lib/blackout-valley";

/** The way in: the valley from the hill, with a light on for every place that's been put right. `from` is the page to open on. */
export default function Front({ all, from = "front", onHard, onStart }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null);
  const [page, setPage] = useState(from);
  const [place, setPlace] = useState(() => (PLACES.find((one) => one.ready && !all.lit.includes(one.id)) ?? PLACES[0]).id); // the next one that's dark
  const [touching] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const night = page === "night";

  useEffect(() => {
    const context = canvasRef.current.getContext("2d");
    const lit = new Set(all.lit);
    let frame = null;
    let drawn = -1;
    const draw = (now) => {
      if (reduceMotion || now - drawn > 66) { // the stars and the clouds are in no hurry
        drawn = now;
        drawValley(context, { lit, at: night ? place : null, time: now / 1000, calm: reduceMotion });
      }
      if (!reduceMotion) frame = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [all.lit, night, place, reduceMotion]);

  const under = (event) => {
    if (!night) return null;
    const box = canvasRef.current.getBoundingClientRect();
    return placeAt(((event.clientX - box.left) / box.width) * WIDE, ((event.clientY - box.top) / box.height) * HIGH);
  };
  const chosen = PLACES.find((one) => one.id === place);
  const back = { label: "Back", onClick: () => setPage("front") };
  return (
    <div className="st-blackout">
      <div className="st-blackout-front">
        <canvas
          ref={canvasRef}
          width={WIDE}
          height={HIGH}
          role="img"
          aria-label={all.lit.length ? `The valley at night from the hill. The lights are on at ${PLACES.filter((one) => all.lit.includes(one.id)).map((one) => one.name.replace("The ", "the ")).join(" and ")}, and everywhere else is dark.` : "The valley at night from the hill, with every light out."}
          onClick={(event) => {
            const one = under(event);
            if (one) setPlace(one.id);
          }}
          onMouseMove={(event) => {
            event.currentTarget.style.cursor = under(event) ? "pointer" : "";
          }}
        />
        {page === "front" ? (
          <Panel title="Blackout">
            <p className="mt-1.5">The power’s off all over the valley, and there are people with guns making sure it stays off.</p>
            {[["night", "The Night", "Take it back, one place at a time."], ["morning", "Until Morning", "Keep the High Street’s lights on until six."]].map(([id, name, line]) => (
              <button key={id} type="button" onClick={() => setPage(id)} className="st-hand st-button st-blackout-way">
                <b>{name}</b>
                <span>{line}</span>
              </button>
            ))}
          </Panel>
        ) : null}
        {night ? (
          <Panel title="The Night" actions={[{ label: "Start", disabled: !chosen.ready, onClick: () => onStart("night", place) }, back]}>
            <ol className="st-blackout-places">
              {PLACES.map((one) => (
                <li key={one.id}>
                  <button type="button" aria-pressed={one.id === place} onClick={() => setPlace(one.id)} className="st-hand">
                    <b>{one.name}</b>
                    <span>{!one.ready ? "Not built yet" : all.lit.includes(one.id) ? "Lights on" : "Dark"}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="mt-2 min-h-[2.7em]">{chosen.what}</p>
            <div className="mt-4"><Choice label="How hard" options={LEVELS} value={all.hard} onChange={onHard} /></div>
          </Panel>
        ) : null}
        {page === "morning" ? (
          <Panel title="Until Morning" actions={[{ label: "Start", onClick: () => onStart("morning") }, back]}>
            <p className="mt-1.5">It’s midnight and the lights are on. Every hour more of them come for the switch behind you.</p>
            <p className="mt-2">If they pull it, everything goes dark. You have {DARK} seconds to put it back.</p>
            {all.mornings ? <p className="mt-2 text-[15px] text-[var(--st-ink-soft)]">You’ve seen {all.mornings === 1 ? "one morning" : `${all.mornings} mornings`} from here.</p> : null}
            <div className="mt-4"><Choice label="How hard" options={LEVELS} value={all.hard} onChange={onHard} /></div>
          </Panel>
        ) : null}
      </div>
      {page === "front" ? null : <Keys touching={touching} />}
    </div>
  );
}
