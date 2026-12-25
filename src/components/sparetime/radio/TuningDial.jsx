import { useRef } from "react";
import { DIAL_END, DIAL_GAP, STATIONS, readDial } from "@/lib/radio-stations";

/**
 * The dial. Dragging it passes through static between stations and settles on the nearest
 * one when let go. Keys, and anything else that nudges it, go from station to station.
 */
export default function TuningDial({ position, index, onTurn, onSettle }) {
  const held = useRef(false);
  const go = (next) => onSettle(Math.min(STATIONS.length - 1, Math.max(0, next)));
  const letGo = (event) => {
    if (!held.current) return;
    held.current = false;
    go(readDial(Number(event.currentTarget.value)).index);
  };

  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Previous station" disabled={index === 0} onClick={() => go(index - 1)} className="st-hand st-button px-3">
        <span aria-hidden="true">&larr;</span>
      </button>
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
        className="st-hand block h-11 min-w-0 flex-1 accent-[var(--st-ink)]"
      />
      <button type="button" aria-label="Next station" disabled={index === STATIONS.length - 1} onClick={() => go(index + 1)} className="st-hand st-button px-3">
        <span aria-hidden="true">&rarr;</span>
      </button>
    </div>
  );
}
