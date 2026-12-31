import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import Small from "@/components/sparetime/night-post/Small";
import { postSound } from "@/lib/game-sounds";
import { NIGHTS } from "@/lib/night-post-letters";
import { holeOf } from "@/lib/night-post-people";
import { keepNight, newNight, nightOf } from "@/lib/night-post-saved";
import { createRound } from "@/lib/post-round";

/** By morning: Ines goes round on her bicycle, and at each house you hear what came of its letter. */
export default function Round({ plan, place, night, post, still, onKeep, onOpen, onBack }) {
  const { scene, scale, stops, keys } = plan, { letters } = night, [stop, setStop] = useState(null), start = useRef(null), mainRef = useRef(null);
  const round = useMemo(() => createRound(plan, { ids: letters.map(({ to }) => to), snow: night.id === "9", at: start.current }), [plan, letters, night.id]);
  const paint = useCallback((target, time) => round.paint(target, time / 1000, still), [round, still]);
  useEffect(() => { mainRef.current?.focus({ preventScroll: true }); }, []);
  const [turn, setTurn] = useState(0); // with nothing moving, going somewhere draws it again
  const go = (to) => { postSound(to !== null); start.current = to; round.go(to); setStop(to); setTurn(turn + 1); };
  const last = stop === letters.length - 1, next = NIGHTS[NIGHTS.indexOf(night) + 1], house = stop === null ? null : holeOf(letters[stop].to);
  const main = !last ? { label: stop === null ? "Follow the round" : "Next house", go: () => go(stop === null ? 0 : stop + 1) } : next ? { label: `${nightOf(post, next.id).done ? "Read" : "Go to"} night ${next.id}`, go: () => onOpen(next.id) } : { label: "The sorting room", go: onBack };
  return (
    <div className="st-office-round">
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => { if (!last) main.go(); }} className={last ? "" : "st-hand"} style={place(scene)}><Picture key={still ? `still ${turn}` : "moving"} box={scene} scale={scale} paint={paint} idle={12} still={still} /></button>
      <div className="st-office-says" style={place(plan.says)}>
        <h2><Cut>{house ? house.who : `Night ${night.id}, by morning`}</Cut></h2>
        <p role="status" className={house ? undefined : "st-hand-ink"}>{house ? <><b>{house.name}. </b>{letters[stop].after}</> : night.dawn}</p>
      </div>
      <div role="group" aria-label="The letters delivered">
        {letters.map(({ to }, i) => <button key={to} type="button" aria-pressed={i === stop} aria-label={`Letter ${i + 1}: ${holeOf(to).who}, ${holeOf(to).name}`} onClick={() => go(i)} className="st-hand st-office-small st-office-stop" style={place(stops[i])}><Small w={stops[i].w} h={stops[i].h} scale={scale} n={i + 1} state={stop !== null && i < stop ? "sent" : ""} /></button>)}
      </div>
      <div className="st-bench-keys" data-fill style={place(keys[0])}><button ref={mainRef} type="button" data-ready="" onClick={main.go} className="st-hand st-button">{main.label}</button></div>
      <div className="st-bench-keys" data-fill style={place(keys[1])}><button type="button" onClick={() => onKeep(keepNight(post, night.id, { ...newNight(), done: true }))} className="st-hand st-button">Sort it again</button></div>
    </div>
  );
}
