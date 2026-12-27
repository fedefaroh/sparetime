import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { toggleRadio, useRadio } from "@/lib/playback";

/** Radio's control while another program is open. At home it's the radio on the sill. Hidden until Radio has been used this session. */
export default function RadioDock() {
  const radio = useRadio();
  const { isInstalled } = useInstalledPrograms();
  if (!radio.used || !isInstalled("radio")) return null;

  const state = radio.error
    ? "can’t play"
    : radio.notice
      ? "press Play"
      : radio.interrupted
        ? "paused for now"
        : radio.playing
          ? "playing"
          : "paused";

  return (
    <div className="st-radio-dock">
      <button
        type="button"
        onClick={toggleRadio}
        aria-label={`${radio.playing ? "Pause" : "Play"} radio, ${radio.station.name}`}
        className="st-hand st-radio-dock-key"
      >
        {radio.playing ? "Pause" : "Play"}
      </button>
      <span className="min-w-0 truncate" aria-live="polite">
        <span className="sr-only">Radio: </span>
        {radio.station.name}
        <span className={radio.playing || state === "paused" ? "sr-only" : "text-[var(--st-ink-soft)]"}>, {state}</span>
      </span>
    </div>
  );
}