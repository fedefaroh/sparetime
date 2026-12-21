import PixelWindowMark from "@/components/sparetime/PixelWindowMark";

/**
 * The centered Sparetime system surface for account, access, not-found and
 * error pages: the casing behind, one framed surface up to 480px wide with a
 * Sparetime title bar. Scrolls with the page when its content is taller.
 */
export default function SystemSurface({ label = "Sparetime", children, below }) {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--st-casing)] px-3 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] text-[var(--st-ink)]">
      <div className="w-full max-w-[480px]">
        <div className="st-system-surface">
          <div className="st-program-titlebar" style={{ "--st-program-color": "var(--st-cat-system)" }}>
            <span className="flex min-w-0 items-center gap-2">
              <PixelWindowMark size={22} />
              <span className="st-title truncate text-[17px]">{label}</span>
            </span>
          </div>
          <div className="p-6 sm:p-8">{children}</div>
        </div>
        {below}
      </div>
    </div>
  );
}