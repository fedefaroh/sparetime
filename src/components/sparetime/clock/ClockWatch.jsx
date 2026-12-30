import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Drawn from "@/components/sparetime/bulletin/Drawn";
import Instrument from "@/components/sparetime/clock/Instrument";
import { nextDue } from "@/lib/clock-core";
import { clockText, exactly } from "@/lib/clock-format";
import { drawAlarmClock, drawSandglass } from "@/lib/clock-pieces";
import { drawNotice } from "@/lib/clock-room";
import { addMinute, loadClock, ringAgain, stopRinging, tickClock, useClockStore } from "@/lib/clock-store";
import { ringSound, wakeSound } from "@/lib/system-sounds";

const shaking = (at, n) => drawAlarmClock(48, 52, { minutes: new Date().getHours() * 60 + new Date().getMinutes(), ring: at ? 1 + (n % 2) : 0 });
const empty = () => drawSandglass(40, 52, { left: 0, part: "day" });

/**
 * Keeps alarms and timers wherever the person is in Sparetime, and shows what is ringing.
 * It never takes the focus, and a removed Clock is silent.
 */
export default function ClockWatch() {
  const clock = useClockStore();
  const { isInstalled } = useInstalledPrograms();
  const { systemSounds, soundChoices } = usePreferences();
  const { entered, reduceMotion } = useSparetime();
  const at = useRouterState({ select: ({ location }) => ({ pathname: location.pathname, view: location.search.view }), structuralSharing: true });
  const workerRef = useRef(null);
  const here = clock.ready && isInstalled("clock");
  const due = here ? nextDue(clock) : null;
  useEffect(() => loadClock(), []);

  // Wait in a worker, and look again at least every minute in case the device's clock was changed.
  useEffect(() => {
    if (due === null) return undefined;
    let timeout;
    let over = false;
    const wait = () => {
      if (over) return;
      const ms = Math.min(60_000, Math.max(250, due - Date.now()));
      if (workerRef.current) workerRef.current.postMessage(ms);
      else timeout = setTimeout(look, ms);
    };
    const look = () => tickClock().then(wait);
    try {
      workerRef.current = new Worker(new URL("../../../lib/clock-worker.js", import.meta.url), { type: "module" });
      workerRef.current.onmessage = look;
      workerRef.current.onerror = () => {
        workerRef.current = null;
        wait();
      };
    } catch {
      workerRef.current = null;
    }
    look();
    const onVisible = () => document.visibilityState === "visible" && look();
    // A press lets this browser make a sound later.
    const ready = () => wakeSound();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pointerup", ready, { once: true });
    window.addEventListener("keyup", ready, { once: true });
    return () => {
      over = true;
      clearTimeout(timeout);
      workerRef.current?.terminate();
      workerRef.current = null;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pointerup", ready);
      window.removeEventListener("keyup", ready);
    };
  }, [due]);

  const ringing = here
    ? [
        ...clock.alarms.filter((alarm) => alarm.ringing).map((alarm) => ({ kind: "alarm", id: alarm.id, title: alarm.name || "Alarm", about: clockText(...alarm.time.split(":").map(Number), clock.hour24) })),
        ...clock.timers.filter((timer) => timer.ringing).map((timer) => ({ kind: "timer", id: timer.id, title: timer.name || "Timer", about: `${exactly(timer.durationMs)}, finished` })),
      ]
    : [];
  const count = ringing.length;
  const loud = count > 0 && clock.sounding && systemSounds && soundChoices.alarms;
  useEffect(() => (loud ? ringSound() : undefined), [loud, count]);

  // The tab says so too, for someone looking at another one.
  const first = ringing[0]?.title;
  useEffect(() => {
    if (!first) return undefined;
    const before = document.title;
    const now = `(${first}) Sparetime`;
    document.title = now;
    return () => {
      if (document.title === now) document.title = before;
    };
  }, [first]);

  // Where Clock is open at it, the plate under the ringing one has these keys.
  const shown = ringing.filter(({ kind }) => !(at.pathname === "/program/clock" && at.view === `${kind}s`));
  if (!shown.length || entered === null) return null;
  return (
    <div role="alert" data-beside={at.pathname === "/program/clock" || undefined} className="st-chime">
      {shown.map(({ kind, id, title, about }) => (
        <div key={id} className="st-chime-board">
          <Drawn draw={drawNotice} />
          <Instrument draw={kind === "alarm" ? shaking : empty} scale={2} every={reduceMotion || kind === "timer" ? 0 : 90} />
          <div>
            <p><b>{title}</b>{about}</p>
            <button type="button" aria-label={`Stop ${title}`} onClick={() => stopRinging(kind, id)} className="st-hand" data-main>Stop</button>
            {kind === "alarm" ? <button type="button" onClick={() => ringAgain(id)} className="st-hand">10 more minutes</button> : <button type="button" onClick={() => addMinute(id)} className="st-hand">1 more minute</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
