import Sprig from "@/components/sparetime/windowsill/Sprig";
import { pagesOf, thanksFor } from "@/lib/windowsill";
import { plantOf } from "@/lib/windowsill-plants";
import { holeOf } from "@/lib/night-post-people";

const onDay = (at) => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

/** The book: a page for each plant, and who the ones given away went to. */
export default function PressedBook({ sill }) {
  const given = [...sill.given].reverse();
  return (
    <div className="space-y-7">
      <section aria-label="Pressed" className="space-y-3">
        <h3 className="font-display text-[1.25rem] leading-tight">Pressed</h3>
        <p className="text-[15px]">Pick from a full-grown plant and it goes in here.</p>
        <ul className="grid grid-cols-1 gap-3 window-wide:grid-cols-2">
          {pagesOf(sill).map(({ plant, first, times }) => (
            <li key={plant.id} className="st-page">
              <Sprig kind={plant.id} faint={!times} />
              <span className="min-w-0">
                <span className="block font-semibold">{times ? plant.page : plant.name}</span>
                <span className="block text-[15px] text-[var(--st-ink-soft)]">{times ? `First on ${onDay(first)}.${times > 1 ? ` ${times} so far.` : ""}` : "An empty page."}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Given away" className="space-y-3">
        <h3 className="font-display text-[1.25rem] leading-tight">Given away</h3>
        {given.length ? (
          <ul className="divide-y divide-[var(--st-line)]">
            {given.map((gift) => (
              <li key={`${gift.at}-${gift.kind}`} className="py-3">
                <p className="font-semibold">{`${plantOf(gift.kind).name}, to ${holeOf(gift.to).who}`}</p>
                <p className="text-[15px]">{thanksFor(gift)}</p>
                <p className="text-sm text-[var(--st-ink-soft)]">{onDay(gift.at)}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-[15px]">Nothing yet. There are people in the valley who’d like one.</p>}
      </section>
    </div>
  );
}
