import { useEffect, useState } from "react";
import Thing from "@/components/sparetime/plot/Thing";
import { Board, WoodKey } from "@/components/sparetime/plot/Wood";
import { COOKS, CRAFT, EVERYTHING, FUEL, ITEMS, PARTS, SMELT } from "@/lib/plot-items";
import { MAKES, burn, canMake, collect, cook, fetch, furnaceAt, hold, inHand, leftOf, make, nearBench, putOn, stash, stoke, takeOff } from "@/lib/plot-rules";
import { plotSound } from "@/lib/plot-sound";
import { aboutOf, nameOf } from "@/lib/plot-words";

const TITLES = { pockets: "Your pockets", bench: "Workbench", furnace: "Furnace", chest: "Chest" };
const GROUPS = [...new Set(CRAFT.map(({ group }) => group))];
const WHERE = { head: "Head", body: "Body", feet: "Feet" };

/** One thing in its own pocket in the wood. */
function Slot({ id, many, left = 1, on = false, label, onClick, onPoint }) {
  return (
    <button type="button" data-on={on ? "true" : undefined} aria-pressed={on} aria-label={label ?? `${nameOf(id)}${many > 1 ? `, ${many}` : ""}`} onClick={onClick} onPointerEnter={onPoint} onFocus={onPoint} className="st-hand st-well st-plot-slot">
      {id ? <Thing id={id} /> : <em>{label}</em>}
      {many > 1 ? <b>{many}</b> : null}
      {left < 1 ? <u style={{ "--left": left }} /> : null}
    </button>
  );
}
const Slots = ({ title, children, empty }) => (
  <section>
    <h3>{title}</h3>
    {children?.length ? <div className="st-plot-slots">{children}</div> : <p>{empty}</p>}
  </section>
);

/** One thing that can be made, with what it's made of as pictures. */
function Recipe({ w, one, onMake, onPoint }) {
  const [id, many] = one.gives;
  const can = canMake(w, one);
  const of = Object.entries(one.of);
  return (
    <button type="button" aria-disabled={!can} onClick={onMake} onPointerEnter={onPoint} onFocus={onPoint} aria-label={`${nameOf(id)}${many > 1 ? `, ${many}` : ""}, from ${of.map(([what, n]) => `${n} ${nameOf(what).toLowerCase()}`).join(" and ")}${can ? "" : ". Not yet"}`} className="st-hand st-well st-plot-recipe">
      <Thing id={id} />
      <strong>{nameOf(id)}{many > 1 ? ` × ${many}` : ""}</strong>
      <span>{of.map(([what, n]) => <i key={what} data-short={(w.have[what] ?? 0) < n ? "true" : undefined}><Thing id={what} />{n}</i>)}</span>
    </button>
  );
}

/**
 * Everything you're carrying, on a bench: what can be made from it, or the chest or furnace you're standing at (`at` is { what, i }).
 * In Creative it's everything there is.
 */
export default function Pockets({ w, at, onBack }) {
  const [, changed] = useState(0);
  const [point, setPoint] = useState(null); // what's being pointed at, to say what it is
  const [group, setGroup] = useState(() => (w.mode === "survive" && at.what !== "bench" && !w.count.made ? GROUPS[0] : "Ready"));
  const again = () => changed((n) => n + 1);
  const did = (type, id) => {
    plotSound({ type, id });
    again();
  };
  // A furnace goes on burning while you stand at it.
  useEffect(() => {
    if (at.what !== "furnace") return undefined;
    const timer = setInterval(() => {
      burn(w, 0.5);
      changed((n) => n + 1);
    }, 500);
    return () => clearInterval(timer);
  }, [at.what, w]);

  const quiet = w.mode === "quiet", create = w.mode === "create", bench = nearBench(w);
  const holding = inHand(w);
  const things = Object.entries(w.have).filter(([, many]) => many > 0);
  const said = point ?? (at.what === "chest" || at.what === "furnace" ? null : holding);
  const tell = (id) => () => setPoint(id);
  const mine = (does, on = () => false) => things.map(([id, many]) => <Slot key={id} id={id} many={many} left={leftOf(w, id)} on={on(id)} onClick={() => does(id)} onPoint={tell(id)} />);
  const holdIt = (id) => {
    if (ITEMS[id]?.worn && w.mode === "survive") putOn(w, id);
    else hold(w, id);
    did("picked", id);
  };
  const all = quiet ? MAKES : CRAFT;
  const ready = all.filter((one) => canMake(w, one));
  const shown = quiet ? all : group === "Ready" ? ready : all.filter((one) => one.group === group);

  const making = (
    <section className="st-plot-making">
      <h3>Make</h3>
      {quiet ? null : <div className="st-plot-groups" role="group" aria-label="What to make">{["Ready", ...GROUPS].map((name) => <WoodKey key={name} on={name === group} aria-pressed={name === group} onClick={() => setGroup(name)}>{name}</WoodKey>)}</div>}
      {shown.length ? <div className="st-plot-recipes">{shown.map((one) => <Recipe key={one.gives[0]} w={w} one={one} onMake={() => make(w, one) && did("made")} onPoint={tell(one.gives[0])} />)}</div> : <p>Nothing you’ve got makes anything yet.</p>}
      {quiet || bench || group === "Ready" || !shown.some((one) => one.at) ? null : <p>Some of these need a workbench beside you.</p>}
    </section>
  );
  const furnace = () => {
    const f = furnaceAt(w, at.i), done = Object.entries(f.done), to = (from, does) => things.filter(([id]) => from[id]).map(([id, many]) => <Slot key={id} id={id} many={many} onClick={() => does(w, at.i, id) && did("laid")} onPoint={tell(id)} />);
    return (
      <>
        <section>
          <h3>{f.what ? `${nameOf(f.what)}, ${f.many} to go${f.left < 1 ? ". It’s out" : ""}` : f.left >= 1 ? `Lit, with enough for ${Math.floor(f.left)} more` : "It’s out"}</h3>
          <div className="st-plot-fire"><div className="st-well"><i style={{ "--done": f.t / COOKS }} /></div><span>{Math.floor(f.left)} left in the fire</span></div>
          <h3>Ready to take</h3>
          {done.length ? <div className="st-plot-slots">{done.map(([id, many]) => <Slot key={id} id={id} many={many} onClick={() => { collect(w, at.i); did("picked"); }} onPoint={tell(id)} />)}</div> : <p>Nothing yet.</p>}
        </section>
        <div>
          <Slots title="Put in to cook or smelt" empty="Ore, sand, clay, logs, meat and fish go in here.">{to(SMELT, cook)}</Slots>
          <Slots title="Put on the fire" empty="It burns coal, logs, boards and sticks.">{to(FUEL, stoke)}</Slots>
        </div>
      </>
    );
  };
  return (
    <Board name={create && at.what !== "chest" ? "Everything" : TITLES[at.what]} says={said ? <><b>{nameOf(said)}</b> {aboutOf(said)}</> : null} onBack={onBack} className="st-plot-pockets">
        <div className="st-plot-halves">
          {at.what === "chest" ? (
            <>
              <Slots title="In the chest" empty="It’s empty. Press something of yours to put it in.">{Object.entries(w.chests[at.i] ?? {}).map(([id, many]) => <Slot key={id} id={id} many={many} onClick={() => { fetch(w, at.i, id); did("picked"); }} onPoint={tell(id)} />)}</Slots>
              <Slots title="Yours" empty="Your pockets are empty.">{create ? w.row.filter(Boolean).map((id) => <Slot key={id} id={id} onClick={() => { stash(w, at.i, id); did("laid"); }} onPoint={tell(id)} />) : mine((id) => { stash(w, at.i, id); did("laid"); })}</Slots>
            </>
          ) : create ? (
            <>
              <div>{EVERYTHING.slice(0, 3).map(([name, list]) => <Slots key={name} title={name}>{list.map((id) => <Slot key={id} id={id} on={id === holding} onClick={() => holdIt(id)} onPoint={tell(id)} />)}</Slots>)}</div>
              <div>{EVERYTHING.slice(3).map(([name, list]) => <Slots key={name} title={name}>{list.map((id) => <Slot key={id} id={id} on={id === holding} onClick={() => holdIt(id)} onPoint={tell(id)} />)}</Slots>)}</div>
            </>
          ) : at.what === "furnace" ? furnace() : (
            <>
              <div>
                <Slots title="Press one to hold it" empty="There’s nothing in them.">{mine(holdIt, (id) => id === holding)}</Slots>
                {w.mode === "survive" ? <Slots title="Wearing">{Object.keys(PARTS).map((part) => { const one = w.wear[part]; return <Slot key={part} id={one?.[0]} left={one ? one[1] / ITEMS[one[0]].lasts : 1} label={one ? `Take off your ${nameOf(one[0]).toLowerCase()}` : WHERE[part]} onClick={() => takeOff(w, part) && did("picked")} onPoint={one ? tell(one[0]) : undefined} />; })}</Slots> : null}
              </div>
              {making}
            </>
          )}
        </div>
    </Board>
  );
}
