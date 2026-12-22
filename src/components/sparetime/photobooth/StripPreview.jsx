import { SHOTS } from "@/lib/capture-sequence";

/**
 * The four strip positions: empty before the sequence, filled one by one as
 * each valid exposure is taken. A column beside the viewfinder on wide
 * screens, a row beneath it on narrow ones. Interface only.
 */
export default function StripPreview({ thumbs, slot, column, current = 0 }) {
  return (
    <ol
      aria-label="Strip preview"
      className={`flex shrink-0 gap-1.5 rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-1.5 ${column ? "flex-col" : "flex-row"}`}
    >
      {Array.from({ length: SHOTS }, (_, i) => (
        <li
          key={i}
          aria-label={`Shot ${i + 1}: ${thumbs[i] ? "taken" : "waiting"}`}
          style={{ width: slot.width, height: slot.height }}
          className={`relative flex items-center justify-center overflow-hidden border border-[var(--st-border-strong)] ${
            current === i + 1 && !thumbs[i] ? "border-dashed bg-[var(--st-hover)]" : "bg-[var(--st-paper)]"
          }`}
        >
          {thumbs[i] ? (
            <img src={thumbs[i]} alt="" className="h-full w-full [image-rendering:pixelated]" />
          ) : (
            <span aria-hidden="true" className="text-xs font-semibold text-[var(--st-ink-faint)]">
              {i + 1}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}