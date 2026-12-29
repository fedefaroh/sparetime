import { useEffect, useState } from "react";
import HomeRadio, { RadioOnSill } from "@/components/sparetime/HomeRadio";
import HomeView from "@/components/sparetime/HomeView";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { isProgramLaunchable } from "@/lib/availability";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useMinute } from "@/hooks/useMinute";
import { dayPart } from "@/lib/day-part";
import { whatIsWaiting } from "@/lib/home-waiting";
import { greeting } from "@/lib/person";
import { useRadio } from "@/lib/playback";
import { readStoredString } from "@/lib/storage";

/**
 * Home: the window in the light of the hour, Sparetime's name standing on the shelf under it, and
 * one quiet line on a note: a greeting, by name if there is one, and one thing of yours that is waiting, with a way back to it. With
 * nothing waiting it says what Sparetime is. The radio on the sill works, and once it has been
 * used its controls stand beside it, or in a row over the name where the window is small.
 */
export default function HomeWorkspace({ programs, lastId, rainFalling, onOpen }) {
  const { name } = usePreferences();
  const now = useMinute();
  const part = now ? dayPart(now) : null;
  const [waiting, setWaiting] = useState(null);
  const [fit, setFit] = useState(null);
  const { used } = useRadio();
  const { isInstalled } = useInstalledPrograms();
  const hasRadio = isInstalled("radio");
  const controls = hasRadio && used;
  const radio = programs.find(({ id }) => id === "radio");
  const shown = programs.map((program) => program.id).join();

  // Read once the page is in the browser, and again when the part of the day or the programs change.
  useEffect(() => {
    if (part) setWaiting(whatIsWaiting(part, programs.filter(({ id }) => isProgramLaunchable(id)), readStoredString, lastId));
  }, [part, shown, lastId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="st-home">
      <HomeView moving={rainFalling} row={controls} onFit={setFit} />
      {hasRadio && fit ? <RadioOnSill fit={fit} /> : null}
      {controls && fit && !fit.small ? <HomeRadio fit={fit} onOpen={radio && (() => onOpen(radio))} /> : null}
      {controls && fit?.small ? <HomeRadio fit={fit} onOpen={radio && (() => onOpen(radio))} /> : null}
      <h1 className="sr-only">Sparetime</h1>
      {part && fit ? (
        <p className="st-home-line" style={{ "--over": `${fit.over}px`, "--room": `${fit.room}px` }}>
          <span className="st-home-greeting">{greeting(part, name)}</span>{" "}
          {waiting ? waiting.line : "A quiet little computer for spare moments."}{" "}
          {waiting ? (
            <button type="button" onClick={() => onOpen(waiting.program)} aria-label={`${waiting.action}: ${waiting.program.name}`} className="st-hand st-home-link">
              {waiting.action}
            </button>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
