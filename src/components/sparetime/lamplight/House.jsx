import { useEffect, useMemo, useRef, useState } from "react";
import Rooms, { spotName } from "@/components/sparetime/lamplight/Rooms";
import { houseSound, switchSound } from "@/lib/game-sounds";
import { LAMP, NEXT, NONE, ROOM, emptyHouse, hintFrom, lookAt, openHouse, setMark, solve } from "@/lib/lamplight";
import { isLit, keepMarks, marksOf, nextDark } from "@/lib/lamplight-saved";

const RULES = ["A lamp lights its own room, and every room in line with it, across and up and down, as far as the next wall.", "Light every room, but never let two lamps shine on each other.", "A wall with a number has exactly that many lamps right beside it: above, below, left and right. A wall without one says nothing.", "Press a room for a lamp. Press again for a mark, to remember there’s no lamp there. Every house can be worked out without guessing."];

/** A hint, with the reason. The rooms it means are ringed, and what it reasons from is dotted. */
function wordsFor({ why, at, squares, mark }, { plan, size }) {
  const room = spotName(squares[0], size);
  if (why === "wrong") return `The lamp in ${room} can’t be right.`;
  if (why === "enough") return `The ${plan[at]} in ${spotName(at, size)} has only just enough rooms left beside it, so ${squares.length > 1 ? "they all get" : "that one gets"} a lamp.`;
  if (why === "only") return squares[0] === at ? `Nothing else can light ${room}, so it needs a lamp of its own.` : `The room in ${spotName(at, size)} can only be lit from ${room}.`;
  if (mark === NONE && why === "number") return `No lamp in ${room}: the ${plan[at]} in ${spotName(at, size)} could never come out right.`;
  return `No lamp in ${room}: it would leave ${spotName(at, size)} dark for good.`;
}

/** One house. Everything placed is saved as it's placed. */
export default function House({ house: entry, place, valley, onKeep, onOpen, onBack }) {
  const house = useMemo(() => openHouse(entry.plan), [entry]);
  const answer = useMemo(() => solve(house).marks, [house]);
  const marks = marksOf(valley, entry);
  const look = useMemo(() => lookAt(house, marks), [house, marks]);
  const [before, setBefore] = useState([]); // earlier marks, for Undo
  const [hint, setHint] = useState(null);
  const nextRef = useRef(null);
  const finished = useRef(look.solved);
  const { solved } = look;
  const started = marks !== emptyHouse(entry);
  const next = nextDark(valley, entry.id);

  useEffect(() => {
    if (solved && !finished.current) nextRef.current?.focus({ preventScroll: true });
    finished.current = solved;
  }, [solved]);

  const keep = (after) => {
    setHint(null);
    onKeep(keepMarks(valley, entry, after, lookAt(house, after).solved));
  };
  const put = (at, mark) => {
    if (solved || marks[at] === mark) return;
    const after = setMark(marks, at, mark);
    if (mark === LAMP || marks[at] === LAMP) switchSound(mark === LAMP);
    if (lookAt(house, after).solved) houseSound();
    setBefore([...before, marks]);
    keep(after);
  };
  const undo = () => {
    if (!before.length || solved) return;
    setBefore(before.slice(0, -1));
    keep(before[before.length - 1]);
  };
  const clear = () => {
    if (!started) return;
    setBefore(solved ? [] : [...before, marks]);
    keep(emptyHouse(entry));
  };

  const over = [...look.over][0];
  const words = solved
    ? `${entry.name} is lit.`
    : hint
      ? hint.none ? "Nothing more to say from here. Every room left follows from your lamps." : wordsFor(hint, house)
      : look.clashes.size
        ? "Two lamps are shining on each other."
        : over !== undefined
          ? `The ${entry.plan[over]} in ${spotName(over, house.size)} has too many lamps.`
          : look.dark ? `${look.dark} ${look.dark === 1 ? "room" : "rooms"} still dark.` : "Every room is lit, but a number still needs its lamps.";
  const off = (yes) => (yes ? true : undefined);

  return (
    <div className="mx-auto space-y-3 [container-type:inline-size]" style={{ width: "min(100%, 36rem, max(19rem, calc(100dvh - 21rem)))" }}>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <button type="button" onClick={onBack} className="st-hand st-button st-button-quiet -ml-2.5">← The valley</button>
        <p className="text-sm text-[var(--st-ink-soft)]">{place.name}</p>
      </div>
      <div className="min-h-[4.25rem]">
        <h3 className="font-display text-[1.375rem] leading-tight">{entry.name}</h3>
        <p role="status" className="pt-1 text-[15px] leading-snug">{words}</p>
      </div>
      <Rooms house={house} marks={marks} look={look} hint={hint?.none ? null : hint} locked={solved} label={`${entry.name}, ${house.size} by ${house.size}`} onPress={(at) => put(at, NEXT[marks[at]])} onMark={(at) => put(at, marks[at] === NONE ? ROOM : NONE)} />
      <div className="flex flex-wrap items-center gap-2">
        {solved ? (
          <>
            {next ? <button ref={nextRef} type="button" onClick={() => onOpen(next.id)} className="st-hand st-button st-button-primary">{`Go to ${next.name}`}</button> : null}
            <button ref={next ? undefined : nextRef} type="button" onClick={onBack} className={`st-hand st-button ${next ? "" : "st-button-primary"}`}>See the valley</button>
            <button type="button" onClick={clear} className="st-hand st-button st-button-quiet ml-auto">Do it again</button>
          </>
        ) : (
          <>
            <button type="button" aria-disabled={off(!before.length)} onClick={undo} className="st-hand st-button">Undo</button>
            <button type="button" onClick={() => setHint(hintFrom(house, answer, marks) ?? { none: true, squares: [] })} className="st-hand st-button">Hint</button>
            <button type="button" aria-disabled={off(!started)} onClick={clear} className="st-hand st-button st-button-quiet ml-auto">Clear the house</button>
          </>
        )}
      </div>
      {isLit(valley, entry.id) && !solved ? <p className="text-sm text-[var(--st-ink-soft)]">Its windows stay lit in the valley while you do it again.</p> : null}
      <details className="text-[15px]">
        <summary className="st-hand flex min-h-[var(--st-touch)] w-fit cursor-pointer items-center font-semibold underline underline-offset-4">How it’s played</summary>
        <div className="space-y-2 pb-2">{RULES.map((text) => <p key={text}>{text}</p>)}</div>
      </details>
    </div>
  );
}
