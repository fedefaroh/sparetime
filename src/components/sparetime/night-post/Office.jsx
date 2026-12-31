import { useCallback, useEffect, useRef, useState } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { PLACES } from "@/lib/lamplight-houses";
import { Light } from "@/lib/night-drive-light";
import { NIGHTS } from "@/lib/night-post-letters";
import { doneCount, isSorted, isStarted, nextNight, nightOf } from "@/lib/night-post-saved";
import { drawCat, drawSack } from "@/lib/post-things";

const placesOf = ({ places }) => places.map((id) => PLACES.find((place) => place.id === id).name).map((name, index) => (index && !name.startsWith("Alder") ? name[0].toLowerCase() + name.slice(1) : name)).join(" and ");
const stateOf = (night, saved) => (isStarted(saved) && !isSorted(night, saved) ? "begun" : saved.done ? "done" : "new");

function Sack({ bag, scale, n, state }) {
  const draw = useCallback((p) => drawSack(p, bag.w, bag.h, { n, state }), [bag.w, bag.h, n, state]);
  return <Drawn w={bag.w} h={bag.h} scale={scale} draw={draw} />;
}
/** Stroke it, and it lifts its head for a while. */
function Cat({ box, scale, style, still }) {
  const [up, setUp] = useState(false);
  useEffect(() => { if (!up) return undefined; const timer = setTimeout(() => setUp(false), 3200); return () => clearTimeout(timer); }, [up]);
  const paint = useCallback((target, time) => {
    const light = new Light(box.w, box.h); light.level.fill(-1); drawCat(light, still ? 0 : time / 1000, up);
    const clear = light.level.map((value) => (value < 0 ? 1 : 0)); light.onto(target); clear.forEach((none, i) => { if (none) target[i] = 0; });
    return false;
  }, [box.w, box.h, up, still]);
  return <button type="button" aria-label="Stroke the cat" onClick={() => setUp(true)} className="st-hand st-office-cat" style={style}><Picture key={still ? "still" : "moving"} box={box} scale={scale} paint={paint} idle={12} still={still} /></button>;
}

/** The sorting room: a sack for each of the ten nights. They're all open; the letters read best in order. */
export default function Office({ plan, place, post, still, came, onOpen }) {
  const { scale } = plan, [over, setOver] = useState(null), rootRef = useRef(null);
  const done = doneCount(post), next = nextNight(post), about = NIGHTS.find(({ id }) => id === over) ?? null;
  useEffect(() => { if (came) rootRef.current.querySelector(`[data-night="${came}"]`)?.focus({ preventScroll: true }); }, [came]);
  const state = about ? stateOf(about, nightOf(post, about.id)) : null;
  return (
    <div ref={rootRef}>
      {plan.cat ? <Cat box={plan.cat} scale={scale} style={place(plan.cat)} still={still} /> : null}
      <ol aria-label="The ten nights">
        {NIGHTS.map((night, i) => {
          const sack = plan.sacks[i], now = stateOf(night, nightOf(post, night.id));
          return (
            <li key={night.id}>
              <button type="button" data-night={night.id} data-done={now === "done" || undefined} onClick={() => onOpen(night.id)} onPointerEnter={(event) => { if (event.pointerType === "mouse") setOver(night.id); }} onPointerLeave={() => setOver(null)} onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setOver(night.id); }} onBlur={() => setOver(null)} className="st-hand st-office-sack" style={place(sack)}>
                <Sack bag={sack.bag} scale={scale} n={i + 1} state={now} />
                <span style={{ height: sack.plate.h * scale }}><span className="sr-only">{`Night ${night.id}, `}</span><b>{night.title}</b><span className="sr-only">{`. ${placesOf(night)}. ${night.letters.length} letters${now === "done" ? ", sorted" : now === "begun" ? ", begun" : ""}`}</span></span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="st-office-says" style={place(plan.says)}>
        <p><Cut>{about ? `Night ${about.id}: ${about.title}` : "The sorting room"}</Cut></p>
        <p role="status">
          {about ? `${placesOf(about)}. ${about.letters.length} letters${state === "done" ? ", every one home." : state === "begun" ? ", some of them sorted." : "."}`
            : done === 0 ? "The rain has got at the addresses. Work out who each letter is for."
            : done === NIGHTS.length ? "Ten nights, and every letter home. They’re all here to read again."
            : `${done} of ${NIGHTS.length} nights sorted. The rest are waiting on the shelves.`}
        </p>
      </div>
      <div className="st-bench-keys" data-fill style={place(plan.key)}>
        <button type="button" onClick={() => onOpen(next?.id ?? "1")} data-ready="" className="st-hand st-button">{next ? (isStarted(nightOf(post, next.id)) ? `Back to night ${next.id}` : `Start night ${next.id}`) : "Read night 1"}</button>
      </div>
    </div>
  );
}
