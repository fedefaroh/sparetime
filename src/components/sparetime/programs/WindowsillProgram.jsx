import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import PressedBook from "@/components/sparetime/windowsill/PressedBook";
import Sill from "@/components/sparetime/windowsill/Sill";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { drawSillRoom, planSill } from "@/lib/sill-room";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { WINDOWSILL_KEY, lookAtPot, parseSill, sinceThen } from "@/lib/windowsill";

const never = () => () => {};

/**
 * Windowsill: five pots that grow over real days, and wait whenever nobody's there. How they grow is in windowsill.js, the
 * plants in windowsill-plants.js, where everything stands in sill-room.js, and the window itself in sill-window.js. The
 * server can't know what is saved, so it's drawn on the device.
 */
export default function WindowsillProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <Windowsill /> : <div className="st-room-stage" />;
}

function Windowsill() {
  const closeProgram = useCloseProgram();
  const { reduceMotion } = useSparetime();
  const [now, setNow] = useState(Date.now);
  const [sill, setSill] = useState(() => parseSill(readStoredString(WINDOWSILL_KEY)));
  const [news] = useState(() => sinceThen(sill, now));
  const [saved, setSaved] = useState(true);
  const [chosen, setChosen] = useState(() => (news.length ? sill.pots.findIndex((pot) => pot?.kind === news[0].kind) : 1));
  const [at, setAt] = useState("tools"); // what's on the shelf: "tools", "seeds", "ask", or the "book" instead of it all
  const [page, setPage] = useState(null);
  const views = useMemo(() => sill.pots.map((pot) => (pot ? { kind: pot.kind, ...lookAtPot(pot, now) } : null)), [sill, now]);

  // Time passes while it's open, and all at once when somebody comes back to it.
  useEffect(() => {
    const tick = () => document.hidden || setNow(Date.now());
    const timer = setInterval(tick, 30000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  // Remembers when it was last looked at, for "While you were away". An untouched sill isn't saved.
  useEffect(() => {
    if (sill.faces || sill.pots.some((pot) => pot?.watered) || sill.pressed.length || sill.given.length) writeStoredString(WINDOWSILL_KEY, JSON.stringify({ ...sill, seen: now }));
  }, [sill, now]);

  const keep = (change) => {
    const time = Date.now(), next = { ...change(sill, time), seen: time };
    setNow(time);
    setSill(next);
    setSaved(writeStoredString(WINDOWSILL_KEY, JSON.stringify(next)));
  };
  const draw = useCallback((plan, part) => drawSillRoom(plan, part, at), [at]);
  const back = () => setAt("tools");

  return (
    <Room programId="windowsill" title="Windowsill" heading={at === "book" ? "The book" : at === "seeds" ? "The seed tin" : "Windowsill"} planOf={planSill} draw={draw} foot={false} onStep={() => (at === "tools" ? null : back)} onClose={closeProgram}>
      {({ plan, place, part }) => (
        <div className="st-vera st-windowsill" data-shape={plan.shape} data-close={(plan.wide && plan.w < 620) || undefined} data-short={plan.shape === "low" || (plan.shape === "narrow" && plan.h < 340) ? "" : undefined}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          {at === "book" ? <PressedBook plan={plan} place={place} sill={sill} page={page} onPage={setPage} onClose={back} />
            : <Sill plan={plan} place={place} part={part} sill={sill} views={views} now={now} news={news} still={reduceMotion} at={at} chosen={chosen} onAt={setAt} onChoose={setChosen} onKeep={keep} onPage={setPage} />}
          {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
        </div>
      )}
    </Room>
  );
}
