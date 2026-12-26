import RadioScene from "@/components/sparetime/radio/RadioScene";
import { playRadio, pauseRadio, selectStation, useRadio } from "@/lib/playback";
import { DIAL_GAP, findStation, stationIndex } from "@/lib/radio-stations";

/** Something shared from Sparetime, ready to use. For now that is a radio station. */
export default function ShareCard({ share }) {
  const radio = useRadio();
  const station = share.kind === "radio" ? findStation(share.id) : null;
  if (!station) return <p className="text-sm text-[var(--st-ink-soft)]">Something was shared here that this version of Sparetime doesn’t have.</p>;
  const on = radio.playing && radio.stationId === station.id;
  const tune = () => {
    if (on) return pauseRadio();
    selectStation(station.id);
    playRadio();
  };
  return (
    <div className="max-w-[22rem] space-y-3 rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] p-3">
      <RadioScene station={station} playing={on} position={stationIndex(station.id) * DIAL_GAP} between={false} moment={on ? radio.moment : null} />
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{station.name}</p>
          <p className="text-sm leading-snug text-[var(--st-ink-soft)]">Radio. {station.about}</p>
        </div>
        <button type="button" aria-label={on ? `Stop ${station.name}` : `Tune in to ${station.name}`} onClick={tune} className="st-hand st-button shrink-0">{on ? "Stop" : "Tune in"}</button>
      </div>
    </div>
  );
}
