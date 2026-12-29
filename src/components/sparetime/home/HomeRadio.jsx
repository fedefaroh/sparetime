import { playRadio, selectStation, setRadioVolume, toggleRadio, useRadio } from "@/lib/playback";
import { STATIONS, stationIndex } from "@/lib/radio-stations";

/** What the radio has to say for itself, in a sentence. */
export const radioLine = (radio) => radio.error ?? radio.notice ?? (radio.interrupted ? "Paused while something else plays." : radio.playing ? radio.moment ?? radio.station.about : "");

/**
 * The radio's other half, standing beside it on the sill once it has been used: what's on, and its keys. `room` is how
 * wide it is in CSS pixels, and decides what there's space for. The radio itself is always there to press as well.
 */
export default function HomeRadio({ style, room, onOpen }) {
  const radio = useRadio();
  const move = (by) => {
    selectStation(STATIONS[(stationIndex(radio.stationId) + by + STATIONS.length) % STATIONS.length].id);
    if (!radio.playing) playRadio();
  };

  return (
    <section aria-label="Radio" className="st-tuner" style={style}>
      {room >= 250 ? (
        <button type="button" onClick={onOpen} className="st-hand st-tuner-words">
          <span className="sr-only">Open Radio. </span>
          <span className="st-tuner-name">{radio.station.name}</span>
          <span className="st-tuner-line">{radio.playing ? "On now" : "Paused"}</span>
        </button>
      ) : null}
      {room >= 120 ? <button type="button" onClick={toggleRadio} className="st-hand st-tuner-key is-main"><span>{radio.playing ? "Pause" : "Play"}</span></button> : null}
      {room >= 210 ? <button type="button" aria-label="Station before" onClick={() => move(-1)} className="st-hand st-tuner-key"><i aria-hidden="true" className="is-before" /></button> : null}
      <button type="button" aria-label="Next station" onClick={() => move(1)} className="st-hand st-tuner-key"><i aria-hidden="true" /></button>
      {room >= 360 ? <input type="range" aria-label="Volume" min={0} max={100} step={5} value={Math.round(radio.volume * 100)} onChange={(event) => setRadioVolume(Number(event.target.value) / 100)} className="st-hand st-tuner-volume" /> : null}
      <p role="status" className="sr-only">{`${radio.station.name}. ${radio.playing ? "Playing" : "Paused"}.`}</p>
    </section>
  );
}
