import { Link } from "@tanstack/react-router";
import SystemSurface from "@/components/sparetime/SystemSurface";

export function NotFound({ children }) {
  return (
    <SystemSurface>
      <p className="font-display text-5xl">404</p>
      <p className="mt-3 text-base text-[var(--st-ink-soft)]">{children ?? "The page you are looking for does not exist."}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="st-hand st-button" onClick={() => window.history.back()}>
          Go back
        </button>
        <Link to="/" className="st-hand st-button st-button-primary">
          Start over
        </Link>
      </div>
    </SystemSurface>
  );
}