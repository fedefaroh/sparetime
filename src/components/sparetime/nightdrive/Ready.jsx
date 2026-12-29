import { useEffect, useRef } from "react";
import Picture from "@/components/sparetime/nightdrive/Picture";

/**
 * Getting ready to drive, whichever way: a picture of what you'll get, what there is to choose under it, and Drive.
 * `cells` are [id, label, what it's set to]. Pressing one opens its tray, which is `children`; `open` is the one that's
 * open, or null, and only one ever is. `picture` is what Picture takes, and `right` sits across from Back.
 */
export default function Ready({ title, picture, cells, open, onOpen, right = null, news = null, blocked = false, onBack, onDrive, children }) {
  const rootRef = useRef(null);
  const driveRef = useRef(null);
  const cell = (id) => rootRef.current?.querySelector(`#night-cell-${id}`);
  // Drive is all there is to press; back from making something, you're where you went from.
  const first = useRef(open);
  useEffect(() => {
    const id = first.current;
    (id ? rootRef.current?.querySelector(`#night-cell-${id}`) : driveRef.current)?.focus({ preventScroll: true });
  }, []);
  // Escape puts the tray away first. After that it closes the window, as it does everywhere.
  const onKeyDown = (event) => {
    if (event.key !== "Escape" || !open || event.defaultPrevented) return;
    event.preventDefault();
    cell(open)?.focus({ preventScroll: true });
    onOpen(null);
  };
  return (
    <section ref={rootRef} aria-label={title} onKeyDown={onKeyDown} className="st-night-ready mx-auto w-full max-w-[68rem]">
      <div className="st-night-ready-in">
        <div className="st-night-ready-top">
          <button type="button" onClick={onBack} className="st-hand st-button justify-self-start">Back</button>
          <h2 className="min-w-0 text-center text-[15px] font-semibold">{title}</h2>
          <div className="flex min-w-0 items-center justify-end gap-2.5">{right}</div>
        </div>
        <div className="st-night-ready-intro">
          <p className="st-night-kicker">NIGHT DRIVE / {title.toUpperCase()}</p>
          <p>{title === "Just Drive" ? "Choose the shape of the night, then set off when it feels right." : "A small delivery route before morning. Take the road as it comes."}</p>
        </div>
        <Picture {...picture} className="st-night-ready-picture" />
        <div className="st-night-cells">
          {cells.map(([id, label, now]) => (
            <button key={id} type="button" id={`night-cell-${id}`} aria-expanded={open === id} aria-controls={open === id ? "night-tray" : undefined} onClick={() => onOpen(open === id ? null : id)} className={`st-hand min-h-[3.5rem] min-w-0 rounded-[var(--st-radius)] border px-3.5 py-1.5 text-left ${open === id ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}>
              <span className="block text-sm font-normal text-[var(--st-ink-soft)]">{label}</span>
              <span className="block truncate text-base font-semibold">{now}</span>
            </button>
          ))}
          <button ref={driveRef} type="button" disabled={blocked} onKeyDown={(event) => event.repeat && event.preventDefault()} onClick={onDrive} className="st-hand st-button st-button-primary st-night-go text-[17px]">Drive</button>
        </div>
        {news}
        {open ? <div id="night-tray" role="region" aria-labelledby={`night-cell-${open}`} className="space-y-3 border-t border-[var(--st-line)] pt-3.5">{children}</div> : null}
      </div>
    </section>
  );
}

/** The line along the top of a tray: a switch between two halves when there are two, what's chosen in words, and what else can be done. */
export function TrayTop({ halves = null, value, onChange, says, children }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
      {halves ? (
        <div role="group" aria-label="Which to show" className="st-night-switch flex">
          {halves.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`st-hand st-button ${value === id ? "st-on" : ""}`}>{name}</button>)}
        </div>
      ) : null}
      <p aria-live="polite" className="st-night-says min-w-0 flex-1 text-[15px]">{says}</p>
      {children}
    </div>
  );
}
