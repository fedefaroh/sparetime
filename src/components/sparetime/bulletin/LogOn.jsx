import { useEffect, useState } from "react";
import Masthead from "@/components/sparetime/bulletin/Masthead";
import Picture from "@/components/sparetime/bulletin/Picture";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";

const LINES = ["Dialing…", "Line open.", "Welcome back."];
const LINE = 420; // ms

/** Pressing Log on: a short wait while the line opens, never longer than it takes to read. */
export default function LogOn({ profile, onLogOn, onDone }) {
  const { reduceMotion } = useSparetime();
  const [shown, setShown] = useState(0); // lines on screen; 0 before Log on is pressed
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!shown || shown >= LINES.length) return undefined;
    const timer = setTimeout(() => setShown(shown + 1), LINE);
    return () => clearTimeout(timer);
  }, [shown]);
  useEffect(() => {
    if (!ready || shown < LINES.length) return undefined;
    const timer = setTimeout(onDone, reduceMotion ? 0 : LINE);
    return () => clearTimeout(timer);
  }, [ready, shown, reduceMotion, onDone]);

  const start = async () => {
    setFailed(false);
    setReady(false);
    setShown(reduceMotion ? LINES.length : 1);
    try {
      await onLogOn();
      setReady(true);
    } catch {
      setShown(0);
      setFailed(true);
    }
  };

  return (
    <div className="mx-auto max-w-[24rem] space-y-5">
      <Masthead>A place to leave a note.</Masthead>
      <div className="flex items-center gap-3">
        <Picture id={profile.picture} size={56} />
        <div className="min-w-0">
          <p className="truncate text-[17px] font-semibold">{profile.name || `@${profile.handle}`}</p>
          <p className="truncate text-[15px] text-[var(--st-ink-soft)]">@{profile.handle}</p>
        </div>
      </div>
      {shown ? (
        <div role="status" className="min-h-[5.5rem] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-3 text-[15px] leading-relaxed">
          {LINES.slice(0, shown).map((line) => <p key={line}>{line}</p>)}
        </div>
      ) : (
        <button type="button" onClick={start} className="st-hand st-button st-button-primary w-full">Log on</button>
      )}
      {failed ? <p role="alert" className="text-[15px] leading-snug">The line didn’t open. Try again in a moment.</p> : null}
    </div>
  );
}
