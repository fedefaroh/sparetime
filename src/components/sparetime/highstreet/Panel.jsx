import { useEffect, useMemo, useRef } from "react";
import Dice from "@/components/sparetime/highstreet/Dice";
import { DayTable } from "@/components/sparetime/highstreet/Pages";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { face, wireless } from "@/lib/high-street-draw";
import { drawPlace, drawRoom } from "@/lib/high-street-rooms";
import { PLACES, dayOf } from "@/lib/high-street-rules";

const radio = wireless();
const faces = new Map();
const faceOf = (name) => {
  if (!faces.has(name)) faces.set(name, name === "Radio" ? radio : face(name));
  return faces.get(name);
};

/** Somebody's face, and what they say. */
function Says({ name, children }) {
  return (
    <div className="st-street-says">
      <Drawn picture={faceOf(name)} />
      <div>
        <b className="text-[15px] font-semibold">{name === "Radio" ? "Alder Street" : name}</b>
        <p>{children}</p>
      </div>
    </div>
  );
}

/** Inside wherever you've stopped, with whoever keeps it. */
function Room({ g, at, level }) {
  const place = PLACES[at];
  const day = dayOf(g);
  const owner = g.shops[place.id]?.owner ?? null;
  const picture = useMemo(() => (place.shop ? drawRoom(place.id, { owner, level }, day) : drawPlace(place.id, day)), [place, owner, level, day]);
  return <Drawn picture={picture} className="st-street-room-picture" />;
}

function Acts({ view, onPress, onPoint, children }) {
  const { acts = [], places } = view;
  if (!acts.length && !children) return null;
  return (
    <div className={places ? "st-street-ways" : `st-street-acts ${acts.length > 6 ? "st-street-many" : ""}`}>
      {acts.map(({ label, small, num, value, at }, i) => {
        const point = at === undefined ? {} : { onPointerEnter: () => onPoint(at), onFocus: () => onPoint(at), onPointerLeave: () => onPoint(null), onBlur: () => onPoint(null) };
        return (
          <button key={label} type="button" data-act onClick={() => onPress(value)} className={`st-hand st-button st-street-act ${i === 0 && !places ? "st-button-primary" : ""}`} {...point}>
            {num ? <em>{num}</em> : null}
            <span>{label}</span>
            {small ? <i>{small}</i> : null}
          </button>
        );
      })}
      {children}
    </div>
  );
}

/** Under the picture: whose turn it is, what's happening, and what there is to press. */
export default function Panel({ g, view, fast, onPress, onPoint, onHurry, onAgain, onSetup }) {
  const ref = useRef(null);
  const { keyProps } = useFreshKeys(view.id);
  // What there is to press takes the focus, unless somebody's in the middle of something else, like the Menu.
  useEffect(() => {
    const at = document.activeElement;
    const elsewhere = at?.matches("a, button, input, select, textarea") && !ref.current?.closest("[data-street]").contains(at);
    if (!view.acts?.length) return;
    const buttons = ref.current.querySelectorAll("[data-act]");
    if (!elsewhere) (buttons[view.back] ?? buttons[0])?.focus({ preventScroll: true });
    // From the top, as far down as shows every choice on a small screen, but for the bus, which has too many.
    // Only the program's own body moves: scrollIntoView would take the window's title bar with it.
    const body = ref.current.closest(".st-window-body");
    if (buttons.length > 4 || !body) return;
    const under = buttons[buttons.length - 1].getBoundingClientRect().bottom - body.getBoundingClientRect().bottom;
    body.scrollTop = Math.max(0, body.scrollTop + under + 12);
  }, [view.id, view.acts, view.back]);

  const { title, dice, tumble, inside, keeper, says, what, theirs } = view;
  const hurry = theirs ? <button type="button" aria-disabled={fast || undefined} onClick={onHurry} className="st-hand st-button">{fast ? "Hurrying along" : "Hurry along"}</button> : null;
  const day = view.day !== undefined ? <DayTable g={g} day={view.day} /> : null;
  const room = inside !== undefined && PLACES[inside].id !== "clock";
  return (
    <div ref={ref} className="st-street-now" {...keyProps}>
      {view.radio ? <Says name="Radio">{says}</Says> : null}
      {view.ended ? (
        <>
          <h3 className="font-display text-[1.25rem] leading-tight">{title}</h3>
          {view.said.map(([name, words]) => <Says key={words} name={name}>{words}</Says>)}
          {day}
          <div className="st-street-acts">
            <button type="button" onClick={onAgain} className="st-hand st-button st-button-primary">Open the street again</button>
            <button type="button" onClick={onSetup} className="st-hand st-button">Change who’s playing</button>
          </div>
        </>
      ) : null}
      {room ? (
        <div className="st-street-room">
          <Room g={g} at={inside} level={g.shops[PLACES[inside].id]?.level ?? 0} />
          <div className="st-street-beside">
            {view.owner ? (
              <Says name={keeper}>{says}</Says>
            ) : (
              <>
                {view.checking ? null : <p className="st-street-who"><b>{keeper}</b> at {PLACES[inside].name}</p>}
                <p className={`st-street-line ${view.checking ? "st-street-check" : ""}`}>{says}</p>
              </>
            )}
            {what ? <p className="st-street-what">{what}</p> : null}
            <Acts view={view} onPress={onPress} onPoint={onPoint}>{hurry}</Acts>
          </div>
        </div>
      ) : null}
      {!room && !view.radio && !view.ended ? (
        <>
          <div className="flex min-h-[2.875rem] flex-wrap items-center gap-3.5">
            <h3 className="font-display text-[1.1875rem] leading-tight">{title}</h3>
            {dice ? <Dice key={tumble ? "rolling" : "still"} dice={dice} tumble={tumble} /> : null}
            {hurry}
          </div>
          {says || what ? <p className="mt-1 max-w-[60ch]">{[what, says].filter(Boolean).join(" ")}</p> : null}
          {day}
          <Acts view={view} onPress={onPress} onPoint={onPoint} />
        </>
      ) : null}
    </div>
  );
}
