import { useCallback, useRef } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import Knob from "@/components/sparetime/radio/Knob";
import { CAUSES, CUTS, DIAL, FILTERS, MOST, PEOPLE, ROOMS, TIMES, evidence, heardAt } from "@/lib/signal-case";
import { Light } from "@/lib/night-drive-light";
import { TABS } from "./Sheet";
import { planCards, planClock, planFilters, planReport, planTuning } from "@/lib/signal-room";
import { SOUNDS, drawBuilding, drawFace, drawScale, planBuilding, scaleOf } from "@/lib/signal-things";

const SWEEP = 135; // degrees either side of straight up
const ROUND = 26; // how far along the dial one whole turn of its knob goes
const HOLD = 24; // how wide the hold on the needle is, in CSS pixels
const metal = (p) => p.rect(0, 0, p.width, p.height, (x, y) => 0.56 - (y / p.height) * 0.1 - (y < 3 ? 0.2 : 0));
const minutesOf = (time) => { const [h, m] = time.split(":").map(Number); return h * 60 + m; };

/** The painted metal everything but the building is set into. */
function Face({ plan, place }) { const { inside, scale } = plan; return <div aria-hidden="true" style={place(inside)}><Drawn w={inside.w} h={inside.h} scale={scale} draw={metal} /></div>; }

/** Step 1: the dial, turned by its knob, by its glass or a little at a time. */
function Tuning({ plan, place, at, on, off, words, onTurn }) {
  const { glass, keys, knob } = planTuning(plan.inside), held = useRef(at), draw = useCallback((p) => drawScale(p, glass.w, glass.h, { at, on }), [glass.w, glass.h, at, on]);
  const go = (next) => onTurn(Math.min(DIAL, Math.max(0, next)));
  return (
    <>
      <div className="st-signal-glass" style={place(glass)}>
        <Drawn w={glass.w} h={glass.h} scale={plan.scale} draw={draw} />
        <input type="range" min={0} max={DIAL} value={at} disabled={off} aria-label="Tuning dial" aria-valuetext={words ? `${at}. ${heardAt(at)}` : String(at)} onChange={(event) => go(Number(event.target.value))} className="st-hand" style={{ left: scaleOf(glass.w).from * plan.scale - HOLD / 2, width: scaleOf(glass.w).span * plan.scale + HOLD, "--hold": `${HOLD}px` }} />
      </div>
      {[["Turn the dial down", -1, "←"], ["Turn the dial up", 1, "→"]].map(([name, by, mark], i) => (
        <div key={name} className="st-bench-keys" data-fill style={place(keys[i])}><button type="button" aria-label={name} aria-disabled={off || at === (by < 0 ? 0 : DIAL) || undefined} onClick={() => { if (!off) go(at + by); }} className="st-hand st-button">{mark}</button></div>
      ))}
      <div aria-hidden="true" className="st-signal-knob" data-off={off || undefined} style={place(knob)}><Knob angle={(at / ROUND) * 360} onHold={() => { held.current = at; }} onTurn={(by) => { if (off) return; held.current = Math.min(DIAL, Math.max(0, held.current + (by / 360) * ROUND)); const next = Math.round(held.current); if (next !== at) go(next); }} /></div>
    </>
  );
}

/** Step 2: how much of each noise is taken out. */
function Filter({ name, value, off, at, place, onTurn }) {
  const held = useRef(value);
  return (
    <>
      <div className="st-signal-knob" data-off={off || undefined} style={place(at.knob)}>
        <Knob angle={(value / MOST) * SWEEP * 2 - SWEEP} marks={MOST + 1} at={value} onHold={() => { held.current = value; }} onTurn={(by) => { if (off) return; held.current = Math.min(MOST, Math.max(0, held.current + (by / (SWEEP * 2)) * MOST)); const next = Math.round(held.current); if (next !== value) onTurn(next); }}>
          <input type="range" min={0} max={MOST} value={value} disabled={off} aria-label={`${name}, how much to take out`} onChange={(event) => onTurn(Number(event.target.value))} />
        </Knob>
      </div>
      <p aria-hidden="true" className="st-signal-name" style={place(at.name)}>{name} <b>{value}</b></p>
    </>
  );
}

/** Step 3, and the end: the station with its front off. A room is lit when it's chosen, and moves while its test tape runs. */
export function Building({ plan, place, chosen = null, live = null, night = false, alone = false, off = false, still, onChoose }) {
  const { inside, scale } = plan, made = planBuilding(inside.w, inside.h), number = ROOMS.findIndex(({ id }) => id === chosen), playing = ROOMS.findIndex(({ id }) => id === live);
  const paint = useCallback((target, time) => { const light = new Light(inside.w, inside.h); drawBuilding(light, planBuilding(inside.w, inside.h), { chosen: number, live: playing, night, alone, still, t: time / 1000 }); light.onto(target); return false; }, [inside.w, inside.h, number, playing, night, alone, still]);
  return (
    <div className="st-signal-building" data-night={night || undefined} style={place(inside)}>
      <Picture key={still ? "still" : "moving"} box={inside} scale={scale} paint={paint} idle={playing >= 0 || alone ? 14 : 0} still={still} />
      <div role="group" aria-label={night ? "The station at night" : "The rooms with a piano"}>
        {ROOMS.map(({ id, name }, i) => { const { x, y, w, h, name: lip } = made.rooms[i], style = { ...place({ x, y, w, h }), "--lip": `${lip.h * scale}px` }; return night ? <p key={id} data-lit={(alone && i === 1) || undefined} style={style}><b>{name}</b></p> : <button key={id} type="button" aria-pressed={chosen === id} aria-disabled={off || undefined} onClick={() => { if (!off) onChoose(id); }} className="st-hand" style={style}><b>{name}</b></button>; })}
      </div>
    </div>
  );
}

/** Step 4: what was heard at the cut. */
const Cards = ({ plan, place, chosen, off, onChoose }) => (
  <div role="group" aria-label="What do you hear as he stops?">
    {planCards(plan.inside).map((box, i) => { const { id, label } = CUTS[i]; return <div key={id} className="st-bench-keys st-signal-card" data-fill style={place(box)}><button type="button" aria-pressed={chosen === id} aria-disabled={off || undefined} onClick={() => { if (!off) onChoose(id); }} className="st-hand st-button">{box.w > 74 && box.h > 27 ? <Drawn w={24} h={24} scale={plan.scale} draw={SOUNDS[id]} /> : null}<span>{label}</span></button></div>; })}
  </div>
);

/** Step 4 again: when it was. The hands can be dragged, and stop at a time it might have been. */
function Clock({ plan, place, chosen, off, onChoose }) {
  const { face, keys } = planClock(plan.inside), minutes = chosen ? minutesOf(chosen) : 690, draw = useCallback((p) => drawFace(p, face.w, minutes), [face.w, minutes]);
  const set = (event) => {
    if (off || (event.type === "pointermove" && !event.buttons)) return;
    const box = event.currentTarget.getBoundingClientRect(), at = ((Math.atan2(event.clientX - box.left - box.width / 2, box.top + box.height / 2 - event.clientY) / (Math.PI * 2)) * 60 + 60) % 60, away = ({ id }) => { const gap = Math.abs((minutesOf(id) % 60) - at); return Math.min(gap, 60 - gap); };
    const { id } = TIMES.reduce((best, one) => (away(one) < away(best) ? one : best)); if (id !== chosen) onChoose(id);
  };
  return (
    <>
      <div aria-hidden="true" className="st-hand st-signal-face" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); set(event); }} onPointerMove={set} style={place(face)}><Drawn w={face.w} h={face.w} scale={plan.scale} draw={draw} /></div>
      <div role="group" aria-label="When did the silence begin?">
        {TIMES.map(({ id, label }, i) => <div key={id} className="st-bench-keys st-signal-time" data-fill style={place(keys[i])}><button type="button" aria-pressed={chosen === id} aria-disabled={off || undefined} onClick={() => { if (!off) onChoose(id); }} className="st-hand st-button">{label}</button></div>)}
      </div>
    </>
  );
}

const ASKS = [{ id: "cause", name: "What", long: "What silenced the station?" }, { id: "person", name: "Who", long: "Who did it?" }, { id: "proof", name: "Proof", long: "Which two things prove it?" }];
/** Step 5: the report, one question at a time. A third proof takes the place of the oldest. */
function Report({ plan, place, report, asked, onAsk, onReport }) {
  const rootRef = useRef(null), options = { cause: CAUSES, person: PEOPLE, proof: evidence().map(({ id, name }) => ({ id, label: name })) }[asked], { asks, answers } = planReport(plan.inside, options.length), proof = asked === "proof";
  const pick = (id) => {
    if (proof) return onReport({ ...report, proof: report.proof.includes(id) ? report.proof.filter((one) => one !== id) : [...report.proof, id].slice(-2) });
    const fresh = !report[asked]; onReport({ ...report, [asked]: id });
    if (fresh) { const next = asked === "cause" ? "person" : "proof"; onAsk(next); rootRef.current.querySelector(`[data-ask="${next}"]`).focus({ preventScroll: true }); }
    return undefined;
  };
  return (
    <div ref={rootRef}>
      <div role="group" aria-label="The report’s three questions">
        {ASKS.map(({ id, name, long }, i) => { const done = id === "proof" ? report.proof.length === 2 : Boolean(report[id]); return <div key={id} className="st-bench-keys" data-fill style={place(asks[i])}><button type="button" data-ask={id} aria-pressed={asked === id} aria-label={`${long}${done ? " Answered" : ""}`} onClick={() => onAsk(id)} className="st-hand st-button">{name}{done ? " ✓" : ""}</button></div>; })}
      </div>
      <div role="group" aria-label={ASKS.find(({ id }) => id === asked).long}>
        {options.map(({ id, label }, i) => <div key={id} className="st-bench-keys st-signal-answer" data-long={label.length > 24 || undefined} data-fill style={place(answers[i])}><button type="button" aria-pressed={proof ? report.proof.includes(id) : report[asked] === id} aria-label={label} onClick={() => pick(id)} className="st-hand st-button">{proof && answers[i].w * plan.scale < 72 ? TABS.find((tab) => tab.id === id)?.short ?? label : label}</button></div>)}
      </div>
    </div>
  );
}

/** What the desk has in its front for the step in hand. */
export default function Bench({ step, plan, place, desk, words, solved, still, work, onWork }) {
  const shared = { plan, place, off: solved };
  if (step === "place") return <Building {...shared} chosen={work.room} live={desk.tape} still={still} onChoose={(room) => onWork({ room })} />;
  return (
    <>
      <Face plan={plan} place={place} />
      {step === "tune" ? <Tuning {...shared} at={work.at} on={desk.tape === "tune"} words={words} onTurn={(at) => onWork({ at })} />
        : step === "clean" ? planFilters(plan.inside).map((at, i) => { const { id, name } = FILTERS[i]; return <Filter key={id} {...shared} name={name} value={work.taken[id]} at={at} onTurn={(value) => onWork({ taken: { ...work.taken, [id]: value } })} />; })
        : step === "cut" ? <Cards {...shared} chosen={work.cut} onChoose={(cut) => onWork({ cut })} />
        : step === "time" ? <Clock {...shared} chosen={work.time} onChoose={(time) => onWork({ time })} />
        : <Report {...shared} report={work.report} asked={work.asked} onAsk={(asked) => onWork({ asked })} onReport={(report) => onWork({ report })} />}
    </>
  );
}
