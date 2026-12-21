import { useEffect } from "react";
import { Play } from "lucide-react";
import { VIDEO_CLIPS } from "@/lib/video-clips";

export default function ClipShelf({ onSelect, focusId }) {
  useEffect(() => {
    if (focusId) document.getElementById(`clip-${focusId}`)?.focus({ preventScroll: true });
  }, [focusId]);

  return (
    <div className="mx-auto w-full max-w-[40rem] space-y-3">
      <h3 className="font-display text-[14px]">Recordings</h3>
      <ul className="grid grid-cols-2 gap-3 window-mid:grid-cols-3">
        {VIDEO_CLIPS.map((clip) => (
          <li key={clip.id}>
            <button
              id={`clip-${clip.id}`}
              type="button"
              onClick={() => onSelect(clip.id)}
              className="st-hand block w-full border border-[var(--st-ink)] bg-[var(--st-surface)] text-left hover:bg-[var(--st-paper-deep)] active:translate-y-px"
            >
              <span className="st-stipple flex aspect-video items-center justify-center border-b border-[var(--st-ink)]">
                <Play aria-hidden="true" className="h-6 w-6" strokeWidth={1.5} />
              </span>
              <span className="block px-2 py-2">
                <span className="block text-sm leading-tight">{clip.title}</span>
                <span className="block text-[11px] text-[var(--st-ink-soft)]">
                  {clip.duration}
                  {clip.status === "test" ? " · Test clip" : ""}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}