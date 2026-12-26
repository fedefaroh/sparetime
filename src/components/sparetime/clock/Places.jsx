import { useRef, useState } from "react";
import { X } from "lucide-react";
import SkyPane from "@/components/sparetime/clock/SkyPane";
import { MOST } from "@/lib/clock-core";
import { clockText } from "@/lib/clock-format";
import { findPlace, searchPlaces, timeThere } from "@/lib/clock-places";
import { addPlace, removePlace } from "@/lib/clock-store";

function AddPlace({ places }) {
  const [text, setText] = useState("");
  const [said, setSaid] = useState("");
  const inputRef = useRef(null);
  const found = searchPlaces(text, places);
  const add = (place) => {
    addPlace(place.key);
    setSaid(`${place.name} added.`);
    setText("");
    inputRef.current?.focus();
  };
  return (
    <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); if (found[0]) add(found[0]); }}>
      <label className="block text-[15px]">
        <span className="mb-1 block font-semibold">Add a city</span>
        <input ref={inputRef} type="search" value={text} autoComplete="off" onChange={(event) => { setText(event.target.value); setSaid(""); }} className="h-11 w-full border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-[16px]" />
      </label>
      {found.length ? (
        <ul aria-label="Cities found" className="overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-line)]">
          {found.map((place) => (
            <li key={place.key} className="border-b border-[var(--st-line)] last:border-0">
              <button type="button" onClick={() => add(place)} className="st-hand flex min-h-11 w-full items-center px-3 text-left text-[15px] hover:bg-[var(--st-hover)]">{place.key}</button>
            </li>
          ))}
        </ul>
      ) : null}
      <p role="status" className={text.trim() && !found.length ? "text-[15px]" : "sr-only"}>{text.trim() && !found.length ? "Not on the list. Try the nearest big city, or the country." : said}</p>
    </form>
  );
}

/** The time in each place, from the furthest behind to the furthest ahead. */
export default function Places({ places, moment, hour24 }) {
  const rows = places.map((key) => ({ ...findPlace(key), there: timeThere(findPlace(key), moment) })).sort((a, b) => (a.there?.minutes ?? 0) - (b.there?.minutes ?? 0) || a.name.localeCompare(b.name));
  return (
    <section aria-labelledby="clock-places" className="space-y-4">
      <h3 id="clock-places" className="text-[1.125rem] font-semibold">Other places</h3>
      {rows.length ? (
        <ul>
          {rows.map(({ key, name, region, there }) => (
            <li key={key} className="flex items-center gap-3 border-b border-[var(--st-line)] py-2">
              {there ? <SkyPane part={there.part} /> : null}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span title={region ? key : undefined} className="min-w-0 truncate text-[15px] font-semibold">{name}</span>
                  <span className="shrink-0 text-[16px] font-semibold tabular-nums">{there ? clockText(there.hour, there.minute, hour24) : ""}</span>
                </span>
                <span className="flex justify-between gap-2 text-sm text-[var(--st-ink-soft)]">
                  <span>{there?.apart ?? "This browser doesn’t know the time there."}</span>
                  <span className="shrink-0">{there ? there.day || there.partWord : ""}</span>
                </span>
              </span>
              <button type="button" aria-label={`Remove ${name}`} onClick={() => removePlace(key)} className="st-hand st-button st-button-quiet -mr-2 px-2.5 text-[var(--st-ink-soft)]"><X aria-hidden="true" className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-[var(--st-ink-soft)]">Keep the time of anywhere that matters to you, beside your own.</p>
      )}
      {places.length < MOST.places ? <AddPlace places={places} /> : null}
    </section>
  );
}
