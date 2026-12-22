import PixelWindowMark from "@/components/sparetime/PixelWindowMark";
import Rain from "@/components/sparetime/Rain";

/**
 * The home display: dark charcoal, slow faint rain, the mark, the wordmark
 * and the tagline. A quiet line names the highlighted (or last) program;
 * activation stays in the Program Library and the line is information only.
 */
export default function HomeWorkspace({ program, rainFalling }) {
  return (
    <div className="st-display relative flex h-full min-h-0 flex-col overflow-hidden [container-type:inline-size]">
      <Rain falling={rainFalling} />
      <div className="relative flex items-start justify-between gap-4 p-5 sm:p-8">
        <PixelWindowMark size={40} className="h-8 w-8 shrink-0 text-[var(--st-display-text)] sm:h-10 sm:w-10" />
        {program ? (
          <p aria-hidden="true" className="hidden max-w-[30ch] text-right text-[13px] leading-snug text-[var(--st-display-soft)] sm:block">
            <span className="font-semibold text-[var(--st-display-text)]">{program.name}</span>
            {program.description ? <span className="block">{program.description}</span> : null}
          </p>
        ) : null}
      </div>
      <div className="relative mt-auto flex min-w-0 flex-col gap-2 p-5 sm:gap-3 sm:p-8">
        <h1 className="st-display-xl whitespace-nowrap text-[clamp(2.25rem,9cqi,6rem)]">Sparetime</h1>
        <p className="text-[15px] text-[var(--st-display-soft)] sm:text-base">A quiet little computer for spare moments.</p>
      </div>
    </div>
  );
}