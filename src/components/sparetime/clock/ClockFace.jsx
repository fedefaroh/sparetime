import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Held from "@/components/sparetime/clock/Held";
import Paper from "@/components/sparetime/clock/Paper";
import Shelf from "@/components/sparetime/clock/Shelf";
import Cut from "@/components/sparetime/home/Cut";
import { MOST } from "@/lib/clock-core";
import { clockText, momentText, weekdayDate } from "@/lib/clock-format";
import { findPlace, hereName, searchPlaces, timeThere } from "@/lib/clock-places";
import { drawShelfClock, drawWallClock } from "@/lib/clock-pieces";
import { fitShelves } from "@/lib/clock-room";
import { addPlace, removePlace } from "@/lib/clock-store";
import { dayPart } from "@/lib/day-part";

const STEP = 15;
const SPAN = 48 * 60; // today and tomorrow
const isDark = (part) => part === "night" || part === "evening";

function AddCity({ places, onAdd }) {
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  const found = searchPlaces(text, places);
  useEffect(() => inputRef.current.focus({ preventScroll: true }), []);
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (found[0]) onAdd(found[0]); }}>
      <input ref={inputRef} type="search" aria-label="A city" placeholder="Which city?" value={text} autoComplete="off" onChange={(event) => setText(event.target.value)} className="st-vera-line" />
      {found.length ? <ul aria-label="Cities found" className="st-vera-found">{found.map((place) => <li key={place.key}><button type="button" onClick={() => onAdd(place)} className="st-hand">{place.key}</button></li>)}</ul> : null}
      <p role="status">{text.trim() ? (found.length ? "" : "Not on the list. Try the nearest big city, or the country.") : "More than 300 are here. Its clock goes on your shelf and keeps its own time."}</p>
    </form>
  );
}

/** The time here on the wall clock, and in other places on the shelves. One of those can be held instead, and another moment tried on all of them. */
export default function ClockFace({ clock, now, plan, place, part, quiet, held, onHold, paper, onPaper }) {
  const [tried, setTried] = useState(null); // minutes from the start of today, or null for now
  const today = new Date(now);
  const moment = tried === null ? now : new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, tried).getTime();
  const minute = Math.floor(moment / 60_000);
  const shelves = useMemo(() => fitShelves(plan, clock.places.length + 1), [plan, clock.places.length]);
  const rows = useMemo(() => {
    const at = minute * 60_000, date = new Date(at), here = { key: null, name: hereName() || "Here", there: { minutes: 0, hour: date.getHours(), minute: date.getMinutes(), part: dayPart(date), apart: "Where you are", day: "" } };
    const others = clock.places.map((key) => ({ ...findPlace(key), there: timeThere(findPlace(key), at) })).sort((a, b) => (a.there?.minutes ?? 0) - (b.there?.minutes ?? 0) || a.name.localeCompare(b.name));
    return [here, ...others].map((row) => ({ ...row, draw: () => drawShelfClock(shelves.item.w, shelves.item.h, { minutes: row.there ? row.there.hour * 60 + row.there.minute : 0, dark: row.there ? isDark(row.there.part) : true, part }) }));
  }, [clock.places, minute, shelves, part]);
  const shown = rows.find(({ key }) => key === held) ?? rows[0], { there } = shown, home = shown.key === null;
  const ahead = there?.minutes ?? 0, dark = there ? isDark(there.part) : false, still = tried !== null;
  const draw = useCallback((at) => {
    const date = new Date(still ? minute * 60_000 : at), second = date.getSeconds();
    return drawWallClock(plan.held.w, plan.held.h, { minutes: date.getHours() * 60 + date.getMinutes() + second / 60 + ahead + 1440, second: still ? null : second, dark, swing: quiet || still ? 0 : Math.cos((at / 1000) * Math.PI), part });
  }, [plan, ahead, dark, quiet, still, still ? minute : 0, part]); // eslint-disable-line react-hooks/exhaustive-deps
  const time = there ? clockText(there.hour, there.minute, clock.hour24) : "";
  const about = home ? [weekdayDate(new Date(moment)), plan.tight ? "" : hereName()].filter(Boolean).join(" · ") : there ? [there.apart, there.day].filter(Boolean).join(" · ") : "This browser doesn’t know the time there.";
  const spoken = `${momentText(moment, clock.hour24)} ${new Date(moment).getDate() === today.getDate() ? "today" : "tomorrow"}`;
  return (
    <>
      <Held guard={still} plan={plan} place={place} draw={draw} every={quiet ? 1000 : 100} label={`The time ${home ? "here" : `in ${shown.name}`}`} title={home ? time : shown.name} says={home ? null : time} about={still ? (home ? `If it were ${spoken}` : `When it’s ${spoken} for you`) : about}>
        {clock.places.length ? (
          <label className="st-vera-slide">
            <span className="sr-only">Try another time</span>
            <input type="range" min={0} max={SPAN - STEP} step={STEP} value={tried ?? Math.round((today.getHours() * 60 + today.getMinutes()) / STEP) * STEP} aria-valuetext={spoken} onChange={(event) => setTried(Number(event.target.value))} className="st-hand" />
          </label>
        ) : <p className="st-vera-hint"><Cut>Add a city to see its time beside yours.</Cut></p>}
        {still ? <button type="button" onClick={() => setTried(null)} className="st-hand st-button">Now</button> : home ? null : <button type="button" aria-label={`Take ${shown.name} off the shelf`} onClick={() => { removePlace(shown.key); onHold(null); }} className="st-hand st-button">Remove</button>}
      </Held>
      {paper ? (
        <Paper plan={plan} place={place} title="Add a city" onClose={() => onPaper(null)}><AddCity places={clock.places} onAdd={({ key }) => { addPlace(key); onHold(key); onPaper(null); }} /></Paper>
      ) : (
        <Shelf plan={shelves} place={place} label="Your cities" now={minute} items={rows.map(({ key, name, there: at, draw: art }) => {
          const says = at ? clockText(at.hour, at.minute, clock.hour24) : "";
          return { key: key ?? "here", name, line: at ? [says, at.day].filter(Boolean).join(" · ") : "Unknown", says: `${name}, ${says}${key ? `, ${at?.apart ?? "time unknown"}` : ", where you are"}`, on: key === shown.key, draw: art, onPress: () => onHold(key) };
        })}>
          <p><Cut>{clock.places.length ? "Slide to try another time on all of them." : "Yours is the first."}</Cut></p>
          <button type="button" data-paper-key disabled={clock.places.length >= MOST.places} onClick={() => onPaper("city")} className="st-hand st-button">Add a city</button>
        </Shelf>
      )}
    </>
  );
}
