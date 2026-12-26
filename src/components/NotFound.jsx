import { Link } from "@tanstack/react-router";
import SystemSurface from "@/components/sparetime/SystemSurface";

export function NotFound({ children }) {
  return (
    <SystemSurface>
      <h1 className="st-title text-2xl">There’s nothing here</h1>
      <p className="mt-3 text-base text-[var(--st-ink-soft)]">{children ?? "This address doesn’t lead anywhere. It may have moved, or been typed a little wrong."}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="st-hand st-button" onClick={() => window.history.back()}>
          Go back
        </button>
        <Link to="/" className="st-hand st-button st-button-primary">
          Go to Sparetime
        </Link>
      </div>
    </SystemSurface>
  );
}