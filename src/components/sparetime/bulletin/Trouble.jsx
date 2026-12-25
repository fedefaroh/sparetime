/** Bulletin couldn't be reached, and a way to try again. */
export default function Trouble({ onRetry, busy = false }) {
  return (
    <div className="space-y-3">
      <p role="alert" className="text-[15px] leading-snug">Bulletin can’t be reached right now. The rest of Sparetime still works.</p>
      <button type="button" disabled={busy} onClick={onRetry} className="st-hand st-button">{busy ? "Trying…" : "Try again"}</button>
    </div>
  );
}
