import { useMemo, useState } from "react";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import { Cloth } from "@/components/sparetime/highstreet/Purses";
import Sheet from "@/components/sparetime/highstreet/Sheet";
import { daySummary, page, placePage } from "@/lib/high-street-book";
import { LESSONS } from "@/lib/high-street-how";
import { drawPlace, drawRoom } from "@/lib/high-street-rooms";
import { PLACES, dayNumber, dayOf, isLast } from "@/lib/high-street-rules";
import { Who } from "@/lib/high-street-talk";

const signed = (n) => (n === 0 ? "–" : `${n < 0 ? "−" : "+"}£${Math.abs(n)}`);

/** How to play, a picture at a time. */
export function HowTo({ mode, onClose }) {
  const lessons = useMemo(() => LESSONS(mode), [mode]);
  const [at, setAt] = useState(0);
  const { title, words, see, draw } = lessons[at];
  const picture = useMemo(() => draw(), [draw]);
  const end = at === lessons.length - 1;
  return (
    <Sheet
      title="How to play"
      onClose={onClose}
      foot={(
        <>
          <button type="button" onClick={end ? onClose : () => setAt(at + 1)} className="st-hand st-button st-button-primary">{end ? "That’s all of it" : "Next"}</button>
          {at ? <button type="button" onClick={() => setAt(at - 1)} className="st-hand st-button">Back</button> : null}
          {end ? null : <button type="button" onClick={onClose} className="st-hand st-button st-button-quiet">Close</button>}
          <span className="st-street-sheet-at">{at + 1} of {lessons.length}</span>
        </>
      )}
    >
      <Drawn picture={picture} label={see} className="st-street-lesson" />
      <div aria-live="polite" className="st-street-lesson-words">
        <h4 className="text-[17px] font-semibold">{title}</h4>
        <p>{words}</p>
      </div>
    </Sheet>
  );
}

/** What came in and went out for everybody, in one day. */
export function DayTable({ g, day }) {
  const { rows, said } = useMemo(() => daySummary(g, day), [g, day]);
  return (
    <div className="st-street-day">
      <table>
        <thead><tr><th scope="col"><span className="sr-only">Who</span></th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Over the day</th></tr></thead>
        <tbody>
          {rows.map(({ seat, came, went }) => (
            <tr key={seat}><th scope="row"><Cloth seat={seat} /> {Who(g, seat)}</th><td>£{came}</td><td>£{went}</td><td>{signed(came - went)}</td></tr>
          ))}
        </tbody>
      </table>
      {said.map((line) => <p key={line}>{line}</p>)}
    </div>
  );
}

/** Somebody's money, line by line: what came in, what went out, and why. */
export function Book({ g, seat, onSeat, onClose }) {
  const { hours, start } = page(g, seat);
  const { money } = g.seats[seat];
  const today = dayNumber(g);
  return (
    <Sheet title="The book" onClose={onClose}>
      <div role="group" aria-label="Whose money" className="st-street-whose">
        {g.seats.map((one, i) => (
          <button key={one.name} type="button" aria-pressed={i === seat} onClick={() => onSeat(i)} className={`st-hand st-button ${i === seat ? "st-on" : ""}`}><Cloth seat={i} /> {Who(g, i)}</button>
        ))}
      </div>
      <p className="st-street-book-now"><b>{money < 0 ? `£${-money} on the slate` : `£${money} in hand`}</b></p>
      {hours.map(({ hour, words, lines }) => (
        <section key={hour} className="st-street-hour-lines">
          <h4>{words}</h4>
          <ul>{lines.map((line, i) => <li key={i}><span>{line.words}</span><b>{signed(line.sum)}</b></li>)}</ul>
        </section>
      ))}
      <p className="st-street-book-start"><span>{hours.length ? "Before all that" : "Nothing’s come in or gone out yet"}</span><b>{start < 0 ? `−£${-start}` : `£${start}`}</b></p>
      {isLast(g) && today > 1 ? <p className="text-[15px]">The book keeps today and yesterday.</p> : null}
    </Sheet>
  );
}

/** One place: what it does, whose it is, and what it charges. */
export function PlacePage({ g, at, onClose }) {
  const { id, shop } = PLACES[at];
  const { name, keeper, about, facts, prices } = placePage(g, at);
  const picture = useMemo(() => {
    const day = g ? dayOf(g) : 0;
    if (id === "clock") return null;
    return shop ? drawRoom(id, g?.shops[id] ?? { owner: null, level: 0 }, day) : drawPlace(id, day);
  }, [g, id, shop]);
  return (
    <Sheet title={name} onClose={onClose}>
      {picture ? <Drawn picture={picture} className="st-street-lesson" /> : null}
      {keeper ? <p className="st-street-who mt-2"><b>{keeper}</b> keeps it</p> : null}
      <p className="mt-1">{about}</p>
      {facts.length ? <dl className="st-street-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : null}
      {prices.length ? (
        <>
          <h4 className="mt-3 text-[15px] font-semibold">What it charges, on an ordinary hour</h4>
          <dl className="st-street-facts">{prices.map(([label, value, now]) => <div key={label} data-on={now || undefined}><dt>{label}{now ? ", as it is now" : ""}</dt><dd>£{value}</dd></div>)}</dl>
        </>
      ) : null}
    </Sheet>
  );
}
