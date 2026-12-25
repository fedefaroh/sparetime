import { useEffect, useState } from "react";
import ChapterList from "@/components/sparetime/lastkick/ChapterList";
import Match from "@/components/sparetime/lastkick/Match";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { CHAPTERS } from "@/lib/lastkick-chapters";
import { createRun } from "@/lib/lastkick-engine";
import { LASTKICK_RECORDS_KEY, addRun, parseRecords, recordsText } from "@/lib/lastkick-records";
import { keepRun, keptRun } from "@/lib/lastkick-session";
import { readStoredString, writeStoredString } from "@/lib/storage";

/** Last Kick: seven places, one ball, and extra time for as long as it lasts. */
export default function LastKickProgram() {
  const closeProgram = useCloseProgram();
  const [records, setRecords] = useState(() => parseRecords(readStoredString(LASTKICK_RECORDS_KEY)));
  // The game on screen, or no run for the list of places. `number` makes each game new.
  const [match, setMatch] = useState(() => ({ run: keptRun(), resumed: true, number: 0 }));
  const { run } = match;

  // Closing the window keeps an unfinished game; leaving it for the list does not.
  useEffect(() => {
    keepRun(null);
    return () => keepRun(run);
  }, [run]);

  const play = (id) => setMatch(({ number }) => ({ run: createRun(id), resumed: false, number: number + 1 }));
  const save = (current) => {
    // Another tab may have saved since this one opened.
    const before = parseRecords(readStoredString(LASTKICK_RECORDS_KEY));
    const next = addRun(before, current);
    setRecords(next);
    if (next !== before) writeStoredString(LASTKICK_RECORDS_KEY, recordsText(next));
  };

  return (
    <ProgramWindow title="Last Kick" onClose={closeProgram}>
      {run ? (
        <Match
          key={match.number}
          run={run}
          startPaused={match.resumed}
          best={records.extra}
          onResult={save}
          onAgain={() => play(run.id)}
          onNext={() => play(CHAPTERS[CHAPTERS.findIndex((chapter) => chapter.id === run.id) + 1].id)}
          onPlaces={() => setMatch(({ number }) => ({ run: null, resumed: false, number }))}
        />
      ) : (
        <ChapterList records={records} onChoose={play} />
      )}
    </ProgramWindow>
  );
}
