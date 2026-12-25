import { useEffect, useState } from "react";
import Flight from "@/components/sparetime/mothlight/Flight";
import NightList from "@/components/sparetime/mothlight/NightList";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { createRun } from "@/lib/mothlight-engine";
import { NIGHTS } from "@/lib/mothlight-nights";
import { MOTHLIGHT_RECORDS_KEY, addFlight, parseRecords, recordsText } from "@/lib/mothlight-records";
import { keepRun, keptRun } from "@/lib/mothlight-session";
import { readStoredString, writeStoredString } from "@/lib/storage";

/** Mothlight: six nights of lights to land on, and one that never ends. */
export default function MothlightProgram() {
  const closeProgram = useCloseProgram();
  const [records, setRecords] = useState(() => parseRecords(readStoredString(MOTHLIGHT_RECORDS_KEY)));
  // The flight on screen, or no run for the list of nights. `number` makes each flight new.
  const [flight, setFlight] = useState(() => ({ run: keptRun(), resumed: true, number: 0 }));
  const { run } = flight;

  // Closing the window keeps an unfinished flight; leaving it for the list does not.
  useEffect(() => {
    keepRun(null);
    return () => keepRun(run);
  }, [run]);

  const fly = (id) => setFlight(({ number }) => ({ run: createRun(id), resumed: false, number: number + 1 }));
  // Saved at every light, so a flight left halfway still counts.
  const save = (current) => {
    // Another tab may have saved since this one opened.
    const before = parseRecords(readStoredString(MOTHLIGHT_RECORDS_KEY));
    const next = addFlight(before, current);
    setRecords(next);
    if (next !== before) writeStoredString(MOTHLIGHT_RECORDS_KEY, recordsText(next));
  };

  return (
    <ProgramWindow title="Mothlight" onClose={closeProgram}>
      {run ? (
        <Flight
          key={flight.number}
          run={run}
          startPaused={flight.resumed}
          best={records[run.night]}
          onLight={save}
          onAgain={() => fly(run.night)}
          onNext={() => fly(NIGHTS[NIGHTS.findIndex((night) => night.id === run.night) + 1].id)}
          onNights={() => setFlight(({ number }) => ({ run: null, resumed: false, number }))}
        />
      ) : (
        <NightList records={records} onChoose={fly} />
      )}
    </ProgramWindow>
  );
}
