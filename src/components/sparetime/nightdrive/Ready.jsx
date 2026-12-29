import { useEffect, useRef } from "react";
import Picture from "@/components/sparetime/nightdrive/Picture";
import Spread, { Turned } from "@/components/sparetime/nightdrive/Spread";

/**
 * Getting ready to drive, whichever way: a picture of what you'll get, a sheet saying what tonight is, and Drive.
 * `cells` are the lines on the sheet, [id, label, what it's set to, a little more]. Pressing one turns the sheet to its
 * choices, which are `children`; `open` is the one it's turned to, or null. The picture never gives up any room.
 * `picture` is what Picture takes, and `last` goes after the lines.
 */
export default function Ready({ title, picture, cells, open, onOpen, last = null, news = null, blocked = false, onBack, onDrive, children }) {
  const rootRef = useRef(null);
  const sheetRef = useRef(null);
  const driveRef = useRef(null);
  const before = useRef(undefined);
  // Drive is all there is to press; back from making something, you're where you went from. After that the focus goes
  // over with the sheet, and back to the line it came from.
  useEffect(() => {
    const was = before.current;
    before.current = open;
    if (was === open) return;
    if (sheetRef.current) sheetRef.current.scrollTop = 0;
    const target = open ? sheetRef.current?.querySelector(".st-night-turned") : was ? sheetRef.current?.querySelector(`#night-cell-${was}`) : driveRef.current;
    target?.focus({ preventScroll: true });
  }, [open]);
  // Escape turns the sheet back first. After that it closes the window, as it does everywhere.
  const onKeyDown = (event) => {
    if (event.key !== "Escape" || !open || event.defaultPrevented) return;
    event.preventDefault();
    onOpen(null);
  };
  return (
    <Spread
      label={title}
      rootRef={rootRef}
      sheetRef={sheetRef}
      onKeyDown={onKeyDown}
      view={<Picture {...picture} className="st-night-view" />}
      foot={(
        <>
          <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
          <button ref={driveRef} type="button" disabled={blocked} onKeyDown={(event) => event.repeat && event.preventDefault()} onClick={onDrive} className="st-hand st-button st-button-primary st-night-go">Drive</button>
        </>
      )}
    >
      {news}
      {open ? (
        <>
          <Turned onClick={() => onOpen(null)}>Tonight</Turned>
          <h2 className="font-display text-[1.375rem] leading-tight">{cells.find(([id]) => id === open)[1]}</h2>
          <div className="mt-3 space-y-3.5">{children}</div>
        </>
      ) : (
        <>
          <h2 className="font-display text-[1.375rem] leading-tight">Tonight</h2>
          <ul className="st-night-plan">
            {cells.map(([id, label, now, more]) => (
              <li key={id}>
                <button type="button" id={`night-cell-${id}`} onClick={() => onOpen(id)} className="st-hand">
                  <span>{label}</span><b>{now}</b>{more ? <i>{more}</i> : null}
                </button>
              </li>
            ))}
          </ul>
          {last}
        </>
      )}
    </Spread>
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
