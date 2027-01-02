import { useEffect, useMemo, useRef, useState } from "react";
import Arrive from "@/components/sparetime/blackout/Arrive";
import Cabinet from "@/components/sparetime/blackout/Cabinet";
import Controls from "@/components/sparetime/blackout/Controls";
import { Fuse, Unkept } from "@/components/sparetime/blackout/FuseBoard";
import GunWall from "@/components/sparetime/blackout/GunWall";
import Valley from "@/components/sparetime/blackout/Valley";
import { useEscape } from "@/components/sparetime/sportsground/useYard";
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
 * you can practice in, and "arrive" when you've come back to a map. `onAhead(mode, place)` has the place got ready while you choose, and `onBack` is told if you aren't going after all.
 */
export default function Front({ all, from = null, opening, start = "valley", onSet, onAhead, onBack, onStart, onLeave }) {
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
  const back = page === "valley" ? onLeave : () => to(page === "guns" && (bound === DEAD || here?.ways) ? "arrive" : "valley");
  useEscape(() => { onBack(); back(); });
  const mode = bound === DEAD ? DEAD : here?.ways ? all.way : "night";
  const place = here ? bound : "street";
  // While you're choosing your guns, the place you'll walk out into is got ready. It waits until the wall's been drawn.
  const ways = useRef({});
  useEffect(() => {
    ways.current = { onAhead, onBack };
  });
  useEffect(() => {
    if (page !== "guns") return undefined;
    const timer = setTimeout(() => ways.current.onAhead(mode, place), 450);
    return () => clearTimeout(timer);
  }, [page, mode, place]);
  const go = (id, byMouse) => {
    setBound(id);
    setOver(null);
    if (byMouse) setHeld(null);
    to(id === DEAD || PLACES.find((one) => one.id === id)?.ways ? "arrive" : "guns");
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
  if (page === "arrive") return <Arrive key={bound} place={here ?? { id: "street", name: "Dead Hours" }} dead={bound === DEAD} all={all} onSet={onSet} onBack={back} onGuns={() => to("guns")} />;
  if (page === "guns") return <GunWall kit={all.kit} place={says[bound][0]} go="Go out" onKit={(kit) => onSet({ kit })} onGo={() => onStart(mode, place)} onTry={() => onStart("yard", bound)} onBack={() => { onBack(); back(); }} />;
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
        <Fuse label="Go there" main onClick={() => go(at ?? next)} />
      </Cabinet>
    </>
  );
}
