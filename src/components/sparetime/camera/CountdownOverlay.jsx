/**
 * A large count laid over the viewfinder. Interface only: it sits above the
 * canvas and is never drawn into a photo. Hidden from screen readers; the
 * program announces the timer once instead of every second.
 */
export default function CountdownOverlay({ count, caption }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-3">
      {caption ? (
        <span className="rounded-[6px] bg-[var(--st-display)] px-3 py-1 text-[13px] font-semibold text-[var(--st-display-text)]">
          {caption}
        </span>
      ) : (
        <span />
      )}
      {count ? (
        <span className="st-display-xl rounded-[var(--st-radius)] bg-[var(--st-display)] px-5 py-2 text-[3.5rem]">{count}</span>
      ) : null}
      <span />
    </div>
  );
}