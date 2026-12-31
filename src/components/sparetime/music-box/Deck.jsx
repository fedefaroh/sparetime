import { useCallback, useEffect, useRef } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import Crank from "@/components/sparetime/music-box/Crank";
import { useComb } from "@/components/sparetime/music-box/useComb";
import { PACES, barSteps } from "@/lib/music-box";
import { isLidStrip, titleOf } from "@/lib/music-box-saved";
import { drawDeck, planDeck } from "@/lib/music-works";
import { Light } from "@/lib/night-drive-light";
import { isHeard } from "@/lib/system-sounds";

const FAR = 5; // how far, in CSS pixels, a press moves before it's pulling the paper
const OPENS = 620; // ms for the curtain to come across and part again

/** The strip that's in the box, going by under the comb, and what turns it. With `eager` it starts once the curtain's up. */
export default function Deck({ plan, place, strip, pace, joined, still, eager, turning, onPace, onPaper }) {
  const { deck, crank, says, keys } = plan.box, { scale, wide } = plan, { step } = planDeck(deck.w, deck.h), last = useRef(null), dragged = useRef(false);
  const comb = useComb({ strip, pace, joined, still, stepWidth: step * scale, onPluck: (tooth, after = 0) => turning.ring(tooth, performance.now() / 1000, after), onGo: (steps) => turning.go(steps), onPlace: (to) => turning.moveTo(to) });
  const { play } = comb;
  useEffect(() => {
    turning.moveTo(-0.5);
    if (!eager) return undefined;
    const timer = setTimeout(() => play(), still ? 60 : OPENS);
    return () => clearTimeout(timer);
  }, [turning, eager, still, play]);
  const paint = useCallback((target) => {
    const look = `${turning.place.toFixed(2)} ${turning.gone.toFixed(2)} ${Array.from(turning.rang, (_, tooth) => Math.round(turning.rung(tooth) * 20)).join()}`;
    if (last.current?.look === look && last.current.target === target) return false;
    last.current = { look, target };
    const light = new Light(deck.w, deck.h);
    drawDeck(light, strip, { place: turning.place, gone: still ? 0 : turning.gone, rung: turning.rung });
    light.onto(target);
    return true;
  }, [deck.w, deck.h, strip, turning, still]);
  /** Pulling the paper to the left draws it through, and it plays. A press lays it out. */
  const pull = (event) => {
    if (event.button !== 0) return;
    const { pointerId, currentTarget: one } = event;
    let x = event.clientX;
    const from = x;
    dragged.current = false;
    one.setPointerCapture(pointerId);
    const follow = (e) => {
      if (!dragged.current && Math.abs(e.clientX - from) < FAR) return;
      dragged.current = true;
      comb.turn((x - e.clientX) / (step * scale));
      x = e.clientX;
    };
    const drop = () => { one.removeEventListener("pointermove", follow); one.removeEventListener("pointerup", drop); one.removeEventListener("pointercancel", drop); };
    one.addEventListener("pointermove", follow);
    one.addEventListener("pointerup", drop);
    one.addEventListener("pointercancel", drop);
  };
  const next = PACES[(PACES.findIndex(([id]) => id === pace) + 1) % PACES.length][0], speed = PACES.find(([id]) => id === pace)[1], locked = isLidStrip(strip);
  const words = !isHeard("apps") ? "Sound for apps is off in Settings." : strip.holes.length ? (locked ? `${strip.by}.` : `${strip.bars} bars, in ${strip.beats === 3 ? "threes" : "fours"}.`) : "Nothing’s punched in it yet.";
  return (
    <>
      <button type="button" aria-label="The paper. Pull it to the left to play it, or press to lay it out." className="st-hand st-deck" style={place(deck)} onPointerDown={pull} onClick={() => { if (!dragged.current) onPaper(); }}><Picture box={deck} scale={scale} paint={paint} idle={30} /></button>
      <Crank crankRef={comb.crankRef} size={crank.w} scale={scale} steps={barSteps(strip)} onTurn={comb.turn} style={place(crank)} />
      <div className="st-box-says" style={place(says)}><h2><Cut room={says.w * scale - 6}>{titleOf(strip)}</Cut></h2><p role="status">{words}</p></div>
      <div className="st-bench-keys" data-fill style={place(keys)}>
        <button type="button" data-ready="" onClick={() => (comb.playing ? comb.stop() : comb.play())} className="st-hand st-button">{comb.playing ? "Stop" : "Play"}</button>
        <button type="button" aria-label={`Speed: ${speed}. Press for ${next}.`} onClick={() => onPace(next)} className="st-hand st-button">{speed}</button>
        <button type="button" aria-label={locked ? "Lay the paper out" : "Lay the paper out and punch it"} onClick={onPaper} className="st-hand st-button">{wide ? "The paper" : "Paper"}</button>
      </div>
    </>
  );
}
