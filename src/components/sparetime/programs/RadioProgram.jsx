import { useEffect, useState } from "react";
import ShareToBulletin from "@/components/sparetime/ShareToBulletin";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import RadioScene from "@/components/sparetime/radio/RadioScene";
import SleepTimer from "@/components/sparetime/radio/SleepTimer";
import StationList from "@/components/sparetime/radio/StationList";
import TuningDial from "@/components/sparetime/radio/TuningDial";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { recallRadio, selectStation, setRadioVolume, toggleRadio, tuneBetween, useRadio } from "@/lib/playback";
import { DIAL_GAP, STATIONS, readDial, stationIndex } from "@/lib/radio-stations";

/**
 * Radio: ten stations on one dial, made live as they play. Closing the window leaves it
 * playing; the control in the status bar takes over.
 */
export default function RadioProgram() {
  const closeProgram = useCloseProgram();
  const radio = useRadio();
  const [turning, setTurning] = useState(null); // where the dial is while it is being dragged
  useEffect(recallRadio, []);

  const index = stationIndex(radio.stationId);
  const position = turning ?? index * DIAL_GAP;
  const between = turning !== null && !readDial(turning).clear;

  const turn = (value) => {
    const { index: near, clear } = readDial(value);
    setTurning(value);
    if (clear) selectStation(STATIONS[near].id);
    tuneBetween(!clear);
  };
  const settle = (next) => {
    setTurning(null);
    selectStation(STATIONS[next].id);
    tuneBetween(false);
  };

  const status = radio.interrupted ? "Paused while something else plays" : radio.playing ? "Playing" : radio.used ? "Paused" : "Ready to play";

  return (
    <ProgramWindow title="Radio" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[40rem] space-y-4">
        <RadioScene station={radio.station} playing={radio.playing} position={position} between={between} moment={radio.moment} />

        <section aria-label="Now playing" className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-[1.375rem] leading-tight">{between ? "Between stations" : radio.station.name}</h3>
              <p className="mt-0.5 min-h-[2.6em] text-[15px] leading-snug text-[var(--st-ink-soft)]">{between ? "Static." : radio.moment ?? radio.station.about}</p>
            </div>
            <button type="button" onClick={toggleRadio} className="st-hand st-button st-button-primary min-w-[6rem] shrink-0">
              {radio.playing ? "Pause" : "Play"}
            </button>
          </div>
          <TuningDial position={position} index={index} onTurn={turn} onSettle={settle} />
          <p role="status" className="sr-only">{radio.station.name}. {status}.</p>
          {radio.error || radio.notice ? <p role="alert" className="text-sm">{radio.error ?? radio.notice}</p> : null}
        </section>

        <div className="grid gap-x-6 gap-y-2 border-y border-[var(--st-line)] py-3 window-wide:grid-cols-2">
          <label className="flex min-h-[var(--st-touch)] items-center gap-3 text-[15px]">
            Volume
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(radio.volume * 100)}
              onChange={(event) => setRadioVolume(Number(event.target.value) / 100)}
              className="st-hand h-11 min-w-0 flex-1 accent-[var(--st-ink)]"
            />
          </label>
          <SleepTimer minutes={radio.sleepMinutes} endsAt={radio.sleepAt} />
        </div>

        <ShareToBulletin from="radio" share={{ kind: "radio", id: radio.stationId, title: "", text: "" }} />
        <StationList currentId={radio.stationId} onChoose={(id) => settle(stationIndex(id))} />
      </div>
    </ProgramWindow>
  );
}
