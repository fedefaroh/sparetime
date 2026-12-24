import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { toggleRadio, useRadio } from "@/lib/playback";

/** Desktop control for Radio. Hidden until Radio has been used this session. */
export default function RadioDock() {
  const radio = useRadio();
  const { isInstalled } = useInstalledPrograms();
  if (!radio.used || !isInstalled("radio")) return null;

  const state = radio.error
    ? "could not load"
    : radio.notice
      ? "press Play"
      : radio.interrupted
        ? "paused for a clip"
        : radio.playing
          ? "playing"
          : "paused";

  return (
    <div className="flex min-w-0 items-center gap-2 text-xs">
      <span className="min-w-0 truncate" aria-live="polite">
        <span className="sr-only">Radio: </span>
        {radio.track.title}
        <span className="text-[var(--st-ink-soft)]"> · {state}</span>
      </span>
      <button
        type="button"
        onClick={toggleRadio}
        aria-label={`${radio.playing ? "Pause" : "Play"} radio, ${radio.track.title}`}
        className="st-hand st-button st-button-chrome min-h-[1.75rem] shrink-0 border-[var(--st-line)] text-[13px]"
      >
        {radio.playing ? "Pause" : "Play"}
      </button>
    </div>
  );
}