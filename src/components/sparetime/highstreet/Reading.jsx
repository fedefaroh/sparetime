import { useEffect, useMemo, useRef, useState } from "react";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import Keeper from "@/components/sparetime/highstreet/Keeper";
import { Cloth } from "@/components/sparetime/highstreet/Purses";
import { daySummary, page, placePage } from "@/lib/high-street-book";
import { chatAt, keeperAt } from "@/lib/high-street-chat";
import { shopAt } from "@/lib/high-street-draw";
import { LESSONS, drawStop } from "@/lib/high-street-how";
import { PLACE_WORDS } from "@/lib/high-street-words";
import { knockSound } from "@/lib/game-sounds";
import { PLACES, charge, dayNumber, isLast, priceOf } from "@/lib/high-street-rules";
import { BRIEFLY, Who, cap, who } from "@/lib/high-street-talk";

const signed = (n) => (n === 0 ? "–" : `${n < 0 ? "−" : "+"}$${Math.abs(n)}`);
const DONE_UP = ["", ", done up once", ", done up twice", ", done up three times"];
const Key = ({ children, on, ...rest }) => <div className="st-bench-keys" data-fill><button type="button" data-ready={on ? "" : undefined} className="st-hand st-button" {...rest}>{children}</button></div>;

/** What came in and went out for everybody, in one day. */
export function DayTable({ g, day }) {
  const { rows, said } = useMemo(() => daySummary(g, day), [g, day]);
  return (
    <div className="st-parade-day">
      <table>
        <thead><tr><th scope="col"><span className="sr-only">Who</span></th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Over the day</th></tr></thead>
        <tbody>{rows.map(({ seat, came, went }) => <tr key={seat}><th scope="row"><Cloth seat={seat} /> {Who(g, seat)}</th><td>${came}</td><td>${went}</td><td>{signed(came - went)}</td></tr>)}</tbody>
      </table>
      {said.map((line) => <p key={line}>{line}</p>)}
    </div>
  );
}

function How({ mode, at }) {
  const lessons = useMemo(() => LESSONS(mode), [mode]), { title, words, see, draw } = lessons[at], picture = useMemo(() => draw(), [draw]);
  return <div className="st-parade-lesson"><Drawn picture={picture} label={see} /><div aria-live="polite"><h3>{title}</h3><p>{words}</p></div></div>;
}

/** Somebody's money, line by line: what came in, what went out, and why. */
function Money({ g, seat }) {
  const { hours, start } = page(g, seat), { money } = g.seats[seat];
  return (
    <>
      <h3>{money < 0 ? `$${-money} on the slate` : `$${money} in hand`}</h3>
      {hours.map(({ hour, words, lines }) => <section key={hour}><h4>{words}</h4><ul>{lines.map((line, i) => <li key={i}><span>{line.words}</span><b>{signed(line.sum)}</b></li>)}</ul></section>)}
      <ul><li><span>{hours.length ? "Before all that" : "Nothing’s come in or gone out yet"}</span><b>{start < 0 ? `−$${-start}` : `$${start}`}</b></li></ul>
      {isLast(g) && dayNumber(g) > 1 ? <p>The book keeps today and yesterday.</p> : null}
    </>
  );
}
/** Every place in town, in words. */
function Places({ g, onPlace }) {
  return (
    <ol className="st-parade-places" aria-label="Every place">
      {PLACES.map(({ id, name, keeper, shop }, at) => {
        const { owner, level } = g.shops[id] ?? { owner: null };
        return <li key={id}><button type="button" onClick={() => onPlace(at)} className="st-hand">{owner === null ? <span /> : <Cloth seat={owner} />}<b>{cap(name)}{keeper ? `, ${keeper}` : ""}</b><span>{!shop ? BRIEFLY[id] : owner === null ? `to let, $${priceOf(g, id)}` : `${who(g, owner)}, charges $${charge(g, id)}${DONE_UP[level]}`}</span></button></li>;
      })}
    </ol>
  );
}
const Front = ({ id, owner, level }) => { const picture = useMemo(() => shopAt(id, { owner, level }), [id, owner, level]); return <Drawn picture={picture} />; };
const Stop = ({ id }) => { const picture = useMemo(() => drawStop(id), [id]); return <Drawn picture={picture} className="st-parade-stop" />; };
/** One place, with whoever keeps it there to talk to. A shop's also shown as it'd look opened, and done up once, twice and three times: press one to go inside it like that. */
function Place({ g, at }) {
  const { id, shop } = PLACES[at], { name, line, about, prices } = placePage(g, at), { owner = null } = g?.shops[id] ?? {}, keeper = keeperAt(at);
  const [said, setSaid] = useState(null), [as, setAs] = useState(null), mine = g ? g.turn : 0;
  const words = said ?? chatAt(at, 0, { owner, yours: owner !== null && g?.seats[owner].person && owner === g.turn }), state = as === null ? undefined : { owner: owner ?? mine, level: as, price: prices[as][1] };
  return (
    <div className="st-parade-place">
      <div className="st-parade-inside">
        <Keeper g={g} at={at} state={state} onSay={setSaid} />
        <p aria-live="polite">{keeper ? <><b>{keeper}</b>{words.says}</> : PLACE_WORDS[id][1]}</p>
      </div>
      <div className="st-parade-about">
        <h3>{name}</h3>
        <p>{line}</p>
        {shop ? (
          <>
            <p className="st-parade-beside-it">{about}</p>
            <div role="group" aria-label="How it looks, and what it charges" className="st-parade-stages">
              {prices.map(([label, value, now], level) => (
                <button key={label} type="button" aria-pressed={as === null ? now : as === level} title={`Look inside: ${label.toLowerCase()}`} data-now={now || undefined} onClick={() => { knockSound(0.2); setAs(as === level || now ? null : level); }} className="st-hand">
                  <Front id={id} owner={owner ?? mine} level={level} /><span>{label}<b>${value}</b></span>
                </button>
              ))}
            </div>
          </>
        ) : <Stop id={id} />}
      </div>
    </div>
  );
}

/** What's being read, on a page laid on the counter with the town still there over it: how to play, the book, or a place. The street waits until it's put away. */
export default function Reading({ g, mode, what, plan, place, onRead, onClose }) {
  const [lesson, setLesson] = useState(0), ref = useRef(null), [before] = useState(() => document.activeElement), last = 5;
  useEffect(() => {
    ref.current.focus({ preventScroll: true });
    return () => { if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, [before]);
  useEffect(() => { ref.current.querySelector("[data-scroll]").scrollTop = 0; }, [what, lesson]);
  const book = g && (what.seat !== undefined || what.town), title = what.how ? "How to play" : book ? "The book" : "A place";
  return (
    <section ref={ref} aria-label={title} tabIndex={-1} data-place={what.place === undefined ? undefined : ""} className="st-parade-page" style={place(plan.page)} onKeyDown={(event) => { if (/^[1-9]$/.test(event.key)) event.stopPropagation(); }}>
      {book ? <div role="group" aria-label="Pages" className="st-parade-tabs">{g.seats.map((seat, i) => <Key key={seat.name} on={what.seat === i} aria-pressed={what.seat === i} onClick={() => onRead({ seat: i })}><Cloth seat={i} />{Who(g, i)}</Key>)}<Key on={what.town} aria-pressed={Boolean(what.town)} onClick={() => onRead({ town: true })}>Town</Key></div> : null}
      <div data-scroll="" className="st-parade-read">
        {what.how ? <How mode={mode} at={lesson} /> : what.place !== undefined ? <Place key={what.place} g={g} at={what.place} /> : what.town ? <Places g={g} onPlace={(at) => onRead({ place: at })} /> : <Money g={g} seat={what.seat} />}
      </div>
      <div className="st-parade-foot">
        {what.how ? <span>{lesson + 1} of {last + 1}</span> : null}
        {what.how && lesson ? <Key onClick={() => setLesson(lesson - 1)}>Back</Key> : null}
        {what.how && lesson < last ? <Key on onClick={() => setLesson(lesson + 1)}>Next</Key> : null}
        <Key on={!what.how || lesson === last} onClick={onClose}>Put it away</Key>
      </div>
    </section>
  );
}
