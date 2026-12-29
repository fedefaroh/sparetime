import { useEffect, useState } from "react";
import ChapterList from "@/components/sparetime/penalties/ChapterList";
import Match from "@/components/sparetime/penalties/Match";
import { CHAPTERS } from "@/lib/penalties-chapters";
import { createRun } from "@/lib/penalties-engine";
import { PENALTIES_KEY, addRun, parseRecords, recordsText } from "@/lib/penalties-records";
import { keepRun, keptRun } from "@/lib/penalties-session";
import { readStoredString, writeStoredString } from "@/lib/storage";

/** Seven places, one ball, and extra time for as long as it lasts. The Sports Ground's penalties. */
export default function Places({ onLeave }) {
  const [records, setRecords] = useState(() => parseRecords(readStoredString(PENALTIES_KEY)));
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
    const before = parseRecords(readStoredString(PENALTIES_KEY));
    const next = addRun(before, current);
    setRecords(next);
    if (next !== before) writeStoredString(PENALTIES_KEY, recordsText(next));
  };

  return run ? (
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
    <ChapterList records={records} onChoose={play} onLeave={onLeave} />
  );
}
