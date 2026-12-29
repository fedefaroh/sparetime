/**
 * A picture that keeps still, with a sheet of paper beside it for everything there is to decide, or over its foot on a
 * phone. `view` is the picture, `foot` the buttons under the sheet, and only the sheet scrolls.
 */
export default function Spread({ label, rootRef, sheetRef, view, foot, onKeyDown, children }) {
  return (
    <section ref={rootRef} aria-label={label} onKeyDown={onKeyDown} className="st-night-ready mx-auto w-full max-w-[68rem]">
      <div className="st-night-spread">
        {view}
        <div className="st-night-side">
          <div ref={sheetRef} className="st-night-sheet">{children}</div>
          <div className="st-night-acts">{foot}</div>
        </div>
      </div>
    </section>
  );
}

/** At the top of a sheet that's been turned to: the way back to what was on it before. */
export function Turned({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="st-hand st-night-turned">
      <svg viewBox="0 0 7 9" aria-hidden="true" shapeRendering="crispEdges"><path fill="currentColor" d="M5 0h2v2H5zM3 2h2v1H3zM1 3h2v3H1zM3 6h2v1H3zM5 7h2v2H5z" /></svg>
      <span className="sr-only">Back to </span>{children}
    </button>
  );
}
