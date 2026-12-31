import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import Rooms, { spotName } from "@/components/sparetime/lamplight/Rooms";
import { clubhouseSound, houseSound, switchSound } from "@/lib/game-sounds";
import { drawLantern } from "@/lib/lamp-homes";
import { createHouse } from "@/lib/lamp-house";
import { LAMP, NEXT, NONE, ROOM, emptyHouse, hintFrom, lookAt, openHouse, setMark, solve } from "@/lib/lamplight";
import { keepMarks, marksOf, nextDark } from "@/lib/lamplight-saved";

const RULES = ["A lamp lights its own room, and every room in line with it, across and up and down, as far as the next wall.", "Light every room, but never let two lamps shine on each other.", "A wall with a number has exactly that many lamps right beside it: above, below, left and right.", "Press a room for a lamp, and again for a cross, to remember there’s no lamp there. Nothing needs guessing."];
const SHORT_RULES = ["A lamp lights its row and its column, as far as the next wall.", "Light every room, but no lamp may shine on another.", "A number is how many lamps stand right beside that wall.", "Press again for a cross: no lamp here. Nothing needs guessing."];
const FAR = 7; // how far, in CSS pixels, a press moves before it's a drag

/** A hint, with the reason. The rooms it means are ringed, and what it reasons from is dotted. */
function wordsFor({ why, at, squares, mark }, { plan, size }) {
  const room = spotName(squares[0], size);
  if (why === "wrong") return `The lamp in ${room} can’t be right.`;
  if (why === "enough") return `The ${plan[at]} in ${spotName(at, size)} has only just enough rooms left beside it, so ${squares.length > 1 ? "they all get" : "that one gets"} a lamp.`;
  if (why === "only") return squares[0] === at ? `Nothing else can light ${room}, so it needs a lamp of its own.` : `The room in ${spotName(at, size)} can only be lit from ${room}.`;
  if (mark === NONE && why === "number") return `No lamp in ${room}: the ${plan[at]} in ${spotName(at, size)} could never come out right.`;
  return `No lamp in ${room}: it would leave ${spotName(at, size)} dark for good.`;
}

const roomUnder = (event) => { const at = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-room]")?.dataset.room; return at === undefined ? null : Number(at); };

/** What's picked up from the cart. On a computer they stand on it; on a phone they're two keys. */
function Hold({ plan, box, place, name, held, onHold, onDown, draw }) {
  const { scale, things } = plan, art = things ? { w: box.w, h: box.h } : { w: 20, h: 15 }, painted = useCallback((light) => draw(light, art.w, art.h, held, Boolean(things)), [draw, art.w, art.h, held, things]);
  const picture = <Drawn w={art.w} h={art.h} scale={scale} draw={painted} />;
  if (things) return <button type="button" aria-label={name} aria-pressed={held} onClick={onHold} onPointerDown={onDown} className="st-hand st-lamp-hold" style={place(box)}>{picture}</button>;
  return <div className="st-bench-keys" data-fill style={place(box)}><button type="button" aria-label={name} aria-pressed={held} onClick={onHold} onPointerDown={onDown} className="st-hand st-button">{picture}{plan.holds[0].w > 60 ? name : null}</button></div>;
}
const drawLamps = (p, w, h, held, cart) => {
  if (!cart) { drawLantern(p, w / 2, h, h, 1, held ? 0.85 : 0.03); return; }
  [0.2, 0.5, 0.8].forEach((at, i) => { const up = held && i === 1 ? 5 : 0, high = i === 1 ? 32 : 26; drawLantern(p, w * at, h - up, high, i === 1 && held ? 1 : 0, 0.42); });
};
const drawChalk = (p, w, h, held, cart) => {
  if (!cart) { const v = held ? 0.97 : 0.06; for (let i = 0; i < 11; i += 1) for (const x of [i, 10 - i]) p.rect(5 + x, 2 + i, 2, 1, v); return; }
  const x = Math.round(w / 2) - 19, y = h - 12, up = held ? 7 : 0;
  [[4, 9], [10, 11], [16, 8], [23, 14], [30, 10]].forEach(([a, tall], i) => { const lift = i === 3 ? up : 0; p.rect(x + a - 1, y - tall - lift, 6, tall + 4, 0.03); p.rect(x + a, y - tall + 1 - lift, 4, tall + 3, 0.96); p.rect(x + a + 3, y - tall + 1 - lift, 1, tall + 3, 0.7); });
  p.rect(x, y, 38, 12, 0.03); p.rect(x + 1, y + 1, 36, 10, (a, b) => 0.5 + ((a * 3 + b * 7) % 11 < 2 ? -0.08 : 0)); p.rect(x + 1, y + 1, 36, 1, 0.7);
  for (let i = -3; i <= 3; i += 1) { p.rect(x + 18 + i, y + 6 + i, 2, 1, 0.98); p.rect(x + 18 - i, y + 6 + i, 2, 1, 0.98); }
};

/** One house with its front off. Everything placed is saved as it's placed. */
export default function House({ plan, place, room, house: entry, valley, still, onKeep, onOpen, onBack }) {
  const house = useMemo(() => openHouse(entry.plan), [entry]);
  const answer = useMemo(() => solve(house).marks, [house]);
  const marks = marksOf(valley, entry);
  const look = useMemo(() => lookAt(house, marks), [house, marks]);
  const [before, setBefore] = useState([]); // earlier marks, for Undo
  const [hint, setHint] = useState(null);
  const [rule, setRule] = useState(null);
  const [chalk, setChalk] = useState(false);
  const [over, setOver] = useState(null); // the room under the hand
  const [carried, setCarried] = useState(null); // the lamp being dragged: where from, and whether it's moved
  const nextRef = useRef(null), rootRef = useRef(null), flying = useRef(null), stroke = useRef(null), dragged = useRef(false), current = useRef(null);
  const { solved } = look, finished = useRef(solved), started = marks !== emptyHouse(entry), next = nextDark(valley, entry.id);

  const scene = useMemo(() => createHouse({ plan, house, place: entry.place, id: entry.id, ...room.night }), [plan, house, entry, room]);
  const holding = !solved && over !== null && marks[over] === ROOM && (carried || !chalk) ? over : null;
  const hold = useMemo(() => (holding === null ? null : { at: holding, reach: house.sees[holding] }), [holding, house]), ring = hint?.none ? null : hint, lifted = carried?.from ?? null;
  const paint = useCallback((target, time) => { scene.set(marks, look, time / 1000, still); return scene.paint(target, time / 1000, still, { hold, ring, lifted }); }, [scene, still, hold, ring, lifted, marks, look]);

  useEffect(() => {
    if (solved && !finished.current) nextRef.current?.focus({ preventScroll: true });
    finished.current = solved;
  }, [solved]);
  useEffect(() => { rootRef.current.querySelector('.st-lamp-rooms [tabindex="0"]')?.focus({ preventScroll: true }); }, []);

  const keep = (after) => { setHint(null); setRule(null); onKeep(keepMarks(valley, entry, after, lookAt(house, after).solved)); };
  /** Everything that changes a room comes through here. `step` is false while one stroke of the chalk goes on, so Undo takes it back whole. */
  const change = (after, step = true) => {
    if (solved || after === marks) return;
    const lamps = (text) => [...text].filter((mark) => mark === LAMP).length;
    if (lamps(after) !== lamps(marks) || [...after].some((mark, at) => (mark === LAMP) !== (marks[at] === LAMP))) switchSound(lamps(after) >= lamps(marks)); else clubhouseSound("chalk");
    if (lookAt(house, after).solved) houseSound();
    if (step) setBefore([...before, marks]);
    keep(after);
  };
  const press = (at) => {
    if (dragged.current) { dragged.current = false; return; }
    if (solved) { if (scene.home(at)) { scene.wave(at, performance.now() / 1000); setOver(at); setCarried(null); } return; }
    change(setMark(marks, at, chalk ? (marks[at] === NONE ? ROOM : NONE) : NEXT[marks[at]]));
  };
  const mark = (at) => change(setMark(marks, at, marks[at] === NONE ? ROOM : NONE));
  const undo = () => { if (!before.length || solved) return; setBefore(before.slice(0, -1)); switchSound(false); keep(before[before.length - 1]); };
  const clear = () => { if (!started) return; setBefore(solved ? [] : [...before, marks]); keep(emptyHouse(entry)); };
  useEffect(() => { current.current = { change, marks }; });

  /** A lamp from the cart or from a room, carried until it's let go. */
  const carry = (event, from) => {
    if (event.button !== 0 || solved) return;
    const [x0, y0, id] = [event.clientX, event.clientY, event.pointerId]; let away = false; dragged.current = false;
    const follow = (e) => {
      if (e.pointerId !== id) return;
      if (!away && Math.hypot(e.clientX - x0, e.clientY - y0) < FAR) return;
      if (!away) { away = true; dragged.current = true; setChalk(false); setCarried({ from }); }
      e.preventDefault(); const box = rootRef.current.getBoundingClientRect(); flying.current = { x: e.clientX - box.left, y: e.clientY - box.top };
      const at = rootRef.current.querySelector(".st-lamp-carried"); if (at) at.style.translate = `${flying.current.x}px ${flying.current.y}px`;
      setOver(roomUnder(e));
    };
    const drop = (e) => {
      if (e.pointerId !== id) return;
      window.removeEventListener("pointermove", follow); window.removeEventListener("pointerup", drop); window.removeEventListener("pointercancel", drop);
      if (!away) return;
      const to = e.type === "pointerup" ? roomUnder(e) : from; setCarried(null); if (e.pointerType !== "mouse") setOver(null);
      setTimeout(() => { dragged.current = false; }, 0);
      const { marks: now, change: put } = current.current; if (to === from) return;
      const lifting = from === null ? now : setMark(now, from, ROOM); put(to === null || now[to] === LAMP ? (to === null ? lifting : now) : setMark(lifting, to, LAMP));
    };
    window.addEventListener("pointermove", follow, { passive: false }); window.addEventListener("pointerup", drop); window.addEventListener("pointercancel", drop);
  };
  /** The chalk, drawn across as many rooms as it's taken over. The first one says whether it's marking or rubbing out. */
  const scribble = (event, at) => {
    if (event.button !== 0 || solved || marks[at] === LAMP) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId); const id = event.pointerId, to = marks[at] === NONE ? ROOM : NONE; stroke.current = { to, first: at, moved: false };
    const go = (e) => { if (e.pointerId !== id) return; const { marks: now, change: put } = current.current, here = roomUnder(e); if (here === null || (here === at && !stroke.current.moved)) return; if (!stroke.current.moved) { stroke.current.moved = true; dragged.current = true; let after = now; for (const one of [at, here]) if (after[one] !== LAMP) after = setMark(after, one, to); put(after); return; } if (now[here] !== LAMP && now[here] !== to) put(setMark(now, here, to), false); };
    const end = (e) => { if (e.pointerId !== id) return; window.removeEventListener("pointermove", go); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); setTimeout(() => { dragged.current = false; }, 0); };
    window.addEventListener("pointermove", go); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
  };
  const down = (event, at) => { dragged.current = false; if (marks[at] === LAMP) carry(event, at); else if (chalk) scribble(event, at); };

  const crowded = [...look.over][0], wide = plan.shape === "wide";
  const words = solved ? "Every room is lit, and everyone’s home. Press someone to say hello."
    : rule !== null ? SHORT_RULES[rule]
    : hint ? (hint.none ? "Nothing more to say from here. Every room left follows from your lamps." : wordsFor(hint, house))
    : look.clashes.size ? "Two lamps are shining on each other."
    : crowded !== undefined ? `The ${entry.plan[crowded]} in ${spotName(crowded, house.size)} has too many lamps.`
    : !started ? (plan.rules ? "Every room is dark. Take a lamp from the cart, or press a room." : "Press a room to light it. A lamp shines as far as the next wall.")
    : look.dark ? `${look.dark} ${look.dark === 1 ? "room" : "rooms"} still dark.` : "Every room is lit, but a number still needs its lamps.";
  const keys = [
    { label: "Undo", off: !before.length, onPress: undo },
    { label: "Hint", onPress: () => { setRule(null); setHint(hintFrom(house, answer, marks) ?? { none: true, squares: [] }); } },
    { label: "Clear", name: "Clear the house", off: !started, onPress: clear },
    ...(plan.rules ? [] : [{ label: "How", name: "How it’s played", onPress: () => { setHint(null); setRule(rule === null ? 0 : (rule + 1) % 4); } }]),
  ];
  const { area } = scene, high = Math.max(20, Math.round(plan.cell * 0.75)), lampArt = useCallback((light) => drawLantern(light, 13, high, high, 1, 0.04), [high]);

  return (
    <div ref={rootRef} className="st-lamp-open">
      <div className="st-lamp-scene" style={place(area)}><Picture key={still ? "still" : "moving"} box={area} scale={plan.scale} paint={paint} idle={10} still={still} /></div>
      <Rooms house={house} marks={marks} look={look} chalk={chalk && !solved} locked={solved} label={`${entry.name}, ${house.size} by ${house.size}`} style={place(plan.board)} onPress={press} onMark={mark} onPoint={(at) => (carried ? null : setOver(at))} onDown={down} />
      <div className="st-lamp-says" data-roomy={plan.rules ? undefined : ""} style={place(plan.says)}>
        <h2><Cut>{entry.name}</Cut></h2>
        <p role="status">{words}</p>
      </div>
      {plan.rules ? <ul className="st-lamp-rules" style={place(plan.rules)}>{(plan.brief ? SHORT_RULES : RULES).map((text) => <li key={text}>{text}</li>)}</ul> : null}
      {wide || !solved ? <>
      <Hold plan={plan} place={place} box={plan.holds[0]} name="Lamp" held={!chalk && !solved} draw={drawLamps} onHold={() => setChalk(false)} onDown={(event) => carry(event, null)} />
      <Hold plan={plan} place={place} box={plan.holds[1]} name="Chalk" held={chalk && !solved} draw={drawChalk} onHold={() => setChalk(true)} />
      </> : null}
      {solved ? [
        next ? { label: wide || plan.pair[0].w > 120 ? `Go to ${next.name}` : next.name.replace(/^The /, ""), name: `Go to ${next.name}`, ready: true, onPress: () => onOpen(next.id) } : { label: "See the lane", ready: true, onPress: onBack },
        { label: "Do it again", onPress: clear },
      ].map((key, i) => (
        <div key={key.label} className="st-bench-keys" data-fill style={place(plan.pair[i])}><button ref={i ? undefined : nextRef} type="button" aria-label={key.name} data-ready={key.ready ? "" : undefined} onClick={key.onPress} className="st-hand st-button">{key.label}</button></div>
      )) : keys.map((key, i) => (
        <div key={key.label} className="st-bench-keys" data-fill style={place(plan.keys[i])}><button type="button" aria-label={key.name} aria-disabled={key.off || undefined} onClick={() => (key.off ? null : key.onPress())} className="st-hand st-button">{key.label}</button></div>
      ))}
      {carried ? <div className="st-lamp-carried" style={{ translate: flying.current ? `${flying.current.x}px ${flying.current.y}px` : undefined }}><Drawn w={26} h={high} scale={plan.scale} draw={lampArt} /></div> : null}
    </div>
  );
}
