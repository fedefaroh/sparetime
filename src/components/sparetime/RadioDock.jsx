import { toggleRadio, useRadio } from "@/lib/playback";

/** Desktop control for Radio. Hidden until Radio has been used this session. */
export default function RadioDock() {
  const radio = useRadio();
  if (!radio.used) return null;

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
    <div className="flex min-w-0 items-center gap-2 text-[11px]">
      <span className="min-w-0 truncate" aria-live="polite">
        <span className="sr-only">Radio: </span>
        {radio.track.title}
        <span className="text-[var(--st-ink-soft)]"> · {state}</span>
      </span>
      <button
        type="button"
        onClick={toggleRadio}
        aria-label={`${radio.playing ? "Pause" : "Play"} radio, ${radio.track.title}`}
        className="st-hand inline-flex min-h-[2.75rem] shrink-0 items-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-3 hover:bg-[var(--st-paper-deep)] active:translate-y-px sm:min-h-[2.25rem]"
      >
        {radio.playing ? "Pause" : "Play"}
      </button>
    </div>
  );
}