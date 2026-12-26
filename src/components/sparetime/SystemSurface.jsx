import PixelWindowMark from "@/components/sparetime/PixelWindowMark";

/**
 * The centered Sparetime system surface for account, access, not-found and
 * error pages: a neutral background, one surface up to 480px wide with a
 * Sparetime title bar. Scrolls with the page when its content is taller.
 */
export default function SystemSurface({ label = "Sparetime", children, below }) {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[var(--st-app)] px-3 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] text-[var(--st-ink)]">
      <div className="w-full max-w-[480px]">
        <div className="st-system-surface">
          <div className="st-program-titlebar">
            <span className="flex min-w-0 items-center gap-2 px-1">
              <PixelWindowMark size={20} />
              <span className="st-title truncate text-[16px]">{label}</span>
            </span>
          </div>
          <div className="p-6 sm:p-8">{children}</div>
        </div>
        {below}
      </div>
    </main>
  );
}