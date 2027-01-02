import { useEffect, useRef, useState } from "react";
import Dark from "@/components/sparetime/blackout/Dark";
import Front from "@/components/sparetime/blackout/Front";
import Night, { newNight } from "@/components/sparetime/blackout/Night";
import { usePad } from "@/components/sparetime/game/usePad";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { dropAhead, makeAhead, takeAhead } from "@/lib/blackout-ahead";
import { BLACKOUT_KEY, blackoutText, forgetNight, keptNight, parseBlackout, withDead, withLast, withLights, withMorning } from "@/lib/blackout-saved";
import { createYard } from "@/lib/blackout-yard";
import { readStoredString, writeStoredString } from "@/lib/storage";

/** Blackout: one winter night with the valley's power off, and somebody with a torch going out to put it back on. */
export default function BlackoutProgram() {
  const closeProgram = useCloseProgram();
  usePad();
  const [all, setAll] = useState(() => parseBlackout(readStoredString(BLACKOUT_KEY)));
  const [night, setNight] = useState(() => { // { w, mode, stopped }, or null at the way in
    const kept = keptNight();
    return kept && { ...kept, stopped: true };
  });
  const [from, setFrom] = useState(undefined); // where you've come back from: nothing if you haven't been, and null if it's done with
  const [start, setStart] = useState("valley"); // which page you come back to
  const [unkept, setUnkept] = useState(false); // the browser wouldn't save the last thing
  const latest = useRef(all);
  const save = (next) => {
    latest.current = next;
    setAll(next);
    setUnkept(!writeStoredString(BLACKOUT_KEY, blackoutText(next)));
  };
  // Going back to the valley gives the night up; only closing the window keeps it.
  useEffect(() => {
    if (!night) forgetNight();
  }, [night]);
  useEffect(() => {
    import("@/lib/blackout-view").catch(() => {}); // fetched while you're choosing; if it can't be, the night says so
  }, []);
  useEffect(() => dropAhead, []);
  const making = (mode, place) => (mode === "yard" ? createYard({ kit: latest.current.kit, going: place }) : newNight(mode, latest.current, place, latest.current.lit));
  /** Out of the shed, once there's somewhere to go out to. It's nearly always been made by then. */
  const goOut = async (mode, place) => {
    const one = makeAhead(mode, making(mode, place));
    await one.done;
    if (one.gone && !one.failed) return; // you've gone back instead
    const w = making(mode, place);
    setNight({ w, mode, stopped: false, ahead: takeAhead(mode, w) });
  };
  const set = (some) => save({ ...latest.current, ...some });
  return (
    <Dark unkept={unkept}>
      {night ? (
        <Night
          first={night.w}
          mode={night.mode}
          stopped={night.stopped}
          ahead={night.ahead}
          all={all}
          onSet={set}
          onDone={(mode, place) => save(mode === "everybody" ? withLights(withLast(latest.current), place) : mode === "dead" ? withDead(latest.current) : mode === "morning" ? withMorning(latest.current) : withLights(latest.current, place))}
          onFront={(done) => {
            const back = night.w.yard ? "guns" : night.w.all || night.w.sides ? "arrive" : "valley";
            setFrom(back === "guns" ? night.w.going : done && back === "valley" ? null : night.mode === "dead" ? "dead" : night.w.place.id);
            setStart(back);
            setNight(null);
          }}
          onLeave={closeProgram}
        />
      ) : (
        <Front from={from} opening={from === undefined} start={start} all={all} onSet={set} onAhead={(mode, place) => makeAhead(mode, making(mode, place))} onBack={dropAhead} onStart={goOut} onLeave={closeProgram} />
      )}
    </Dark>
  );
}
