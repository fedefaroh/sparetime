import { useEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { Unkept } from "@/components/sparetime/blackout/FuseBoard";
import Girder, { Plate } from "@/components/sparetime/roundhouse/Girder";
import { useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { useSize } from "@/hooks/use-size";
import { LEVELS } from "@/lib/roundhouse-computer";
import { FIGHTERS, findFighter } from "@/lib/roundhouse-engine";
import { ladderFor } from "@/lib/roundhouse-records";
import { DOT, createHall } from "@/lib/roundhouse-shed";

const times = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
const lower = (words) => words[0].toLowerCase() + words.slice(1);

/** The shed itself, with somebody in every bay. Pressing one lights it, and the rails run from the two of you to the turntable. */
function Bays({ chosen, marks, pick, onPick, onLook }) {
  const { tall } = useYard();
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const glow = useRef(null);
  const size = useSize(boxRef);
  const [w, h] = size ? [Math.ceil(size.width / DOT), Math.ceil(size.height / DOT)] : [0, 0];
  const hall = useMemo(() => (w > 60 && h > 60 ? createHall(w, h, tall) : null), [w, h, tall]);
  const [looking, setLooking] = useState(null);
  const latest = useRef(null);
  useEffect(() => { latest.current = { chosen, marks, looking }; });

  useEffect(() => {
    if (!hall) return undefined;
    const ctx = canvasRef.current.getContext("2d");
    const start = performance.now();
    let [frame, before] = [null, -1];
    const goal = (id) => { const { chosen: now, marks: said, looking: at } = latest.current; return now.includes(id) ? 1 : at === id ? 0.5 : said[id] ? 0.34 : 0; };
    glow.current ??= Object.fromEntries(FIGHTERS.map(({ id }) => [id, 0]));
    // Lamps come up over a few frames, and everybody breathes. Twenty times a second is plenty.
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      const beat = Math.floor((now - start) / 50);
      if (beat === before || document.hidden) return;
      before = beat;
      let changed = false;
      for (const { id } of FIGHTERS) { const [is, to] = [glow.current[id], goal(id)]; if (is === to) continue; changed = true; glow.current[id] = reduceMotion || Math.abs(to - is) < 0.04 ? to : is + (to - is) * 0.34; }
      const key = JSON.stringify([latest.current.chosen, latest.current.marks]);
      if (reduceMotion && !changed && draw.key === key) return;
      draw.key = key;
      hall.paint({ ...latest.current, glow: glow.current }, reduceMotion ? 0 : beat * 3).show(ctx);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [hall, reduceMotion]);

  const look = (id) => { setLooking(id); onLook(id); };
  const walk = (event, i) => {
    const across = tall ? 3 : 6;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -across, ArrowDown: across }[event.key];
    const to = by && event.currentTarget.parentElement.querySelectorAll("button")[i + by];
    if (!to) return;
    event.preventDefault();
    to.focus();
  };
  return (
    <div ref={boxRef} role="group" aria-label={pick} className="st-hall-picture">
      {hall ? (
        <>
          <canvas ref={canvasRef} width={w} height={h} style={{ width: w * DOT, height: h * DOT }} aria-hidden="true" />
          {hall.plan.bays.map(({ id, hit }, i) => {
            const { name, type, special } = findFighter(id);
            return (
              <button
                key={id} type="button" className="st-hand st-bay" aria-pressed={chosen.includes(id)}
                aria-label={`${name}, ${lower(type)}. ${special.name}: ${lower(special.text)}${marks[id] ? ` ${marks[id] === "YOU" ? "You" : marks[id] === "THEM" ? "Them" : marks[id]}.` : ""}`}
                style={{ left: hit.x * DOT, top: hit.y * DOT, width: hit.w * DOT, height: hit.h * DOT }}
                onClick={() => onPick(id)} onKeyDown={(event) => walk(event, i)} onPointerEnter={(event) => event.pointerType === "mouse" && look(id)} onPointerLeave={() => look(null)} onFocus={() => look(id)} onBlur={() => look(null)}
              />
            );
          })}
        </>
      ) : null}
    </div>
  );
}

/** One of the two of you, on the girder: under your own side of the picture, and pressed to choose for them. */
function Who({ tag, been = "", id, on, right, onClick }) {
  const { name, type, special } = findFighter(id);
  const inside = (
    <>
      <span className="st-who-tag">{onClick ? <i aria-hidden="true" /> : null}{tag}{been ? <em>{been}</em> : null}</span>
      <span className="st-who-name"><b>{name}</b>{type}</span>
      <span className="st-who-what">{special.name}: {lower(special.text)}</span>
    </>
  );
  if (!onClick) return <div data-card="" className="st-well st-who">{inside}</div>;
  return <button type="button" data-card="" className="st-hand st-well st-who" data-right={right ? "true" : undefined} data-on={on ? "true" : undefined} aria-pressed={on} onClick={onClick}>{inside}</button>;
}

/**
 * Where you choose who's fighting. The girder's laid out like the fight: you on the left, them on the right, and what starts it between you.
 * `records.choices.mode` is the door you came in by.
 */
export default function Hall({ records, onStart, onBack }) {
  const [choices, setChoices] = useState(records.choices);
  const [side, setSide] = useState(0); // whose bay you're picking
  const [looking, setLooking] = useState(null);
  const { mode, level, fighter, opponent } = choices;
  const { tall } = useYard();
  const mainRef = useRef(null);
  useEscape(onBack);
  useEffect(() => mainRef.current?.focus({ preventScroll: true }), []);

  const friend = mode === "friend";
  const ladder = mode === "ladder";
  const picking = ladder ? 0 : side;
  const set = (key, value) => setChoices((now) => ({ ...now, [key]: value }));
  const pick = (id) => {
    set(picking ? "opponent" : "fighter", id);
    if (!ladder) setSide(1 - side);
  };
  const [you, them] = friend ? ["ONE", "TWO"] : ["YOU", "THEM"];
  const order = ladderFor(fighter);
  const marks = ladder ? { ...Object.fromEntries(order.map((id, i) => [id, String(i + 1)])), [fighter]: you } : fighter === opponent ? { [fighter]: tall ? "BOTH" : `${you}   ${them}` } : { [fighter]: you, [opponent]: them };
  // Pointing at a bay shows who's in it on the card you're choosing for.
  const [mine, theirs] = [picking ? fighter : (looking ?? fighter), picking ? (looking ?? opponent) : opponent];
  const { wins, losses } = records.fighters[mine];
  const who = friend ? ["Player one", "Player two"] : ["You", "Them"];

  return (
    <section aria-label="Choose a fight" className="st-hall">
      <Bays chosen={ladder ? [fighter, null] : [fighter, opponent]} marks={marks} pick={who[picking]} onPick={pick} onLook={setLooking} />
      <Girder className="st-hall-girder">
        <Who tag={who[0]} been={!friend && wins + losses ? `${times(wins, "win")}, ${losses} lost` : ""} id={mine} on={picking === 0} onClick={ladder ? undefined : () => setSide(0)} />
        <div className="st-hall-go">
          <Plate label="Back" onClick={onBack} />
          <Plate main mainRef={mainRef} label="Fight" onClick={() => onStart(choices)} />
          {friend ? <p className="st-well st-hall-note">You both play on one keyboard.</p> : (
            <div role="group" aria-label="How good they are" className="st-hall-levels">
              {Object.entries(LEVELS).map(([id, words]) => <Plate key={id} label={words} on={level === id} aria-pressed={level === id} onClick={() => set("level", id)} />)}
            </div>
          )}
          <Unkept />
        </div>
        {ladder ? (
          <div data-card="" className="st-well st-who" data-right="true">
            <span className="st-who-tag">Them</span>
            <span className="st-who-name"><b>All five</b></span>
            <span className="st-who-what">{order.map((id) => findFighter(id).name).join(", ")}</span>
          </div>
        ) : <Who tag={who[1]} id={theirs} on={picking === 1} right onClick={() => setSide(1)} />}
      </Girder>
    </section>
  );
}
