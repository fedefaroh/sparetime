import { useRef } from "react";
import { DIAL_END, DIAL_GAP, STATIONS, readDial } from "@/lib/radio-stations";

const HAND = 44; // how wide a finger's hold on the needle is, in CSS pixels

/**
 * The scale and its needle. Dragging passes through static between stations and settles on the nearest one when let go.
 * Keys, and anything else that nudges it, go from station to station. `from` is where the first station is and `span` how
 * far it is to the last, in CSS pixels.
 */
export default function TuningDial({ position, index, from, span, onTurn, onSettle }) {
  const held = useRef(false);
  const go = (next) => onSettle(Math.min(STATIONS.length - 1, Math.max(0, next)));
  const letGo = (event) => {
    if (!held.current) return;
    held.current = false;
    go(readDial(Number(event.currentTarget.value)).index);
  };

  return (
    <>
      <button type="button" aria-label="Previous station" disabled={index === 0} onClick={() => go(index - 1)} className="st-hand st-set-step"><i aria-hidden="true" /></button>
      <input
        type="range"
        min={0}
        max={DIAL_END}
        step={1}
        value={position}
        aria-label="Tuning dial"
        aria-valuetext={STATIONS[index].name}
        onPointerDown={() => { held.current = true; }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onBlur={letGo}
        onKeyDown={(event) => {
          const next = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: STATIONS.length - 1 }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          go(next);
        }}
        onChange={(event) => {
          const value = Number(event.target.value);
          if (held.current) onTurn(value);
          else go(value > index * DIAL_GAP ? index + 1 : index - 1);
        }}
        className="st-hand st-set-scale"
        style={{ left: from - HAND / 2, width: span + HAND, "--hand": `${HAND}px` }}
      />
      <i aria-hidden="true" className="st-set-needle" style={{ left: from + (position / DIAL_END) * span }} />
      <button type="button" aria-label="Next station" disabled={index === STATIONS.length - 1} onClick={() => go(index + 1)} className="st-hand st-set-step"><i aria-hidden="true" /></button>
    </>
  );
}
