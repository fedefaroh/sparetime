import { useEffect, useRef } from "react";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { nextDue } from "@/lib/clock-core";
import { clockText, exactly } from "@/lib/clock-format";
import { addMinute, loadClock, ringAgain, stopRinging, tickClock, useClockStore } from "@/lib/clock-store";
import { ringSound, wakeSound } from "@/lib/system-sounds";

/**
 * Keeps alarms and timers wherever the person is in Sparetime, and shows what is ringing.
 * It never takes the focus, and a removed Clock is silent.
 */
export default function ClockWatch() {
  const clock = useClockStore();
  const { isInstalled } = useInstalledPrograms();
  const { systemSounds, soundChoices } = usePreferences();
  const { entered } = useSparetime();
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

  if (!count || entered === null) return null;
  return (
    <div role="alert" className="fixed inset-x-3 bottom-12 z-[90] mx-auto max-h-[70dvh] max-w-[24rem] space-y-2 overflow-y-auto">
      {ringing.map(({ kind, id, title, about }) => (
        <div key={id} className="space-y-3 rounded-[var(--st-radius-lg)] border border-[var(--st-display-soft)] bg-[var(--st-display)] p-4 text-[var(--st-display-text)]">
          <div>
            <p className="break-words text-[1.125rem] font-semibold">{title}</p>
            <p className="text-[15px] text-[var(--st-display-soft)]">{about}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-label={`Stop ${title}`} onClick={() => stopRinging(kind, id)} className="st-hand st-button border-[var(--st-display-text)] bg-[var(--st-display-text)] text-[var(--st-display)] hover:bg-[var(--st-display-soft)]">Stop</button>
            {kind === "alarm" ? <button type="button" onClick={() => ringAgain(id)} className="st-hand st-button st-button-display">10 more minutes</button> : <button type="button" onClick={() => addMinute(id)} className="st-hand st-button st-button-display">1 more minute</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
