import { useMemo, useState } from "react";
import Cabinet from "@/components/sparetime/blackout/Cabinet";
import Controls from "@/components/sparetime/blackout/Controls";
import { Fuse, FuseRow, Unkept } from "@/components/sparetime/blackout/FuseBoard";
import GunWall from "@/components/sparetime/blackout/GunWall";
import Valley from "@/components/sparetime/blackout/Valley";
import { useEscape } from "@/components/sparetime/sportsground/useYard";
import { DARK } from "@/lib/blackout-rules";
import { LEVELS } from "@/lib/blackout-saved";
import { DEAD, EVERYBODY, MORNING, PLACES } from "@/lib/blackout-valley";

/** The words about one place. The ones that are `away` can't be seen, and keep room for the longest, so the picture never moves as you look about. */
function Says({ one: [name, state, line], away = false }) {
  return (
    <div aria-hidden={away || undefined} className={away ? "invisible" : undefined}>
      <p><b>{name}</b>{state ? <i>{state}</i> : null}</p>
      <p>{line}</p>
    </div>
  );
}

/**
 * The way in: the valley from the hill, with everywhere there is to go in it and one row of switches underneath. You look at a place, take your guns off
 * the shed wall, and go. `from` is where you've just come back from, if you have, and with `opening` the power goes as you arrive.
 * `shed` starts you at the guns, back in from the yard, and `onTry(place)` goes out to it.
 */
export default function Front({ all, from = null, opening, shed = false, onSet, onStart, onTry, onLeave }) {
  const [page, setPage] = useState(shed ? "guns" : "valley"); // "valley", "guns" or "controls"
  const [begun, setBegun] = useState(opening);
  const next = from ?? (PLACES.find((one) => !all.lit.includes(one.id)) ?? PLACES[0]).id; // where the switch takes you if you haven't picked: back where you were, or the next one that's dark
  const [held, setHeld] = useState(null); // what a thumb or the keyboard's on, which stays
  const [over, setOver] = useState(null); // what the mouse is on, which doesn't
  const [bound, setBound] = useState(next); // where you're getting your guns for
  const at = over ?? held;
  const to = (next) => {
    setBegun(false);
    setPage(next);
  };
  const back = page === "valley" ? onLeave : () => to("valley");
  useEscape(back);
  const go = (id, byMouse) => {
    setBound(id);
    setOver(null);
    if (byMouse) setHeld(null);
    to("guns");
  };
  const seen = (n) => (n ? ` You’ve seen ${n === 1 ? "one" : n} from here.` : "");
  const lit = PLACES.filter((one) => all.lit.includes(one.id)).length;
  /** What it says about each of them: its name, whether it's lit, and what's to be done there. */
  const says = {
    ...Object.fromEntries(PLACES.map((one) => [one.id, [one.name, all.lit.includes(one.id) ? "Lights on" : "Dark", one.what]])),
    [DEAD]: ["Dead Hours", null, `Zombies, out of every doorway on the High Street, and more each time the clock strikes. Find rounds, and last until morning.${seen(all.dead)}`],
    [EVERYBODY]: ["Last One Up", null, `You and some others, loose on the High Street, and nobody’s with anybody. Be the last one on your feet.${all.last ? ` You’ve managed it ${all.last === 1 ? "once" : `${all.last} times`}.` : ""}`],
    [MORNING]: ["Until Morning", null, `Keep the High Street’s lights on from midnight until six. If they pull the switch, you have ${DARK} seconds to put it back.${seen(all.mornings)}`],
  };
  says.none = ["The valley", lit === PLACES.length ? "All lit" : lit ? `${lit} of ${PLACES.length} lit` : "All dark", `Pick anywhere you like, or get your guns for ${says[next][0].replace(/^The /, "the ")}.`];
  const names = useMemo(() => ({ ...Object.fromEntries(PLACES.map((one) => [one.id, `${one.name}, ${all.lit.includes(one.id) ? "lights on" : "dark"}`])), [MORNING]: "Until Morning", [DEAD]: "Dead Hours", [EVERYBODY]: "Last One Up" }), [all.lit]);
  if (page === "guns") return <GunWall kit={all.kit} place={says[bound][0]} go="Go out" onKit={(kit) => onSet({ kit })} onGo={() => (PLACES.some((one) => one.id === bound) ? onStart("night", bound) : onStart(bound, "street"))} onTry={() => onTry(bound)} onBack={back} />;
  if (page === "controls") return <Controls all={all} mode={at ?? next} onSet={onSet} onBack={back} />;
  return (
    <>
      <Valley lit={all.lit} at={at} names={names} opening={begun} onPoint={setOver} onLook={setHeld} onGo={go} />
      <Cabinet className="st-dark-bar">
        <div className="st-dark-bar-ways">
          <Fuse label="Home" onClick={onLeave} />
          <Fuse label="How to Play" onClick={() => to("controls")} />
        </div>
        <div className="st-well st-dark-line">
          <div className="st-dark-says">
            {Object.entries(says).map(([id, one]) => <Says key={id} one={one} away />)}
            <div role="status"><Says one={says[at ?? "none"]} /></div>
          </div>
          <Unkept />
        </div>
        <FuseRow label="How hard" quiet options={LEVELS} value={all.hard} onChange={(id) => onSet({ hard: id })} />
        <Fuse label="Get your guns" main onClick={() => go(at ?? next)} />
      </Cabinet>
    </>
  );
}
