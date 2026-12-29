import { useEffect } from "react";
import { radioLevel, recallRadio, toggleRadio, useRadio } from "@/lib/playback";
import { STATIONS, stationIndex } from "@/lib/radio-stations";

/** The switch on the entrance's radio. It comes along after the picture, so the entrance never waits for it. `heard` is told what it's doing. */
export default function LipRadio({ style, heard }) {
  const radio = useRadio();
  useEffect(() => recallRadio(), []);
  useEffect(() => {
    heard.current = { on: radio.playing, place: stationIndex(radio.stationId) / (STATIONS.length - 1), level: radioLevel };
  }, [heard, radio.playing, radio.stationId]);
  const words = `${radio.playing ? "Pause" : "Play"} the radio`;
  return <button type="button" aria-label={words} title={words} aria-pressed={radio.playing} onClick={toggleRadio} className="st-hand" style={style} />;
}
