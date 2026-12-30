/** Watches something, or stops. The eye is open while it's on the watch list. */
export default function Eye({ name, on, onWatch }) {
  return (
    <button type="button" aria-pressed={on} aria-label={`Watch ${name}`} title={on ? "Take it off the watch list" : "Put it on the watch list"} onClick={onWatch} className="st-hand st-quote-eye">
      <svg viewBox="0 0 13 9" width="26" height="18" aria-hidden="true" shapeRendering="crispEdges"><path fill="currentColor" fillRule="evenodd" d={on ? "M4 0h5v1h2v1h1v1h1v3h-1v1h-1v1H9v1H4V8H2V7H1V6H0V3h1V2h1V1h2zM5 2v1H4v3h1v1h3V6h1V3H8V2zM6 4h1v1H6z" : "M4 2h5v1H4zM2 3h2v1H2zM9 3h2v1H9zM1 4h1v1H1zM11 4h1v1h-1zM2 5h2v1H2zM9 5h2v1H9zM4 6h5v1H4z"} /></svg>
    </button>
  );
}
