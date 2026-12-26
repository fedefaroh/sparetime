import { useState } from "react";
import Drawing from "@/components/sparetime/bulletin/Drawing";
import Marked from "@/components/sparetime/bulletin/Marked";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import RadioScene from "@/components/sparetime/radio/RadioScene";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { PAGES } from "@/lib/internet-pages";
import { plainWords } from "@/lib/internet-web";
import { programEntry } from "@/lib/machine";
import { pauseRadio, playRadio, selectStation, useRadio } from "@/lib/playback";
import { DIAL_GAP, findStation, stationIndex } from "@/lib/radio-stations";

const CARD = "rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] p-3 text-[var(--st-ink)]";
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
    <div className={`${CARD} max-w-[24rem] space-y-3`}>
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

function Note({ title, text, words }) {
  const [whole, setWhole] = useState(false);
  const long = [...text].length > LONG;
  const shown = long && !whole ? `${[...text].slice(0, LONG).join("").trimEnd()}…` : text;
  return (
    <div className={`${CARD} max-w-[26rem]`}>
      <p className="flex items-center gap-2 text-sm text-[var(--st-ink-soft)]"><ProgramGlyph program={programEntry("notes")} />From Notes</p>
      {title ? <p className="mt-2 break-words text-[16px] font-semibold leading-snug"><Marked text={title} words={words} /></p> : null}
      {text ? <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed"><Marked text={shown} words={words} /></p> : null}
      {long ? <button type="button" aria-expanded={whole} onClick={() => setWhole(!whole)} className="st-hand st-tap-row mt-1 text-sm underline underline-offset-4">{whole ? "Show less" : "Read the rest"}</button> : null}
    </div>
  );
}

/** Something drawn here, and where to draw one of your own. */
function Made({ id, cells }) {
  const openFrom = useOpenFrom("bulletin");
  const program = programEntry(id);
  return (
    <div className={`${CARD} max-w-[15rem] space-y-3`}>
      <Drawing cells={cells} label={id === "pixel-draw" ? "A small drawing." : "A repeating pattern."} />
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-[var(--st-ink-soft)]"><ProgramGlyph program={program} />{program.name}</p>
        <button type="button" aria-label={`Open ${program.name}`} onClick={() => openFrom(id, {})} className="st-hand st-button st-button-quiet">Open</button>
      </div>
    </div>
  );
}

/** An article from Internet, to go and read. */
function Article({ id }) {
  const openFrom = useOpenFrom("bulletin");
  const { title, body } = PAGES[id];
  return (
    <div className={`${CARD} max-w-[26rem] space-y-2`}>
      <p className="flex items-center gap-2 text-sm text-[var(--st-ink-soft)]"><ProgramGlyph program={programEntry("internet")} />From Internet</p>
      <p className="text-[17px] font-semibold leading-snug">{title}</p>
      <p className="line-clamp-3 text-[15px] leading-relaxed">{plainWords(body.find((part) => typeof part === "string"))}</p>
      <button type="button" aria-label={`Read ${title}`} onClick={() => openFrom("internet", {}, { page: id })} className="st-hand st-button">Read it</button>
    </div>
  );
}

function Result({ id, title }) {
  const openFrom = useOpenFrom("bulletin");
  const program = programEntry(id);
  return (
    <div className={`${CARD} flex max-w-[24rem] items-center gap-3`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--st-radius)] border border-[var(--st-line)]"><ProgramGlyph program={program} size={24} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-[var(--st-ink-soft)]">{program.name}</p>
        <p className="break-words text-[16px] font-semibold leading-snug">{title}</p>
      </div>
      <button type="button" aria-label={`Open ${program.name}`} onClick={() => openFrom(id, {})} className="st-hand st-button shrink-0">Open</button>
    </div>
  );
}

/** Something shared from Sparetime, ready to use: a station, a note, a result, a drawing, or something to read. */
export default function ShareCard({ share, words }) {
  if (share.kind === "note") return <Note title={share.title} text={share.text} words={words} />;
  if (share.kind === "drawing" && programEntry(share.id)) return <Made id={share.id} cells={share.text} />;
  if (share.kind === "article" && Object.hasOwn(PAGES, share.id)) return <Article id={share.id} />;
  if (share.kind === "result" && programEntry(share.id)) return <Result id={share.id} title={share.title} />;
  const station = share.kind === "radio" ? findStation(share.id) : null;
  if (station) return <Station station={station} />;
  return <p className="text-sm text-[var(--st-ink-soft)]">Something was shared here that this version of Sparetime doesn’t have.</p>;
}
