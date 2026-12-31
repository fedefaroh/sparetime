import { useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import { useMen } from "@/hooks/useMen";
import { LEVELS, LEVEL_NAMES, other } from "@/lib/chess-logic";
import { MEN, waysOf } from "@/lib/chess-men";
import { recordLine } from "@/lib/chess-records";
import { knockSound } from "@/lib/game-sounds";

const WAYS = {
  p: ["Pawn", "One square forward, or two on its first move. It takes on the slant. At the far end it becomes another piece."],
  r: ["Rook", "Any way straight, as far as it’s clear."],
  n: ["Knight", "Two squares one way and one to the side. It’s the only one that jumps."],
  b: ["Bishop", "Any way on the slant, as far as it’s clear."],
  q: ["Queen", "Straight or on the slant, as far as it’s clear."],
  k: ["King", "One square any way, but never into danger. Trap the other one and you win."],
};

function Keys({ box, place, label, options, value, onChange }) {
  return <div role="group" aria-label={label} className="st-bench-keys" data-fill style={place(box)}>{options.map(([id, words]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => { knockSound(0.2); onChange(id); }} className="st-hand st-button">{words}</button>)}</div>;
}

/** How one goes, on a corner of a board. */
function Way({ type, color, size, scale }) {
  const man = useMen(size, scale), { goes, takes } = waysOf(type), has = (list, x, y) => list.some(([a, b]) => a === x && b === y);
  return (
    <div aria-hidden="true" className="st-hearth-way" style={{ width: size * scale * 5 }}>
      {Array.from({ length: 25 }, (_, i) => { const [x, y] = [(i % 5) - 2, Math.floor(i / 5) - 2]; return <span key={i} data-dark={i % 2 || undefined} data-can={has(goes, x, y) ? "go" : has(takes, x, y) ? "take" : undefined} style={{ height: size * scale }}>{i === 12 ? <i style={man(type, color)} /> : null}</span>; })}
    </div>
  );
}

/** The box the men live in, open before a game: who to play, how strong and which side, and how each man goes. Starts on the last game's choices. */
export default function Box({ plan, place, last, playing, records, onStart, onCancel }) {
  const [against, setAgainst] = useState(playing && !last ? "friend" : "computer"), [level, setLevel] = useState(last?.level ?? "easy"), [side, setSide] = useState(last ? other(last.side) : "w"), [shown, setShown] = useState("n");
  const { men, scale, ways } = plan, man = useMen(men?.size ?? 22, scale), computer = against === "computer", [startAt, backAt] = plan.keys, color = computer ? side : "w", [name, how] = WAYS[shown];
  const small = ways ? Math.min(30, Math.floor(ways.h / 5), Math.floor((ways.w * 0.6) / 5)) : 0;
  return (
    <section aria-label="New game">
      {plan.title ? <h2 className="st-hearth-title" style={place(plan.title)}><Cut>New game</Cut></h2> : null}
      {men ? <div role="group" aria-label="How each piece moves">{MEN.map((type, i) => <button key={type} type="button" aria-label={WAYS[type][0]} aria-pressed={shown === type} onClick={() => { knockSound(0.15); setShown(type); }} className="st-hand st-hearth-pick" style={place(men.each[i])}><span style={man(type, color)} /></button>)}</div> : null}
      <Keys box={plan.who} place={place} label="Play against" options={[["computer", "Computer"], ["friend", "A friend"]]} value={against} onChange={setAgainst} />
      {computer ? <Keys box={plan.level} place={place} label="Level" options={LEVELS.map((id) => [id, LEVEL_NAMES[id]])} value={level} onChange={setLevel} /> : <p className="st-hearth-turns" style={place(plan.level)}>Take turns on this screen</p>}
      {computer ? <Keys box={plan.side} place={place} label="You play" options={[["w", "White"], ["b", "Black"]]} value={side} onChange={setSide} /> : null}
      <div className="st-bench-keys" data-fill style={place(onCancel ? startAt : { ...startAt, w: backAt.x + backAt.w - startAt.x })}><button type="button" data-ready="" data-first="" onClick={() => onStart(computer ? { side: other(side), level } : null)} className="st-hand st-button">Start</button></div>
      {onCancel ? <div className="st-bench-keys" data-fill style={place(backAt)}><button type="button" onClick={onCancel} className="st-hand st-button">{playing ? "Keep playing" : "Back"}</button></div> : null}
      <div className="st-hearth-says" data-roomy={ways ? undefined : ""} style={place(plan.says)}>
        <p>{computer ? recordLine(records, level) : "White goes first."}</p>
        {playing ? <p>Starting ends the game you’re playing.</p> : null}
        {!ways && men ? <p aria-live="polite"><b>{name}.</b> {how}</p> : null}
      </div>
      {ways ? <div className="st-hearth-ways" style={place(ways)}><Way type={shown} color={color} size={small} scale={scale} /><p aria-live="polite"><b>{name}</b>{how}</p></div> : null}
    </section>
  );
}
