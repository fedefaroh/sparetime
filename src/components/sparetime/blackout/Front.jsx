import { useMemo, useState } from "react";
import Arrive from "@/components/sparetime/blackout/Arrive";
import Cabinet from "@/components/sparetime/blackout/Cabinet";
import Controls from "@/components/sparetime/blackout/Controls";
import { Fuse, FuseRow, Unkept } from "@/components/sparetime/blackout/FuseBoard";
import GunWall from "@/components/sparetime/blackout/GunWall";
import Valley from "@/components/sparetime/blackout/Valley";
import { useEscape } from "@/components/sparetime/sportsground/useYard";
import { LEVELS } from "@/lib/blackout-saved";
import { DEAD, PLACES } from "@/lib/blackout-valley";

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
 * the shed wall, and go. On the maps with two ways to play them you get there first, and see who you're up against. `from` is where you've just come back
 * from, if you have, and with `opening` the power goes as you arrive. `start` is the page it opens on: "guns" when you're back in from the yard, which
 * `onTry(place)` goes out to, and "arrive" when you've come back to a map.
 */
export default function Front({ all, from = null, opening, start = "valley", onSet, onStart, onTry, onLeave }) {
  const [page, setPage] = useState(start); // "valley", "arrive", "guns" or "controls"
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
  const here = PLACES.find((one) => one.id === bound);
  const back = page === "valley" ? onLeave : () => to(page === "guns" && here?.ways ? "arrive" : "valley");
  useEscape(back);
  const go = (id, byMouse) => {
    setBound(id);
    setOver(null);
    if (byMouse) setHeld(null);
    to(PLACES.find((one) => one.id === id)?.ways ? "arrive" : "guns");
  };
  const seen = (n) => (n ? ` You’ve seen ${n === 1 ? "one" : n} from here.` : "");
  const lit = PLACES.filter((one) => all.lit.includes(one.id)).length;
  /** What it says about each of them: its name, whether it's lit, and what's to be done there. */
  const says = {
    ...Object.fromEntries(PLACES.map((one) => [one.id, [one.name, all.lit.includes(one.id) ? "Lights on" : "Dark", one.ways && all.last ? `${one.what} You’ve been the last one up ${all.last === 1 ? "once" : `${all.last} times`}, on any map.` : one.what]])),
    [DEAD]: ["Dead Hours", null, `Zombies, out of every doorway on Bell Row, and more each time the clock strikes. Find rounds, and last until morning.${seen(all.dead)}`],
  };
  says.none = ["The valley", lit === PLACES.length ? "All lit" : lit ? `${lit} of ${PLACES.length} lit` : "All dark", "Pick a place to go, or the churchyard for Dead Hours."];
  const names = useMemo(() => ({ ...Object.fromEntries(PLACES.map((one) => [one.id, `${one.name}, ${all.lit.includes(one.id) ? "lights on" : "dark"}`])), [DEAD]: "Dead Hours" }), [all.lit]);
  if (page === "arrive") return <Arrive key={bound} place={here} way={all.way} home={all.home} onWay={(way) => onSet({ way })} onHome={(home) => onSet({ home })} onBack={back} onGuns={() => to("guns")} />;
  if (page === "guns") return <GunWall kit={all.kit} place={says[bound][0]} go="Go out" onKit={(kit) => onSet({ kit })} onGo={() => (here ? onStart(here.ways ? all.way : "night", bound) : onStart(bound, "street"))} onTry={() => onTry(bound)} onBack={back} />;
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
        <Fuse label="Go there" main onClick={() => go(at ?? next)} />
      </Cabinet>
    </>
  );
}
