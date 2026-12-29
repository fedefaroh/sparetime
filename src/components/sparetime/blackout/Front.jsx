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

/**
 * The way in: the valley from the hill, with everywhere there is to go in it and one row of switches underneath. You look at a place, take your guns off
 * the shed wall, and go. `from` is where you've just come back from, if you have, and with `opening` the power goes as you arrive.
 */
export default function Front({ all, from = null, opening, onSet, onStart, onLeave }) {
  const [page, setPage] = useState("valley"); // "valley", "guns" or "controls"
  const [begun, setBegun] = useState(opening);
  const [at, setAt] = useState(() => from ?? (PLACES.find((one) => one.ready && !all.lit.includes(one.id)) ?? PLACES[0]).id); // the next one that's dark
  const to = (next) => {
    setBegun(false);
    setPage(next);
  };
  const back = page === "valley" ? onLeave : () => to("valley");
  useEscape(back);
  const place = PLACES.find((one) => one.id === at);
  const seen = (n) => (n ? ` You’ve seen ${n === 1 ? "one" : n} from here.` : "");
  const other = { // what isn't a place to light
    [DEAD]: ["Dead Hours", `Zombies, out of every doorway on the High Street, and more each time the clock strikes. Find rounds, and last until morning.${seen(all.dead)}`],
    [EVERYBODY]: ["Last One Up", `You and some others, loose on the High Street, and nobody’s with anybody. Be the last one on your feet.${all.last ? ` You’ve managed it ${all.last === 1 ? "once" : `${all.last} times`}.` : ""}`],
    [MORNING]: ["Until Morning", `Keep the High Street’s lights on from midnight until six. If they pull the switch, you have ${DARK} seconds to put it back.${seen(all.mornings)}`],
  }[at];
  const [name, line] = other ?? [place.name, place.what];
  const names = useMemo(() => ({ ...Object.fromEntries(PLACES.map((one) => [one.id, `${one.name}, ${all.lit.includes(one.id) ? "lights on" : "dark"}`])), [MORNING]: "Until Morning", [DEAD]: "Dead Hours", [EVERYBODY]: "Last One Up" }), [all.lit]);
  if (page === "guns") return <GunWall kit={all.kit} place={name} go="Go out" onKit={(kit) => onSet({ kit })} onGo={() => onStart(other ? at : "night", other ? "street" : at)} onBack={back} />;
  if (page === "controls") return <Controls all={all} mode={at} onSet={onSet} onBack={back} />;
  return (
    <>
      <Valley lit={all.lit} at={at} names={names} opening={begun} onLook={setAt} onGo={(id) => { setAt(id); to("guns"); }} />
      <Cabinet className="st-dark-bar">
        <div className="st-dark-bar-ways">
          <Fuse label="Home" onClick={onLeave} />
          <Fuse label="How to Play" onClick={() => to("controls")} />
        </div>
        <div className="st-well st-dark-line" role="status">
          <p><b>{name}</b>{other ? null : <i>{all.lit.includes(at) ? "Lights on" : "Dark"}</i>}</p>
          <p>{line}</p>
          <Unkept />
        </div>
        <FuseRow label="How hard" quiet options={LEVELS} value={all.hard} onChange={(id) => onSet({ hard: id })} />
        <Fuse label="Get your guns" main onClick={() => to("guns")} />
      </Cabinet>
    </>
  );
}
