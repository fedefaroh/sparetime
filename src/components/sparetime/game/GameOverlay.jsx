import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";

/**
 * The shared panel over a game: paused, or the result. Render it beside the
 * playfield, never inside it. The first action is the main one and takes focus.
 */
export default function GameOverlay({ title, actions, children }) {
  const { mainRef, keyProps } = useFreshKeys(title);

  return (
    <div
      role="alertdialog"
      aria-label={title}
      {...keyProps}
      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-[color-mix(in_srgb,var(--st-surface)_90%,transparent)] p-4 text-center"
    >
      <p className="font-display text-[1.5rem] leading-tight">{title}</p>
      {children}
      <div className="flex flex-wrap justify-center gap-2">
        {actions.map(({ label, onClick }, index) => (
          <button key={label} ref={index === 0 ? mainRef : undefined} type="button" onClick={onClick} className={`st-hand st-button ${index === 0 ? "st-button-primary" : ""}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
