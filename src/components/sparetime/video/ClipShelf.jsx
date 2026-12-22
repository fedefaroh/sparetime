import { useEffect } from "react";
import { Play } from "lucide-react";
import { VIDEO_CLIPS } from "@/lib/video-clips";

export default function ClipShelf({ onSelect, focusId }) {
  useEffect(() => {
    if (focusId) document.getElementById(`clip-${focusId}`)?.focus({ preventScroll: true });
  }, [focusId]);

  return (
    <div className="mx-auto w-full max-w-[70rem] space-y-3">
      <h3 className="text-[15px] font-semibold">Recordings</h3>
      <ul className="grid grid-cols-2 gap-3 window-mid:grid-cols-3">
        {VIDEO_CLIPS.map((clip) => (
          <li key={clip.id}>
            <button
              id={`clip-${clip.id}`}
              type="button"
              onClick={() => onSelect(clip.id)}
              className="st-hand block w-full border border-[var(--st-border-strong)] bg-[var(--st-surface)] text-left hover:bg-[var(--st-paper-deep)] active:opacity-75"
            >
              <span className="st-stipple flex aspect-video items-center justify-center border-b border-[var(--st-border-strong)]">
                <Play aria-hidden="true" className="h-6 w-6" strokeWidth={1.5} />
              </span>
              <span className="block px-2 py-2">
                <span className="block text-sm leading-tight">{clip.title}</span>
                <span className="block text-xs text-[var(--st-ink-soft)]">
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