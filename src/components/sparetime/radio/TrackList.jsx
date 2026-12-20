import { RADIO_TRACKS } from "@/lib/radio-tracks";
import { selectTrack } from "@/lib/playback";

export default function TrackList({ currentId }) {
  return (
    <ul aria-label="Tracks" className="space-y-2">
      {RADIO_TRACKS.map((track) => {
        const current = track.id === currentId;
        return (
          <li key={track.id}>
            <button
              type="button"
              aria-pressed={current}
              onClick={() => selectTrack(track.id)}
              className={`st-hand flex min-h-[2.75rem] w-full flex-col items-start border border-[var(--st-ink)] px-3 py-2 text-left active:translate-y-px ${
                current
                  ? "bg-[var(--st-ink)] text-[var(--st-surface)]"
                  : "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]"
              }`}
            >
              <span className="text-sm">{track.title}</span>
              <span className="text-[11px] opacity-80">
                {track.mood} {track.duration}
                {track.status === "test" ? " · Test track" : ""}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}