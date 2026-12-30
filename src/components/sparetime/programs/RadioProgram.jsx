import { useCallback, useEffect, useRef, useState } from "react";
import ClockDock from "@/components/sparetime/ClockDock";
import ShareToBulletin from "@/components/sparetime/ShareToBulletin";
import Cut from "@/components/sparetime/home/Cut";
import Knob from "@/components/sparetime/radio/Knob";
import SleepTimer from "@/components/sparetime/radio/SleepTimer";
import { StationKeys, StationNames } from "@/components/sparetime/radio/StationNames";
import TuningDial from "@/components/sparetime/radio/TuningDial";
import VolumeKnob from "@/components/sparetime/radio/VolumeKnob";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { radioLevel, recallRadio, selectStation, toggleRadio, tuneBetween, useRadio } from "@/lib/playback";
import { drawRadioRoom, needleAt, planRadio } from "@/lib/radio-room";
import { DIAL_END, DIAL_GAP, STATIONS, readDial, stationIndex } from "@/lib/radio-stations";

const ROUND = 30; // how far along the scale one whole turn of the tuning knob goes: three stations
const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/**
 * Radio: ten stations on one dial, made live as they play. The set stands in front of a window, and outside it is wherever
 * the station comes from. Leaving keeps it playing; at home it's the radio on the sill.
 */
export default function RadioProgram() {
  const closeProgram = useCloseProgram();
  const openFrom = useOpenFrom("radio");
  const radio = useRadio();
  const [turning, setTurning] = useState(null); // where the needle is while it's being moved
  const hand = useRef(0); // where the tuning knob has it, before it's rounded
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

  const { stationId: station, playing: on, moment } = radio;
  const draw = useCallback((plan, part) => drawRadioRoom(plan, part, { station, on, between, moment, live: radioLevel }), [station, on, between, moment]);
  const status = radio.interrupted ? "Paused while something else plays" : on ? "Playing" : radio.used ? "Paused" : "Ready to play";
  const trouble = radio.error ?? radio.notice;
  const line = trouble ?? (between ? (on ? "Static." : "Nothing here.") : radio.interrupted ? `${status}.` : moment ?? radio.station.about);

  return (
    <Room programId="radio" title="Radio" planOf={planRadio} draw={draw} foot={false} onClose={closeProgram}>
      {({ plan, place }) => {
        const { scale } = plan, from = needleAt(plan, 0) * scale, span = plan.span * scale, every = span / (STATIONS.length - 1);
        return (
          <div className="st-set" data-lit={on || undefined} data-shape={plan.shape} data-names={plan.names} data-tight={plan.tight || undefined}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><ClockDock onOpen={() => openFrom("clock", { focus: null }, { view: "timers" })} rest={null} /></div> : null}
            <div className="st-set-share" style={place(plan.share)}><ShareToBulletin from="radio" label={plan.wide ? undefined : "Share"} share={{ kind: "radio", id: station, title: "", text: "" }} /></div>

            <section aria-label="Now playing" className="st-set-says" style={place(plan.head)}>
              <h2>{between ? "Between stations" : radio.station.name}</h2>
              <p>{line}</p>
              <small data-stops={radio.sleepAt ? true : undefined}>{radio.sleepAt ? `Stops at ${clock(radio.sleepAt)}` : between ? "" : `Good for ${radio.station.use.toLowerCase()}`}</small>
              <p role="status" className="sr-only">{radio.station.name}. {status}.{radio.sleepAt ? ` Radio stops at ${clock(radio.sleepAt)}.` : ""}</p>
              {trouble ? <p role="alert" className="sr-only">{trouble}</p> : null}
            </section>
            <div className="st-set-band" style={place(plan.band)}><TuningDial position={position} index={index} from={from} span={span} onTurn={turn} onSettle={settle} /></div>
            {plan.over ? <StationNames currentId={station} from={from} every={every} onChoose={settle} style={place(plan.over)} /> : null}
            {plan.under ? <StationNames under currentId={station} from={from} every={every} onChoose={settle} style={place(plan.under)} /> : null}
            {plan.keys ? <StationKeys currentId={station} onChoose={settle} style={place(plan.keys)} /> : null}

            <div className="st-set-turner" style={place(plan.volume)}><VolumeKnob volume={radio.volume} /><span aria-hidden="true"><Cut>Volume</Cut></span></div>
            <SleepTimer minutes={radio.sleepMinutes} style={place(plan.sleep)} />
            <button type="button" onClick={toggleRadio} data-down={on || undefined} className="st-hand st-button st-set-play" style={place(plan.play)}>
              <i aria-hidden="true" data-mark={on ? "pause" : "play"} />{on ? "Pause" : "Play"}
            </button>
            {/* The other hold on the same needle. The scale is the one for the keyboard and for reading aloud. */}
            <div className="st-set-turner" aria-hidden="true" style={place(plan.tuning)}>
              <Knob
                angle={(position / ROUND) * 360}
                onHold={() => { hand.current = position; }}
                onTurn={(by) => { hand.current = Math.min(DIAL_END, Math.max(0, hand.current + (by / 360) * ROUND)); turn(Math.round(hand.current)); }}
                onLetGo={() => settle(readDial(hand.current).index)}
              />
              <span><Cut>Tuning</Cut></span>
            </div>
          </div>
        );
      }}
    </Room>
  );
}
