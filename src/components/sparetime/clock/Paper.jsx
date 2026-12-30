import { useCallback, useContext, useEffect, useRef } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import { drawPage } from "@/lib/calendar-room";

/** A sheet of paper over the shelves, to write on. `onClose` puts it away; without one it stays. */
export default function Paper({ plan, place, title, back = "the shelves", onClose, children }) {
  const part = useContext(Hour);
  const draw = useCallback((w, h) => drawPage(w, h, part), [part]);
  // On a phone it lies over the plate too, so what's being written has room and its key is in sight.
  const { shelf, foot, plate } = plan, y = onClose && plan.shape === "narrow" ? plate.y : shelf.y - 2, titleRef = useRef(null), closes = Boolean(onClose);
  useEffect(() => { if (closes && !titleRef.current.closest("section").contains(document.activeElement)) titleRef.current.focus({ preventScroll: true }); }, [closes]);
  return (
    <section
      aria-labelledby="clock-paper"
      className="st-vera-paper"
      data-over={closes || undefined}
      style={place({ x: shelf.x - 2, y, w: shelf.w + 5, h: foot.y + foot.h + 2 - y })}
      onKeyDown={(event) => {
        if (!onClose || event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <Drawn draw={draw} />
      <header>
        <h2 ref={titleRef} id="clock-paper" tabIndex={-1}>{title}</h2>
        {onClose ? <button type="button" onClick={onClose} className="st-hand st-wall-word">Back<span className="sr-only"> to {back}</span></button> : null}
      </header>
      <div className="st-vera-writing">{children}</div>
    </section>
  );
}
