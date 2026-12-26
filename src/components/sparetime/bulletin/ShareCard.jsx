import { useState } from "react";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import RadioScene from "@/components/sparetime/radio/RadioScene";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { programEntry } from "@/lib/machine";
import { pauseRadio, playRadio, selectStation, useRadio } from "@/lib/playback";
import { DIAL_GAP, findStation, stationIndex } from "@/lib/radio-stations";

const CARD = "max-w-[24rem] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] p-3 text-[var(--st-ink)]";
const LONG = 280; // characters of a note shown before "Read the rest"

function Station({ station }) {
  const radio = useRadio();
  const on = radio.playing && radio.stationId === station.id;
  const tune = () => {
    if (on) return pauseRadio();
    selectStation(station.id);
    playRadio();
  };
  return (
    <div className={`${CARD} space-y-3`}>
      <RadioScene station={station} playing={on} position={stationIndex(station.id) * DIAL_GAP} between={false} moment={on ? radio.moment : null} />
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{station.name}</p>
          <p className="text-sm leading-snug text-[var(--st-ink-soft)]">Radio. {station.about}</p>
        </div>
        <button type="button" aria-label={on ? `Stop ${station.name}` : `Tune in to ${station.name}`} onClick={tune} className="st-hand st-button shrink-0">{on ? "Stop" : "Tune in"}</button>
      </div>
    </div>
  );
}

function Note({ title, text }) {
  const [whole, setWhole] = useState(false);
  const long = [...text].length > LONG;
  const shown = long && !whole ? `${[...text].slice(0, LONG).join("").trimEnd()}…` : text;
  return (
    <div className={CARD}>
      <p className="flex items-center gap-2 text-sm text-[var(--st-ink-soft)]"><ProgramGlyph program={programEntry("notes")} />From Notes</p>
      {title ? <p className="mt-2 break-words text-[16px] font-semibold leading-snug">{title}</p> : null}
      {text ? <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{shown}</p> : null}
      {long ? <button type="button" aria-expanded={whole} onClick={() => setWhole(!whole)} className="st-hand mt-1 min-h-[2rem] text-sm underline underline-offset-4">{whole ? "Show less" : "Read the rest"}</button> : null}
    </div>
  );
}

function Result({ id, title }) {
  const openFrom = useOpenFrom("bulletin");
  const program = programEntry(id);
  return (
    <div className={`${CARD} flex items-center gap-3`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--st-radius)] border border-[var(--st-line)]"><ProgramGlyph program={program} size={24} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-[var(--st-ink-soft)]">{program.name}</p>
        <p className="break-words text-[16px] font-semibold leading-snug">{title}</p>
      </div>
      <button type="button" aria-label={`Open ${program.name}`} onClick={() => openFrom(id, {})} className="st-hand st-button shrink-0">Open</button>
    </div>
  );
}

/** Something shared from Sparetime, ready to use: a station to hear, a note to read, a result and its game. */
export default function ShareCard({ share }) {
  if (share.kind === "note") return <Note title={share.title} text={share.text} />;
  if (share.kind === "result" && programEntry(share.id)) return <Result id={share.id} title={share.title} />;
  const station = share.kind === "radio" ? findStation(share.id) : null;
  if (station) return <Station station={station} />;
  return <p className="text-sm text-[var(--st-ink-soft)]">Something was shared here that this version of Sparetime doesn’t have.</p>;
}
