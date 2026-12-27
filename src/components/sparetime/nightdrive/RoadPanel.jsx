import { useId, useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { SURFACES } from "@/lib/night-drive-laid";
import { ADD, LAMPS, LEAST_LONG, LIES, LONGEST_PLACE_NAME, MOST_HERE, MOST_LONG, MOST_PIECES, MOST_THINGS, MOST_TURN, SIDES, kindsOf, liesFor, tidyWords } from "@/lib/night-drive-maker";
import { THING_GROUPS, THINGS, fitsHere, thingOf } from "@/lib/night-drive-things";

const FIELD = "block min-h-[2.75rem] w-full max-w-sm rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-base";
export const turnText = (turn) => (Math.abs(turn) < 0.5 ? "Straight on" : `${Math.round(Math.abs(turn))}° ${turn > 0 ? "right" : "left"}`);
export const climbText = (climb) => (Math.abs(climb) < 0.5 ? "Level" : `${climb > 0 ? "Up" : "Down"} ${Math.round(Math.abs(climb))} metres`);

/** One thing to slide. However long you slide it, it's one change: `onSlide(value, going)`. */
function Slide({ label, value, words, low, high, step = 1, onSlide, onRest }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-[15px]"><span className="font-semibold">{label}</span> <span className="tabular-nums">{words}</span></label>
      <input id={id} type="range" min={low} max={high} step={step} value={value} aria-valuetext={words} onChange={(event) => onSlide(Number(event.target.value))} onPointerUp={onRest} onBlur={onRest} className="st-hand block h-11 w-full accent-[var(--st-ink)]" />
    </div>
  );
}
/** A name, kept when you've finished typing it. */
function Called({ label, value, placeholder, onChange }) {
  const [text, setText] = useState(null);
  const keep = () => {
    if (text !== null && tidyWords(text, LONGEST_PLACE_NAME) !== value) onChange(tidyWords(text, LONGEST_PLACE_NAME));
    setText(null);
  };
  return (
    <label className="block space-y-2">
      <span className="block text-[15px] font-semibold">{label}</span>
      <input type="text" value={text ?? value} maxLength={LONGEST_PLACE_NAME} autoComplete="off" placeholder={placeholder} onChange={(event) => setText(event.target.value)} onBlur={keep} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} className={FIELD} />
    </label>
  );
}

function Add({ count, onAdd }) {
  const full = count >= MOST_PIECES;
  return (
    <div role="group" aria-label="Add a piece" className="space-y-2">
      <p className="text-[15px] text-[var(--st-ink-soft)]">{full ? `${MOST_PIECES} pieces is as many as there can be.` : "It goes on after the piece that’s picked, with the same things beside it."}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {ADD.map(([id, name]) => <button key={id} type="button" disabled={full} onClick={() => onAdd(id)} className="st-hand st-button">{name}</button>)}
      </div>
    </div>
  );
}

function Shape({ piece, first, last, only, full, onShape, onRest, onMove, onCopy, onTakeOut }) {
  const steep = Math.round((MOST_LONG * 0.2) / 1.5);
  return (
    <>
      <div className="grid gap-x-6 gap-y-1 sm:grid-cols-3">
        <Slide label="How long" value={Math.round(piece.long)} words={`${Math.round(piece.long)} metres`} low={LEAST_LONG} high={MOST_LONG} step={5} onSlide={(long) => onShape({ long }, "long")} onRest={onRest} />
        <Slide label="Which way" value={Math.round(piece.turn)} words={turnText(piece.turn)} low={-MOST_TURN} high={MOST_TURN} step={5} onSlide={(turn) => onShape({ turn }, "turn")} onRest={onRest} />
        <Slide label="Up or down" value={Math.round(piece.climb)} words={climbText(piece.climb)} low={-steep} high={steep} onSlide={(climb) => onShape({ climb }, "climb")} onRest={onRest} />
      </div>
      <p className="text-[15px] text-[var(--st-ink-soft)]">{piece.join ? "This one brings the road home by itself. Change its shape and it’s yours." : "You can also drag the ring on the map. A sharp bend or a steep hill makes itself longer if it has to."}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={piece.join || first} onClick={() => onMove(-1)} className="st-hand st-button">Put it earlier</button>
        <button type="button" disabled={piece.join || last} onClick={() => onMove(1)} className="st-hand st-button">Put it later</button>
        <button type="button" disabled={piece.join || full} onClick={onCopy} className="st-hand st-button">Another like it</button>
        <button type="button" disabled={only} onClick={onTakeOut} className="st-hand st-button">Take it out</button>
      </div>
    </>
  );
}

function Beside({ piece, name, onShape }) {
  const kinds = kindsOf(piece.side);
  const lies = liesFor(piece.side).map((id) => [id, LIES[id]]);
  return (
    <>
      <Choice label="What’s beside it" options={Object.entries(SIDES).map(([id, [label]]) => [id, label])} value={piece.side} onChange={(side) => onShape({ side })} />
      {kinds ? <Choice label={piece.side === "wood" ? "Trees" : piece.side === "street" ? "Street" : "Which part"} options={Object.entries(kinds)} value={piece.kind} onChange={(kind) => onShape({ kind })} /> : null}
      {lies.length > 1 ? (
        <>
          <Choice label={piece.side === "bridge" ? "Under it, on the left" : "On the left"} options={lies} value={piece.left} onChange={(left) => onShape({ left })} />
          <Choice label={piece.side === "bridge" ? "Under it, on the right" : "On the right"} options={lies} value={piece.right} onChange={(right) => onShape({ right })} />
        </>
      ) : null}
      <Choice label="Street lamps" options={Object.entries(LAMPS)} value={piece.lamps} onChange={(lamps) => onShape({ lamps })} />
      <Called key={piece.id} label="What it’s called" value={piece.name} placeholder={name} onChange={(called) => onShape({ name: called })} />
    </>
  );
}

function Laid({ piece, same, onShape, onAll }) {
  return (
    <>
      <Choice label="What it’s laid with" options={Object.entries(SURFACES).map(([id, { name }]) => [id, name])} value={piece.laid} onChange={(laid) => onShape({ laid })} />
      <p className="text-[15px]">{SURFACES[piece.laid].about}</p>
      <button type="button" disabled={same} onClick={onAll} className="st-hand st-button">The whole road like this</button>
    </>
  );
}

function Things({ piece, all, picked, onPick, onPut, onThings, onRest }) {
  const [group, setGroup] = useState(THING_GROUPS[0]);
  const { things } = piece;
  const one = things[picked] ?? null;
  const about = one && thingOf(one.kind);
  const change = (part, key) => onThings(things.map((each) => (each === one ? { ...each, ...part } : each)), key);
  const sides = about ? [0, 1].filter((side) => fitsHere(about, piece, side)) : [];
  const [full, here] = [all.length >= MOST_THINGS, things.length >= MOST_HERE];
  return (
    <>
      {things.length ? (
        <div role="group" aria-label="Standing here" className="space-y-2">
          <p className="text-[15px] font-semibold">Standing here</p>
          <div className="flex flex-wrap gap-2">
            {things.map(({ kind, name }, i) => <button key={`${i}-${kind}`} type="button" aria-pressed={i === picked} onClick={() => onPick(i)} className={`st-hand st-button ${i === picked ? "st-on" : ""}`}>{name || thingOf(kind).name}</button>)}
          </div>
        </div>
      ) : null}
      {one ? (
        <div className="space-y-3 border-y border-[var(--st-line)] py-3">
          <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            <Slide label="How far along" value={Math.round(one.at)} words={`${Math.round(one.at)} metres`} low={0} high={Math.floor(piece.long)} step={2} onSlide={(at) => change({ at }, "at")} onRest={onRest} />
            {about.far > about.near ? <Slide label="How far back" value={Math.abs(one.out)} words={`${Math.round(Math.abs(one.out))} metres`} low={about.near} high={about.far} step={0.5} onSlide={(out) => change({ out: Math.sign(one.out) * out }, "out")} onRest={onRest} /> : null}
          </div>
          {sides.length > 1 ? <Choice label="Which side" options={[["left", "Left"], ["right", "Right"]]} value={one.out > 0 ? "right" : "left"} onChange={(side) => change({ out: Math.abs(one.out) * (side === "right" ? 1 : -1) })} /> : null}
          <Called key={`${piece.id}-${picked}-${one.kind}`} label="What it’s called" value={one.name} placeholder={about.name} onChange={(name) => change({ name })} />
          <button type="button" onClick={() => { onThings(things.filter((each) => each !== one)); onPick(null); }} className="st-hand st-button">Take it away</button>
        </div>
      ) : null}
      <Choice label="Put something here" options={THING_GROUPS.map((each) => [each, each])} value={group} onChange={setGroup} />
      <div role="group" aria-label={group} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {THINGS.filter((thing) => thing.group === group).map((thing) => {
          const fits = fitsHere(thing, piece, 0) || fitsHere(thing, piece, 1);
          return <button key={thing.kind} type="button" disabled={full || here || !fits || (thing.one && all.some(({ kind }) => kind === thing.kind))} onClick={() => onPut(thing.kind)} className="st-hand st-button">{thing.name}</button>;
        })}
      </div>
      <p className="text-[15px] text-[var(--st-ink-soft)]">{full ? `${MOST_THINGS} things is as many as a road can have.` : here ? "There’s no more room here. Try another piece." : HINTS[group] ?? "What’s greyed out doesn’t go with what’s beside the road here."}</p>
    </>
  );
}
const HINTS = {
  "The sea": "These need the sea on one side of the road.",
  "Seen from far off": "A waterfall needs a rock face and a lake needs a drop. There can be one lighthouse, one mast and one lake.",
  "From the airfield": "A runway only crosses where the road goes over the airfield.",
};

/** What's under each of the Road Maker's tabs. */
export default function RoadPanel({ tab, ...props }) {
  const Panel = { add: Add, shape: Shape, beside: Beside, laid: Laid, things: Things }[tab];
  return <Panel {...props} />;
}
