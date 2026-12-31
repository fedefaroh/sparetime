import { useMemo, useState } from "react";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import Keeper from "@/components/sparetime/highstreet/Keeper";
import { Cloth } from "@/components/sparetime/highstreet/Purses";
import Town from "@/components/sparetime/highstreet/Town";
import { WirelessSet, faceOf } from "@/components/sparetime/highstreet/Wireless";
import { createScene } from "@/hooks/useHighStreet";
import { knockSound } from "@/lib/game-sounds";
import { drawBill } from "@/lib/high-street-how";
import { PLACES, createGame } from "@/lib/high-street-rules";
import { seatsFor, withNeighbour, withPeople } from "@/lib/high-street-saved";
import { indexOf } from "@/lib/high-street-talk";
import { NEIGHBOURS } from "@/lib/high-street-words";

const MODES = [["nine", "Till Nine", "One day. The best street when it shuts wins, and nobody’s turned out."], ["last", "Last One Standing", "Day after day. Run out of money and you’re out. The last one open wins."]];
const LENGTHS = { nine: [[12, "Short, 12 rounds"], [24, "Long, 24 rounds"]], last: [[12, "Short, about 35"], [24, "Long, about 75"]] };
const PEOPLE = [[1, "Only me"], [2, "2"], [3, "3"], [4, "4"]];
const GAME = { nine: "nine", last: "last" };

/** A morning with half the shops taken, to look at before anybody's opened anything. */
function aMorning() {
  const street = createGame({ seats: [{}] });
  ["barber", "bakery", "radio", "hats", "books", "clocks", "tea", "wash", "chips", "flowers", "toys", "tailor", "music", "inn"].forEach((id, i) => { street.shops[id] = { owner: i % 4, level: (i * 2) % 4 }; });
  return street;
}
function Choose({ label, options, value, onChange }) {
  return <div role="group" aria-label={label} data-many={options.length} className="st-bench-keys" data-fill>{options.map(([id, words]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => { knockSound(0.2); onChange(id); }} className="st-hand st-button">{words}</button>)}</div>;
}

/** The two ways of playing, each on its own bill with the street as it'd be at the end of it. */
function Bills({ value, onChange }) {
  const pictures = useMemo(() => Object.fromEntries(MODES.map(([id]) => [id, drawBill(id)])), []);
  return (
    <div role="group" aria-label="How it’s played" className="st-parade-bills">
      {MODES.map(([id, title, words]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => { knockSound(0.2); onChange(id); }} className="st-hand"><Drawn picture={pictures[id]} /><b>{title}</b><span>{words}</span></button>)}
      <p aria-hidden="true">{MODES.find(([id]) => id === value)[2]}</p>
    </div>
  );
}

/** Before the street opens: how it's played, for how long, and who's round the counter. `onBack` is there when a street's already begun. While something's being read, only the town's left, and the purses where there's room. */
export default function Setup({ plan, place, set, results, reading, onSet, onOpen, onBack, onHow, onPlace }) {
  const scene = useMemo(() => createScene(null), []), idle = useMemo(aMorning, []), [at, setAt] = useState(() => indexOf("tea")), [said, setSaid] = useState(null);
  const wide = plan.shape === "wide", people = seatsFor({ ...set, near: [] }), many = people.length + set.near.length, shop = idle.shops[PLACES[at].id];
  const town = <Town plan={plan} place={place} scene={scene} idle={idle} kept={reading?.place} onLook={plan.front ? (next) => { if (next !== at) { setAt(next); setSaid(null); } } : undefined} onPlace={onPlace} label="The town before it opens: High Street and Station Road, with the railway between them, and a cloth banner over the line that says High Street." />;
  const counter = reading ? null : (
    <>
      {plan.front ? <div className="st-parade-front" style={place(plan.front)}><Keeper g={idle} at={at} state={shop ? { price: null } : undefined} onSay={setSaid} /></div> : null}
      {said ? <p className="st-parade-radio" data-plain="" aria-live="polite" style={place(plan.radio)}><Drawn picture={faceOf(said.name)} /><span><b>{said.name}</b><span>{said.says}</span></span></p>
        : <p className="st-parade-radio" data-plain="" style={place(plan.radio)}><WirelessSet plan={plan} /><span><b>Nearly nine</b><span>{results || "Twenty-seven shops, and room for four."}</span></span></p>}
      <div className="st-parade-talk" data-setup="" style={place(plan.talk)}>
        <Bills value={set.mode} onChange={(mode) => onSet({ ...set, mode: GAME[mode] })} />
        <Choose label="How long" options={LENGTHS[set.mode]} value={set.hours} onChange={(hours) => onSet({ ...set, hours })} />
        <Choose label="How many of you" options={PEOPLE} value={set.people} onChange={(count) => onSet(withPeople(set, count))} />
        <div className="st-parade-acts" data-check="">
          {onBack ? <div className="st-bench-keys" data-fill><button type="button" data-ready="" onClick={onBack} className="st-hand st-button"><span><b>Back to your street</b></span></button></div> : null}
          <div className="st-bench-keys" data-fill><button type="button" data-ready={onBack ? undefined : ""} onClick={onOpen} className="st-hand st-button"><span><b>{onBack ? "Clear it, open a new one" : "Open the street"}</b></span></button></div>
        </div>
      </div>
    </>
  );
  const purses = reading && !wide ? null : (
    <>
      <ol aria-label="Who’s playing" className="st-parade-purses" style={place(plan.purses)}>
        {people.map(({ name }, i) => <li key={name} className="st-bench-keys" data-fill><span className="st-button"><Cloth seat={i} /><b>{name}</b><i>{people.length > 1 ? "On this device" : "$80 to start with"}</i></span></li>)}
        {people.length < 4 ? NEIGHBOURS.map((name) => { const at = set.near.indexOf(name), on = at >= 0; return <li key={name} className="st-bench-keys" data-fill data-out={on ? undefined : true}><button type="button" aria-pressed={on} onClick={() => { knockSound(0.2); onSet(withNeighbour(set, name)); }} className="st-hand st-button">{on ? <Cloth seat={people.length + at} /> : <span className="st-parade-cloth" />}<b>{name}</b><i>{on ? "Playing" : "Staying in"}</i></button></li>; }) : null}
      </ol>
      <div className="st-bench-keys" data-fill style={place({ ...plan.keys[0], w: plan.keys.at(-1).x + plan.keys.at(-1).w - plan.keys[0].x })}><button type="button" title={`${many} round the counter`} onClick={onHow} className="st-hand st-button">{wide ? "How to play" : "How"}</button></div>
    </>
  );
  return <>{town}{counter}{purses}</>;
}
