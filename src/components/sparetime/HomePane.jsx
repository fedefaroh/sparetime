import { useId } from "react";

/** One pane of the home window: a 44px title with the title bar rain, and a body that scrolls inside itself. */
export default function HomePane({ title, className = "", bodyClassName = "", children }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={`flex min-h-0 min-w-0 flex-col bg-[var(--st-paper)] ${className}`}>
      <h2 id={titleId} className="flex h-11 shrink-0 items-center gap-3 border-b border-[var(--st-ink)] px-3 font-display text-base">
        <span className="shrink-0">{title}</span>
        <span aria-hidden="true" className="st-rain h-[6px] min-w-0 flex-1" />
      </h2>
      <div className={`relative min-h-0 flex-1 overflow-auto overscroll-contain ${bodyClassName}`}>{children}</div>
    </section>
  );
}