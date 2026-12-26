import { ErrorComponent, Link, rootRouteId, useMatch, useRouter } from "@tanstack/react-router";
import { ProgramFetchError } from "@/lib/lazy-program";
import SystemSurface from "@/components/sparetime/SystemSurface";

export function DefaultCatchBoundary({ error }) {
  const router = useRouter();
  const missing = error instanceof ProgramFetchError; // some browsers remember a failed file until the page is loaded again
  const isRoot = useMatch({ strict: false, select: (state) => state.id === rootRouteId });

  return (
    <SystemSurface>
      <h1 className="st-title text-2xl">Something went wrong</h1>
      <div className="mt-3 overflow-auto text-[15px]">
        {missing ? <p>{error.message}</p> : <ErrorComponent error={error} />}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="st-hand st-button" onClick={() => (missing ? window.location.reload() : router.invalidate())}>
          Try again
        </button>
        {isRoot ? (
          <Link to="/" className="st-hand st-button st-button-primary">
            Home
          </Link>
        ) : (
          <Link to="/" className="st-hand st-button st-button-primary" onClick={(e) => { e.preventDefault(); window.history.back(); }}>
            Go back
          </Link>
        )}
      </div>
    </SystemSurface>
  );
}