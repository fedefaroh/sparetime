import { useCallback, useEffect, useRef, useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import Envelope from "@/components/sparetime/night-post/Envelope";
import Small from "@/components/sparetime/night-post/Small";
import { dawnSound, postSound, stampSound } from "@/lib/game-sounds";
import { hintFor, holesOf } from "@/lib/night-post";
import { aboutHole } from "@/lib/night-post-people";
import { isStarted, keepNight, nightOf, putLetter, sendRound } from "@/lib/night-post-saved";
import { drawSack } from "@/lib/post-things";

const RULES = ["Each letter is for one of the houses here. No house gets more than one in a night, and some get none.", "Read what’s left of the address. A smudge hides about as many letters as it’s wide.", "Turn the letter over, or hold it to the lamp to see what’s inside. Compare that with who lives in each house.", "If a letter could go to two houses, sort the others first.", "When they’re all in, send the round. Anything in the wrong hole comes back to your desk."];
const FAR = 7; // how far, in CSS pixels, a press moves before it's a drag

/** A house and who's in it, cut down to go on a narrow pigeonhole; the whole of it is told when the hole's looked at. */
const shortOf = ({ name, who }) => [name.replace(/^The /, ""), who.replace(/^(Miss|Mrs|Mr|Dr|Reverend|Captain|Colonel|Madame) /, "").replace(/^(\w)\w* and (\w)\w* /, "$1. & $2. ")];
/** The round's own sack, open on the desk when every letter has a house. */
const ready = (p, w, h) => drawSack(p, w, h, { n: 4, state: "begun", words: "POST" });

/** What a letter is let go over: a pigeonhole, the lamp, or the desk. */
const under = ({ clientX, clientY }) => { const at = document.elementFromPoint(clientX, clientY)?.closest("[data-hole], [data-lamp], [data-desk]"); return at ? { hole: at.dataset.hole, lamp: "lamp" in at.dataset, desk: "desk" in at.dataset } : {}; };

/** One night at the desk: the letter in hand under the lamp, the others along the edge, and the pigeonholes. Saved after every move. */
export default function Desk({ plan, place, night, post, onKeep }) {
  const { scale, reads } = plan;
  const saved = nightOf(post, night.id), { placed, back, sent } = saved, holes = holesOf(night);
  const waiting = (from) => night.letters.map((_, index) => index).filter((index) => from[index] === undefined);
  const [hand, setHand] = useState(() => waiting(placed)[0] ?? null);
  const [side, setSide] = useState("front");
  const [said, setSaid] = useState(null);
  const [rule, setRule] = useState(null);
  const [looked, setLooked] = useState(null); // the house being read about, where it isn't all written out
  const [carried, setCarried] = useState(null); // the letter being dragged
  const [over, setOver] = useState(null);
  const rootRef = useRef(null), sendRef = useRef(null), at = useRef({ x: 0, y: 0 }), dragged = useRef(false), live = useRef(null);
  const left = waiting(placed).length, insideOf = (id) => { const found = Object.keys(placed).find((letter) => placed[letter] === id); return found === undefined ? null : Number(found); };
  const wasLeft = useRef(left);
  useEffect(() => { if (!left && wasLeft.current) sendRef.current?.focus({ preventScroll: true }); wasLeft.current = left; }, [left]);

  const keep = (next) => onKeep(keepNight(post, night.id, next));
  const quiet = () => { setSaid(null); setRule(null); };
  const pick = (letter, look = "front") => { setHand(letter); setSide(look); setLooked(null); };
  const turn = (look) => { if (hand === null) return; postSound(false); setSide(look); quiet(); setLooked(null); };
  const put = (letter, id) => {
    const inside = insideOf(id); if (inside === letter || (inside !== null && sent.includes(inside))) return;
    quiet(); postSound(true); let next = saved; if (inside !== null) next = putLetter(next, inside, null); next = putLetter(next, letter, id); keep(next);
    const rest = waiting(next.placed); pick(hand !== null && hand !== letter && rest.includes(hand) ? hand : rest.find((one) => one > letter) ?? rest[0] ?? null);
  };
  const take = (letter, look) => { quiet(); postSound(false); keep(putLetter(saved, letter, null)); pick(letter, look); };
  const press = (id) => {
    if (dragged.current) return;
    const inside = insideOf(id), delivered = inside !== null && sent.includes(inside);
    if (reads) { if (inside !== null) { if (!delivered) take(inside); } else if (hand !== null) put(hand, id); return; }
    if (looked !== id) { quiet(); setLooked(id); return; }
    if (inside !== null) { if (!delivered) take(inside); } else if (hand !== null) put(hand, id); else setLooked(null);
  };
  const send = () => {
    if (left) return;
    const { wrong, night: next } = sendRound(night, saved);
    stampSound(); if (!wrong.length) dawnSound();
    quiet(); keep(next); pick(wrong[0] ?? null);
    setSaid(wrong.length === 1 ? `Letter ${wrong[0] + 1} came back. The others were right.` : `${wrong.length} letters came back. ${wrong.length === night.letters.length ? "Look at them again." : "The others were right."}`);
  };
  const hint = () => { const help = hintFor(night, placed); if (!help) return; if (placed[help.letter] === undefined) pick(help.letter, hand === help.letter ? side : "front"); setLooked(null); setRule(null); setSaid(help.words); };
  useEffect(() => { live.current = { put, take, pick, turn, placed, sent }; });

  /** A letter picked up from the desk, the hand or a pigeonhole, carried until it's let go. */
  const carry = (event, letter) => {
    if (event.button !== 0 || sent.includes(letter)) return;
    const [x0, y0, id] = [event.clientX, event.clientY, event.pointerId]; let away = false; dragged.current = false;
    const follow = (e) => {
      if (e.pointerId !== id || (!away && Math.hypot(e.clientX - x0, e.clientY - y0) < FAR)) return;
      e.preventDefault(); const box = rootRef.current.getBoundingClientRect(); at.current = { x: e.clientX - box.left, y: e.clientY - box.top };
      if (!away) { away = true; dragged.current = true; setCarried(letter); }
      const flying = rootRef.current.querySelector(".st-office-carried"); if (flying) flying.style.translate = `${at.current.x}px ${at.current.y}px`;
      setOver(under(e).hole ?? null);
    };
    const drop = (e) => {
      if (e.pointerId !== id) return;
      window.removeEventListener("pointermove", follow); window.removeEventListener("pointerup", drop); window.removeEventListener("pointercancel", drop);
      if (!away) return;
      setCarried(null); setOver(null); setTimeout(() => { dragged.current = false; }, 0);
      if (e.type !== "pointerup") return;
      const to = under(e), now = live.current, inHole = now.placed[letter] !== undefined;
      if (to.hole) now.put(letter, to.hole); else if (to.lamp) { if (inHole) now.take(letter, "lamp"); else { postSound(false); now.pick(letter, "lamp"); } } else if (to.desk && inHole) now.take(letter);
    };
    window.addEventListener("pointermove", follow, { passive: false }); window.addEventListener("pointerup", drop); window.addEventListener("pointercancel", drop);
  };

  const letter = hand === null ? null : night.letters[hand], read = holes.find(({ id }) => id === looked) ?? null, readInside = read && insideOf(read.id), readSent = readInside !== null && sent.includes(readInside);
  const fresh = !isStarted(saved) && said === null && rule === null, note = fresh || rule === RULES.length;
  const words = read ? `${read.name}. ${aboutHole(read, Number(night.id))}${readSent ? " It has its letter." : hand !== null && back[hand]?.includes(read.id) ? ` Letter ${hand + 1} came back from here.` : ""}`
    : said ?? (note ? night.note : rule !== null ? RULES[rule] : left ? `${left} ${left === 1 ? "letter" : "letters"} on the desk.` : "Every letter has a house. Send the round when you’re happy with it.");
  const act = read && !readSent ? (readInside !== null ? { label: `Take ${readInside + 1} back`, go: () => take(readInside) } : hand !== null ? { label: `Put letter ${hand + 1} here`, go: () => put(hand, read.id) } : null) : null;
  const keys = [
    { label: "Turn", name: "Turn it over", off: !letter, go: () => turn(side === "front" ? "back" : "front") },
    { label: "Lamp", name: "Hold it to the lamp", on: side === "lamp" && Boolean(letter), off: !letter, go: () => turn(side === "lamp" ? "front" : "lamp") },
    ...(act ? [] : [{ label: "Hint", go: hint }, { label: "How", name: "How it’s done", go: () => { setSaid(null); setLooked(null); setRule(rule === null ? 0 : (rule + 1) % (RULES.length + 1)); } }]),
  ];
  const tight = plan.brief, title = read ? read.who : `Night ${night.id}: ${night.title}`;
  const { w: readyW, h: readyH } = plan.envelope, drawReady = useCallback((p) => ready(p, readyW, readyH), [readyW, readyH]);
  const { lamp } = plan, lampBox = { x: lamp.x - 22, y: lamp.y - 14, w: 44, h: 24 };

  return (
    <div ref={rootRef} className="st-office-desk" data-reads={reads || undefined} data-many={tight || undefined} data-note={(note && !read) || undefined} onPointerDownCapture={() => { dragged.current = false; }}>
      <div data-desk="" style={place({ x: plan.desk.x, y: plan.tray[0].y - 4, w: plan.desk.w, h: plan.desk.y + plan.desk.h - plan.tray[0].y + 4 })} />
      <button type="button" data-lamp="" tabIndex={-1} aria-hidden="true" onClick={() => turn(side === "lamp" ? "front" : "lamp")} className="st-hand" style={place(lampBox)} />
      {letter ? (
        <div className="st-office-hand" data-up={side === "lamp" || undefined} data-away={carried === hand || undefined} style={place(plan.envelope)}>
          <Envelope letter={letter} number={hand + 1} side={side} box={plan.envelope} scale={scale} />
          <button type="button" data-lamp={side === "lamp" ? "" : undefined} aria-label={side === "front" ? `Letter ${hand + 1}, front. Turn it over` : `Letter ${hand + 1}, ${side === "back" ? "back" : "against the lamp"}. Turn it to the front`} onClick={() => { if (!dragged.current) turn(side === "front" ? "back" : "front"); }} onPointerDown={(event) => carry(event, hand)} className="st-hand" />
        </div>
      ) : null}
      {left ? null : <button type="button" tabIndex={-1} aria-hidden="true" onClick={send} className="st-hand st-office-ready" style={place(plan.envelope)}><Drawn w={plan.envelope.w} h={plan.envelope.h} scale={scale} draw={drawReady} /></button>}
      <div role="group" aria-label="Letters on the desk">
        {night.letters.map((_, index) => {
          if (placed[index] !== undefined) return null;
          return <button key={index} type="button" data-desk="" aria-pressed={index === hand} aria-label={`Letter ${index + 1}${back[index] ? ", came back" : ""}`} onClick={() => { if (dragged.current) return; postSound(false); quiet(); pick(index); }} onPointerDown={(event) => carry(event, index)} className="st-hand st-office-small" style={place(plan.tray[index])}><Small w={plan.tray[index].w} h={plan.tray[index].h} scale={scale} n={index + 1} state={index === hand ? "hand" : ""} back={Boolean(back[index])} /></button>;
        })}
      </div>
      <div className="st-office-says" style={place(plan.says)}>
        <h2 data-long={title.length > 26 || undefined}><Cut>{title}</Cut></h2>
        <p role="status" className={note && !read ? "st-hand-ink" : undefined} data-long={words.length > (note ? 120 : 150) || undefined}>{words}</p>
      </div>
      {left ? keys.map((key, i) => (
        <div key={key.label} className="st-bench-keys" data-fill style={place(plan.keys[i])}><button type="button" aria-label={key.name} aria-pressed={key.on === undefined ? undefined : key.on} aria-disabled={key.off || undefined} onClick={() => (key.off ? null : key.go())} className="st-hand st-button">{key.label}</button></div>
      )) : null}
      {act ? <div className="st-bench-keys" data-fill style={place(left ? plan.put : plan.send)}><button type="button" data-ready="" onClick={act.go} className="st-hand st-button">{act.label}</button></div>
        : !left ? <div className="st-bench-keys" data-fill style={place(plan.send)}><button ref={sendRef} type="button" data-ready="" onClick={send} className="st-hand st-button">Send the round</button></div> : null}
      <ul aria-label="Pigeonholes">
        {holes.map((hole, i) => {
          const box = plan.holes[i], inside = insideOf(hole.id), delivered = inside !== null && sent.includes(inside), not = hand !== null && inside === null && back[hand]?.includes(hole.id), slot = Math.min(box.pit.w - 6, 30);
          return (
            <li key={hole.id}>
              <button type="button" data-hole={hole.id} data-over={over === hole.id || undefined} data-looked={looked === hole.id || undefined} aria-pressed={reads ? undefined : looked === hole.id} aria-disabled={(reads && delivered) || undefined} onClick={() => press(hole.id)} onPointerDown={(event) => { if (inside !== null) carry(event, inside); }} className={`st-office-hole ${reads && delivered ? "" : "st-hand"} ${inside !== null && !delivered ? "is-held" : ""}`} style={place(box)}>
                <span className="st-office-pit" style={{ height: box.pit.h * scale }}>
                  {inside !== null ? <><span className="sr-only">{`Holds letter ${inside + 1}${delivered ? ", delivered" : ""}. `}</span>{carried === inside ? null : <Small w={slot} h={box.pit.h - 1} scale={scale} n={inside + 1} state={delivered ? "sent" : ""} />}</> : null}
                  {not ? <i>{`Not ${hand + 1}`}</i> : null}
                </span>
                <span className="st-office-lip" style={{ height: box.lip.h * scale }}>
                  {tight ? <><span className="sr-only">{`${hole.name}, ${hole.who}`}</span><b aria-hidden="true">{shortOf(hole)[0]}</b><span aria-hidden="true">{shortOf(hole)[1]}</span></> : <><b>{hole.name}</b><span>{hole.who}</span></>}{reads ? <span>{aboutHole(hole, Number(night.id))}</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {carried !== null ? <div className="st-office-carried" style={{ translate: `${at.current.x}px ${at.current.y}px` }}><Small w={32} h={21} scale={scale} n={carried + 1} /></div> : null}
    </div>
  );
}
