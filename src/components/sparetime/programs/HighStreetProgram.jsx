import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import Reading from "@/components/sparetime/highstreet/Reading";
import Setup from "@/components/sparetime/highstreet/Setup";
import Street from "@/components/sparetime/highstreet/Street";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { makeNews } from "@/lib/high-street-news";
import { createGame } from "@/lib/high-street-rules";
import { HIGH_STREET_KEY, isUnderWay, newsFor, parseStreet, resultsLine, seatsFor, streetText, withResult } from "@/lib/high-street-saved";
import { drawCounter, planCounter } from "@/lib/street-counter";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};

/**
 * High Street: Sparetime's board game. The valley's town, with the shops to share out: for one day, or until there's one person left.
 * It's played at a shop counter, under a window with the whole town in it (street-counter.js). The server can't know what's saved, so
 * the counter's set out on the device.
 */
export default function HighStreetProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <HighStreet /> : <div className="st-room-stage" />;
}

function HighStreet() {
  const closeProgram = useCloseProgram();
  const [all, setAll] = useState(() => parseStreet(readStoredString(HIGH_STREET_KEY)));
  const [before, setBefore] = useState(() => !all.game);
  const [reading, setReading] = useState(null); // on the counter: { how } | { seat } | { town } | { place }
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
    setBefore(false);
  };
  const isReading = Boolean(reading), planOf = useCallback((w, h) => planCounter(w, h, { reading: isReading, before }), [isReading, before]);
  const close = () => setReading(null), how = () => setReading({ how: true }), look = (place) => setReading({ place }), back = isUnderWay(all.game) ? () => setBefore(false) : null;
  const g = before ? null : all.game;
  return (
    <Room programId="high-street" title="High Street" planOf={planOf} draw={drawCounter} foot={false} onStep={() => (reading ? close : before ? back : null)} onClose={closeProgram}>
      {({ plan, place }) => (
        <div className="st-vera st-parade" data-shape={plan.shape} data-tight={plan.tight || undefined} data-big={(plan.front?.w ?? 0) > 200 || undefined}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          {g ? <Street plan={plan} place={place} game={g} reading={reading} onKeep={(game) => save({ game })} onOver={(game) => save(withResult(latest.current, game))} onAgain={open} onSetup={() => setBefore(true)} onHow={how} onPlace={look} onBook={(seat) => setReading({ seat })} onTown={() => setReading({ town: true })} />
            : <Setup reading={reading} plan={plan} place={place} set={all.set} results={resultsLine(all)} onSet={(set) => save({ set })} onOpen={open} onHow={how} onPlace={look} onBack={back} />}
          {reading ? <Reading g={g} mode={g?.mode ?? all.set.mode} what={reading} plan={plan} place={place} onRead={setReading} onClose={close} /> : null}
          {unkept ? <p role="alert" className="st-vera-unsaved">This browser isn’t letting Sparetime save, so your street won’t be here next time.</p> : null}
        </div>
      )}
    </Room>
  );
}
