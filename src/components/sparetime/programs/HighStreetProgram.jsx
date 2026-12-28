import { useRef, useState } from "react";
import Setup from "@/components/sparetime/highstreet/Setup";
import Street from "@/components/sparetime/highstreet/Street";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { makeNews } from "@/lib/high-street-news";
import { createGame } from "@/lib/high-street-rules";
import { HIGH_STREET_KEY, isUnderWay, newsFor, parseStreet, resultsLine, seatsFor, streetText, withResult } from "@/lib/high-street-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

/** High Street: Sparetime's board game. The valley's town, with the shops to share out: for one day, or until there's one person left. */
export default function HighStreetProgram() {
  const closeProgram = useCloseProgram();
  const [all, setAll] = useState(() => parseStreet(readStoredString(HIGH_STREET_KEY)));
  const [at, setAt] = useState(() => (all.game ? "street" : "setup"));
  const [unkept, setUnkept] = useState(false); // the browser wouldn't save the last thing
  const latest = useRef(all);
  const save = (change) => {
    latest.current = { ...latest.current, ...change };
    setAll(latest.current);
    setUnkept(!writeStoredString(HIGH_STREET_KEY, streetText(latest.current)));
  };
  const open = () => {
    const { set } = latest.current;
    save({ game: createGame({ mode: set.mode, seats: seatsFor(set), hours: set.hours, news: makeNews(newsFor(set)) }) });
    setAt("street");
  };
  return (
    <ProgramWindow title="High Street" onClose={closeProgram}>
      {unkept ? <p role="status" className="mb-3 text-[15px]">This browser isn’t letting Sparetime save, so your street won’t be here next time.</p> : null}
      {at === "street" ? (
        <Street game={all.game} onKeep={(game) => save({ game })} onOver={(game) => save(withResult(latest.current, game))} onAgain={open} onSetup={() => setAt("setup")} />
      ) : (
        <Setup set={all.set} results={resultsLine(all)} onSet={(set) => save({ set })} onOpen={open} onBack={isUnderWay(all.game) ? () => setAt("street") : null} />
      )}
    </ProgramWindow>
  );
}
