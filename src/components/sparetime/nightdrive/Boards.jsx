import { useRef } from "react";
import { useOneWidth } from "@/hooks/useOneWidth";

/** The open drawer in one of Night Drive's rooms: everything there is to decide, written on its boards. Only this scrolls. */
export const Boards = ({ ref, style, children, ...rest }) => <div ref={ref} id="night-panel" className="st-night-boards" style={style} {...rest}>{children}</div>;

/** At the top of a drawer that's been turned to something: the way back to what was in it before. */
export function Turned({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="st-hand st-night-turned">
      <svg viewBox="0 0 7 9" aria-hidden="true" shapeRendering="crispEdges"><path fill="currentColor" d="M5 0h2v2H5zM3 2h2v1H3zM1 3h2v3H1zM3 6h2v1H3zM5 7h2v2H5z" /></svg>
      <span className="sr-only">Back to </span><span className="st-cut">{children}</span>
    </button>
  );
}

/**
 * The names cut in a shelf's edge, one under each thing standing on it, and each thing with its name is a button. `names` are
 * [id, what it's called, its attributes], in the same order as the plan's `slots`.
 */
export function Shelf({ label, role = "group", slots, names, plan, place, onPick }) {
  const ref = useRef(null);
  useOneWidth(ref, plan);
  return (
    <div ref={ref} role={role} aria-label={label} data-pad-shelf="">
      {names.map(([id, name, more], i) => (
        <button key={id} id={`night-${id}`} type="button" onClick={() => onPick(id)} className="st-hand st-setting" style={place(slots[i])} {...more}>
          <span><span className="st-cut">{name}</span></span>
        </button>
      ))}
    </div>
  );
}
