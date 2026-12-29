import { useEffect } from "react";
import { playRadio, recallRadio, selectStation, setRadioVolume, toggleRadio, useRadio } from "@/lib/playback";
import { STATIONS, stationIndex } from "@/lib/radio-stations";

/** The radio on the sill at home: press it to play or pause. `fit` is where HomeView drew it. */
export function RadioOnSill({ fit }) {
  const radio = useRadio();
  useEffect(() => recallRadio(), []);
  const { scale, sill, radio: left } = fit;
  const label = `${radio.playing ? "Pause" : "Play"} the radio on the sill, ${radio.station.name}`;
  return <button type="button" title={radio.playing ? "Pause the radio" : "Play the radio"} aria-label={label} onClick={toggleRadio} className="st-hand st-sill-radio" style={{ left: left - 2 * scale, top: sill - 28 * scale, width: 50 * scale, height: 28 * scale }} />;
}

/** What the radio at home is playing, and its controls. The station's name opens Radio itself. */
export default function HomeRadio({ fit, onOpen }) {
  const radio = useRadio();
  const move = (by) => {
    selectStation(STATIONS[(stationIndex(radio.stationId) + by + STATIONS.length) % STATIONS.length].id);
    if (!radio.playing) playRadio();
  };
  const line = radio.error ?? radio.notice ?? (radio.interrupted ? "Paused while something else plays." : radio.playing ? radio.moment ?? radio.station.about : "Paused.");
  const left = fit.radio + 56 * fit.scale;
  const place = fit.small ? { top: fit.sill + 12 } : { left, bottom: `calc(100% - ${fit.sill}px)`, "--to-middle": `${Math.round(fit.middle - 2.5 * fit.scale - 6 - left)}px` };
  return (
    <section aria-label="Radio" className={`st-home-radio ${fit.small ? "" : "is-panel"}`} style={place}>
      <button type="button" onClick={onOpen} className="st-hand st-home-radio-words">
        <span className="sr-only">Open Radio. </span>
        <span className="st-home-radio-name">{radio.station.name}</span>
        <span className="st-home-radio-line">{line}</span>
      </button>
      <div className="st-home-radio-keys">
        <button type="button" onClick={toggleRadio} className="st-hand st-home-radio-key is-main">{radio.playing ? "Pause" : "Play"}</button>
        {fit.small ? null : <button type="button" aria-label="Station before" onClick={() => move(-1)} className="st-hand st-home-radio-key">←</button>}
        <button type="button" aria-label="Next station" onClick={() => move(1)} className="st-hand st-home-radio-key">→</button>
        <label className="st-home-radio-volume">
          Volume
          <input type="range" min={0} max={100} step={5} value={Math.round(radio.volume * 100)} onChange={(event) => setRadioVolume(Number(event.target.value) / 100)} className="st-hand" />
        </label>
      </div>
      <p role="status" className="sr-only">{`${radio.station.name}. ${radio.playing ? "Playing" : "Paused"}.`}</p>
    </section>
  );
}
