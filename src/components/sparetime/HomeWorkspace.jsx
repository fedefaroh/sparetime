import { useEffect, useState } from "react";
import HomeView from "@/components/sparetime/HomeView";
import { useMinute } from "@/hooks/useMinute";
import { GREETINGS, dayPart } from "@/lib/day-part";
import { whatIsWaiting } from "@/lib/home-waiting";
import { readStoredString } from "@/lib/storage";

/**
 * Home: the window in the light of the hour, the wordmark, and one quiet line: a
 * greeting and one thing of yours that is waiting, with a way back to it. With
 * nothing waiting it says what Sparetime is.
 */
export default function HomeWorkspace({ programs, lastId, rainFalling, onOpen }) {
  const now = useMinute();
  const part = now ? dayPart(now) : null;
  const [waiting, setWaiting] = useState(null);
  const shown = programs.map((program) => program.id).join();

  // Read once the page is in the browser, and again when the part of the day or the programs change.
  useEffect(() => {
    if (part) setWaiting(whatIsWaiting(part, programs, readStoredString, lastId));
  }, [part, shown, lastId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="st-home">
      <HomeView moving={rainFalling} />
      <div className="st-home-words">
        <h1 className="st-display-xl st-home-wordmark">Sparetime</h1>
        {part ? (
          <p className="st-home-line">
            <span className="st-home-greeting">{GREETINGS[part]}</span>{" "}
            {waiting ? waiting.line : "A quiet little computer for spare moments."}{" "}
            {waiting ? (
              <button type="button" onClick={() => onOpen(waiting.program)} aria-label={`${waiting.action}: ${waiting.program.name}`} className="st-hand st-home-link">
                {waiting.action}
              </button>
            ) : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}
