import { useCallback, useLayoutEffect, useRef } from "react";
import { Boards, Shelf, Turned } from "@/components/sparetime/nightdrive/Boards";
import Picture from "@/components/sparetime/nightdrive/Picture";
import Room from "@/components/sparetime/room/Room";
import { RoomScale } from "@/components/sparetime/room/RoomScale";
import { planReady } from "@/lib/night-drive-room";
import { createSill } from "@/lib/night-drive-sill";

/** It goes to a room of its own. */
const Onward = () => <svg className="st-night-onward" viewBox="0 0 7 9" aria-hidden="true" shapeRendering="crispEdges"><path fill="currentColor" d="M0 0h2v2H0zM2 2h2v1H2zM4 3h2v3H4zM2 6h2v1H2zM0 7h2v2H0z" /></svg>;

/** Everything in the room. The focus starts on Drive, or on the way back in a drawer it opened with, and never gets lost when the drawer changes. */
function Sill({ id, plan, place, picture, cells, extra, goes, open, onOpen, last, news, blocked, onDrive, children }) {
  const rootRef = useRef(null);
  const boardsRef = useRef(null);
  const driveRef = useRef(null);
  const before = useRef(undefined);
  useLayoutEffect(() => {
    const was = before.current;
    before.current = open;
    if (was === open) return;
    boardsRef.current.scrollTop = 0;
    const list = boardsRef.current.querySelector('.st-night-jobs [aria-pressed="true"]');
    list?.scrollIntoView({ block: "nearest" });
    // What you pressed is still there if it's one of the things on the sill.
    if (was !== undefined && rootRef.current.contains(document.activeElement)) return;
    const target = was === undefined ? (open ? list ?? boardsRef.current.querySelector(".st-night-turned") : driveRef.current) : open ? boardsRef.current.querySelector(".st-night-turned") : rootRef.current.querySelector(`#night-cell-${was}`) ?? driveRef.current;
    target?.focus({ preventScroll: true });
  }, [open]);
  const names = [
    ...cells.map(([cell, label, now, , short, go]) => [cell, short ?? label, { "aria-label": `${label}. ${now}`, ...(go ? null : { "aria-expanded": open === cell, "aria-controls": "night-panel" }) }]),
    ...extra.map(({ id: cell, label }) => [cell, label]),
  ];
  const press = (cell) => {
    const away = extra.find((each) => each.id === cell)?.onClick ?? cells.find(([each]) => each === cell)?.[5];
    if (away) away();
    else onOpen(open === cell ? null : cell);
  };
  return (
    <div ref={rootRef} className="contents" data-night={id}>
      <div style={place(plan.view)}><Picture {...picture} className="st-night-view" /></div>
      <Shelf label="What tonight is" slots={plan.things} names={names} plan={plan} place={place} onPick={press} />
      <Boards ref={boardsRef} data-low={plan.pane.h < 200 || undefined} style={place(plan.pane)}>
        {news}
        {open ? (
          <div className="st-night-top">
            <Turned onClick={() => onOpen(null)}>Tonight</Turned>
            {goes ? <button type="button" onClick={goes.onClick} className="st-hand st-button">{goes.label}<Onward /></button> : null}
          </div>
        ) : (
          <>
            <h2>Tonight</h2>
            <ul className="st-night-lines">
              {cells.map(([cell, label, now, more, , go]) => (
                <li key={cell}>
                  <button type="button" id={`night-cell-${cell}`} onClick={() => press(cell)} className="st-hand"><span>{label}</span><b>{now}</b>{more ? <i>{more}</i> : null}{go ? <Onward /> : null}</button>
                </li>
              ))}
            </ul>
            {last}
          </>
        )}
        {open ? children : null}
      </Boards>
      <div style={place(plan.go)}>
        <button ref={driveRef} type="button" data-pad-start="" disabled={blocked} onKeyDown={(event) => event.repeat && event.preventDefault()} onClick={onDrive} className="st-hand st-button st-night-key st-night-go">Drive</button>
      </div>
    </div>
  );
}

/**
 * Getting ready to drive, whichever way: a window on tonight's road, the things on its sill that say what tonight is, one
 * open drawer, and Drive. `cells` are the things, [id, label, what it's set to, a little more, a shorter label for the
 * sill, and where it goes when it's a room of its own and not a drawer], `goes` is a room the open drawer leads to, { label, onClick }, and `extra` anything on the sill that goes somewhere else, { id, label, onClick }. The drawer says how it's all
 * set until one is pressed, and then it holds its choices, which are `children`; `open` is that one's id, or null.
 * `picture` is what Picture takes, `set` how the things look, and `last` goes after the lines. `stays` means the way back
 * leaves from here even with the drawer turned.
 */
export default function Ready({ id = "ready", title, says, picture, set, cells, extra = [], goes = null, open, stays = false, onOpen, last = null, news = null, blocked = false, onBack, onDrive, children }) {
  const { car, road, time, weather, traffic } = set;
  const things = [...cells, ...extra.map((each) => [each.id])].map(([cell]) => cell).join(" ");
  const planOf = useCallback((w, h) => planReady(w, h, id, things.split(" ")), [id, things]);
  const draw = useCallback((plan) => createSill(plan, { car, road, time, weather, traffic }), [car, road, time, weather, traffic]);
  return (
    <Room programId="night-drive" title="Night Drive" heading={title} goesTo="Night Drive" hour="lamp" planOf={planOf} draw={draw} says={says} onStep={() => open && !stays && (() => onOpen(null))} onClose={onBack}>
      {({ plan, place }) => (
        <RoomScale.Provider value={1}><Sill id={id} plan={plan} place={place} picture={picture} cells={cells} extra={extra} goes={goes} open={open} onOpen={onOpen} last={last} news={news} blocked={blocked} onDrive={onDrive}>{children}</Sill></RoomScale.Provider>
      )}
    </Room>
  );
}

/** A switch between two halves of what there is to choose from: [[id, name]]. */
export const Halves = ({ halves, value, onChange }) => (
  <div role="group" aria-label="Which to show" className="st-night-switch flex">
    {halves.map(([id, name]) => <button key={id} type="button" style={{ "--span": 12 / halves.length }} aria-pressed={value === id} onClick={() => onChange(id)} className={`st-hand st-button ${value === id ? "st-on" : ""}`}>{name}</button>)}
  </div>
);

/** The line along the top of a tray: a switch between two halves when there are two, what's chosen in words, and what else can be done. */
export function TrayTop({ halves = null, value, onChange, says, children }) {
  return (
    <div className="st-night-about flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
      {halves ? <Halves halves={halves} value={value} onChange={onChange} /> : null}
      <p aria-live="polite" className="st-night-says min-w-0 flex-1 text-[15px]">{says}</p>
      {children}
    </div>
  );
}
