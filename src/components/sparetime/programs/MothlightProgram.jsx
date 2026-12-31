import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Flight from "@/components/sparetime/mothlight/Flight";
import Porch from "@/components/sparetime/mothlight/Porch";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { drawPorchRoom, planPorch } from "@/lib/moth-porch";
import { createRun, release } from "@/lib/mothlight-engine";
import { NIGHTS, findNight } from "@/lib/mothlight-nights";
import { MOTHLIGHT_RECORDS_KEY, addFlight, parseRecords, recordsText } from "@/lib/mothlight-records";
import { keepRun, keptRun } from "@/lib/mothlight-session";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};
const unfinished = (run) => Boolean(run?.started) && (run.phase === "flying" || run.phase === "perched");

/**
 * Mothlight: six nights of lights to land on, and one that never ends. A night is chosen on the back porch, where a lantern
 * hangs for each, and the flight takes the porch's place. The rules are in mothlight-engine.js, the routes in
 * mothlight-nights.js, the porch in moth-porch.js and the flight's picture in mothlight-draw.js. The server can't know what
 * is saved, so it's drawn on the device.
 */
export default function MothlightProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <Mothlight /> : <div className="st-room-stage" />;
}

function Mothlight() {
  const closeProgram = useCloseProgram();
  const { reduceMotion } = useSparetime();
  const [records, setRecords] = useState(() => parseRecords(readStoredString(MOTHLIGHT_RECORDS_KEY)));
  const [saved, setSaved] = useState(true);
  // The flight there is, if any, and whether it's on the screen or waiting on the porch. `number` makes each flight new.
  const [flight, setFlight] = useState(() => ({ run: keptRun(), on: Boolean(keptRun()), resumed: true, number: 0 }));
  const { run, on } = flight, last = useRef(run);

  // An unfinished flight is still there after closing the program, or going back to the porch.
  useEffect(() => { last.current = run; }, [run]);
  useEffect(() => { keepRun(null); return () => keepRun(last.current); }, []);

  const fly = (id) => setFlight(({ number }) => ({ run: createRun(id), on: true, resumed: false, number: number + 1 }));
  const carryOn = () => setFlight((was) => ({ ...was, on: true, resumed: true, number: was.number + 1 }));
  const leave = () => { release(run); setFlight((was) => ({ ...was, on: false })); };
  // Saved at every light, so a flight left halfway still counts.
  const save = (current) => {
    // Another tab may have saved since this one opened.
    const before = parseRecords(readStoredString(MOTHLIGHT_RECORDS_KEY));
    const next = addFlight(before, current);
    setRecords(next);
    if (next !== before) setSaved(writeStoredString(MOTHLIGHT_RECORDS_KEY, recordsText(next)));
  };

  return (
    <Room programId="mothlight" title="Mothlight" heading={on ? findNight(run.night)?.name ?? "Until morning" : "Mothlight"} hour="lamp" planOf={planPorch} draw={drawPorchRoom} foot={false} onStep={() => (on ? leave : null)} onClose={closeProgram}>
      {({ plan, place }) => (
        <div className="st-vera st-moth" data-shape={plan.shape} data-short={plan.shape === "low" || (plan.shape === "narrow" && plan.h < 330) ? "" : undefined}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          {on ? (
            <Flight
              key={flight.number}
              plan={plan}
              place={place}
              run={run}
              startPaused={flight.resumed && run.phase === "flying"} // resting on a lamp, it can simply go on
              best={records[run.night]}
              still={reduceMotion}
              onLight={save}
              onAgain={() => fly(run.night)}
              onNext={() => fly(NIGHTS[NIGHTS.findIndex((night) => night.id === run.night) + 1].id)}
              onPorch={leave}
            />
          ) : (
            <Porch plan={plan} place={place} records={records} came={run?.night ?? null} waiting={unfinished(run) ? run.night : null} still={reduceMotion} onFly={fly} onCarryOn={carryOn} />
          )}
          {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
        </div>
      )}
    </Room>
  );
}
