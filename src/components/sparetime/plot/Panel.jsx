import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";

/** What there is to read and press while nobody's walking about: over the picture, or under it on a phone. */
export default function Panel({ title, actions, wide = false, front = false, children }) {
  const { mainRef, keyProps } = useFreshKeys(title);
  return (
    <div role="group" aria-label={title} {...keyProps} className={`st-plot-panel ${wide ? "st-plot-wide" : ""} ${front ? "st-plot-front" : ""}`}>
      <div>
        <h3 className="font-display text-[1.5rem] font-semibold leading-tight">{title}</h3>
        {children}
        <div className="mt-4 flex flex-wrap gap-2">
          {actions.map(({ label, onClick }, index) => (
            <button key={label} ref={index === 0 ? mainRef : undefined} type="button" onClick={onClick} className={`st-hand st-button ${index === 0 ? "st-button-primary" : ""}`}>{label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
