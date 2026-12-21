import ProgramWindow from "@/components/sparetime/ProgramWindow";
import TrackList from "@/components/sparetime/radio/TrackList";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { toggleRadio, useRadio } from "@/lib/playback";

/**
 * Radio: three fixed selections on the site's one audio element. Closing the
 * window leaves the music playing; the desktop control takes over.
 */
export default function RadioProgram() {
  const closeProgram = useCloseProgram();
  const radio = useRadio();

  const status = radio.loading
    ? "Loading..."
    : radio.playing
      ? "Playing"
      : radio.interrupted
        ? "Paused while a clip plays"
        : radio.used
          ? "Paused"
          : "Ready";

  return (
    <ProgramWindow title="Radio" onClose={closeProgram}>
      <div className="mx-auto grid w-full max-w-[40rem] gap-4 window-wide:grid-cols-2 window-wide:items-start">
        <section aria-label="Now playing" className="space-y-3 border border-[var(--st-ink)] p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
            {radio.used ? "Selected" : "Ready to play"}
          </p>
          <h3 className="font-display text-[1.25rem] leading-tight">{radio.track.title}</h3>
          <p role="status" className="text-sm text-[var(--st-ink-soft)]">
            {status}
          </p>
          <button
            type="button"
            onClick={toggleRadio}
            className="st-hand inline-flex min-h-[3rem] w-full items-center justify-center border border-[var(--st-ink)] bg-[var(--st-ink)] px-4 text-sm text-[var(--st-surface)] active:translate-y-px"
          >
            {radio.playing ? "Pause" : "Play"}
          </button>
          {radio.error ? (
            <p role="alert" className="text-sm">
              {radio.error} Choose another track.
            </p>
          ) : null}
          {radio.notice ? (
            <p role="status" className="text-sm">
              {radio.notice}
            </p>
          ) : null}
        </section>
        <TrackList currentId={radio.trackId} />
      </div>
    </ProgramWindow>
  );
}