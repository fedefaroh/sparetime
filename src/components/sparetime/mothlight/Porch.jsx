import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import { lampSound } from "@/lib/game-sounds";
import { createPorch } from "@/lib/moth-porch";
import { ENDLESS, NIGHTS } from "@/lib/mothlight-nights";
import { lockedBy, recordLine } from "@/lib/mothlight-records";

const ROUTES = [...NIGHTS, { id: ENDLESS, name: "Until morning", about: "The lights never end. How far can you go?" }];
const lower = (name) => name[0].toLowerCase() + name.slice(1);
/** How a night's lantern burns: shuttered until it opens, low until it's flown, and with rays once every light of it was bright. */
function flameOf(records, id) {
  if (lockedBy(records, id)) return { flame: 0 };
  const { lights, bright, finished } = records[id];
  return id !== ENDLESS && finished ? { flame: bright === lights ? 1 : 0.8, rays: bright === lights } : { flame: lights ? 0.5 : 0.3 };
}

/** The back porch: a lantern for each night. Pressing one sends the moth to it, and pressing it again flies it. */
export default function Porch({ plan, place, records, came, waiting, still, onFly, onCarryOn }) {
  const { scene, scale, lanterns, chime } = plan, rootRef = useRef(null);
  const next = ROUTES.find(({ id }) => !lockedBy(records, id) && (id === ENDLESS || !records[id].finished));
  const [chosen, setChosen] = useState(came ?? next.id), [turn, setTurn] = useState(0); // with nothing moving, choosing draws it again
  const number = ROUTES.findIndex(({ id }) => id === chosen), night = ROUTES[number], before = lockedBy(records, chosen), where = useRef(number);
  const porch = useMemo(() => createPorch(plan, { lit: (i) => flameOf(records, ROUTES[i].id), at: where.current }), [plan, records]);
  const paint = useCallback((target, time) => porch.paint(target, time / 1000, still), [porch, still]);
  useEffect(() => { rootRef.current.querySelector(came ? `[data-night="${came}"]` : "[data-ready]")?.focus({ preventScroll: true }); }, [came]);

  const go = () => { if (before) return; if (waiting === chosen) onCarryOn(); else onFly(chosen); };
  const choose = (i) => { if (i === number) { go(); return; } where.current = i; porch.go(i); setTurn(turn + 1); setChosen(ROUTES[i].id); if (!lockedBy(records, ROUTES[i].id)) lampSound(i + 1, false); };
  const ring = () => { porch.ring(performance.now() / 1000); [5, 3, 6, 4].forEach((pitch, i) => setTimeout(() => lampSound(pitch, false), i * 110)); };
  const flown = ROUTES.some(({ id }) => records[id].lights);
  return (
    <div ref={rootRef}>
      <div style={place(scene)}><Picture key={still ? `still ${turn}` : "moving"} box={scene} scale={scale} paint={paint} idle={24} still={still} /></div>
      {chime ? <button type="button" aria-label="Ring the wind chimes" onClick={ring} className="st-hand" style={place(chime)} /> : null}
      <ol aria-label="Nights">
        {ROUTES.map(({ id, name }, i) => {
          const lantern = lanterns[i], shut = lockedBy(records, id);
          return (
            <li key={id}>
              <button type="button" data-night={id} aria-pressed={id === chosen} onClick={() => choose(i)} className="st-hand st-moth-lantern" style={place(lantern)}>
                <b style={{ height: lantern.tag.h * scale }}>{name}</b>
                <span className="sr-only">{shut ? `. Finish ${shut.name} to open` : `. ${recordLine(records, id)}`}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="st-moth-says" style={place(plan.about)}>
        <p><Cut>{night.name}</Cut></p>
        <p role="status">{before ? `${night.about} Finish ${lower(before.name)} to open it.` : flown ? <>{night.about} <b>{waiting === chosen ? "Your flight is waiting." : `${recordLine(records, chosen)}.`}</b></> : "Hold to climb, and let go to come down. Fly from lamp to lamp, and land in the middle to make it bright."}</p>
      </div>
      <div className="st-bench-keys" data-fill style={place(plan.fly)}>
        <button type="button" data-ready={before ? undefined : ""} aria-disabled={Boolean(before) || undefined} onClick={go} className="st-hand st-button">{before ? "Not open yet" : waiting === chosen ? "Carry on" : `Fly ${lower(night.name)}`}</button>
      </div>
    </div>
  );
}
