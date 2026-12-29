import { useEffect, useRef, useState } from "react";
import Front from "@/components/sparetime/blackout/Front";
import Night, { newNight } from "@/components/sparetime/blackout/Night";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { BLACKOUT_KEY, blackoutText, forgetNight, keptNight, parseBlackout, withLights, withMorning } from "@/lib/blackout-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

/** Blackout: one winter night with the valley's power off, and somebody with a torch going out to put it back on. */
export default function BlackoutProgram() {
  const closeProgram = useCloseProgram();
  const [all, setAll] = useState(() => parseBlackout(readStoredString(BLACKOUT_KEY)));
  const [night, setNight] = useState(() => { // { w, mode, stopped }, or null at the way in
    const kept = keptNight();
    return kept && { ...kept, stopped: true };
  });
  const [page, setPage] = useState("front");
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
  return (
    <ProgramWindow title="Blackout" onClose={closeProgram}>
      {unkept ? <p role="status" className="mb-3 text-[15px]">This browser isn’t letting Sparetime save, so the lights you put on won’t be here next time.</p> : null}
      {night ? (
        <Night
          first={night.w}
          mode={night.mode}
          stopped={night.stopped}
          hard={all.hard}
          speed={all.speed}
          onSpeed={(speed) => save({ ...latest.current, speed })}
          onDone={(mode, place) => save(mode === "morning" ? withMorning(latest.current) : withLights(latest.current, place))}
          onFront={(to) => {
            setPage(to);
            setNight(null);
          }}
        />
      ) : (
        <Front key={page} from={page} all={all} onHard={(hard) => save({ ...latest.current, hard })} onStart={(mode, place) => setNight({ w: newNight(mode, latest.current.hard, place, latest.current.lit), mode, stopped: false })} />
      )}
    </ProgramWindow>
  );
}
