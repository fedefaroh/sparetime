import { findAppStoreProgram } from "@/lib/app-catalog";
import { isProgramListed } from "@/lib/availability";

/** One or two other apps that suit this one, each with its cover and the reason. Choosing one opens its page. */
export default function StoreGoesWith({ program, onShow }) {
  const others = Object.entries(program.goesWith)
    .filter(([id]) => isProgramListed(id))
    .map(([id, reason]) => ({ ...findAppStoreProgram(id), reason }));
  if (!others.length) return null;
  return (
    <section aria-labelledby="store-app-with" className="space-y-3">
      <h4 id="store-app-with" className="font-display text-[1.375rem] leading-tight">Goes well with</h4>
      <ul className="-mx-2">
        {others.map(({ id, name, cover, reason }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onShow(id)}
              className="st-hand flex min-h-[var(--st-touch)] w-full items-center gap-3 rounded-[var(--st-radius)] p-2 text-left hover:bg-[var(--st-hover)] active:bg-[var(--st-pressed)]"
            >
              <img src={cover} alt="" width={96} height={72} draggable={false} className="block h-[4.5rem] w-24 shrink-0 rounded-[var(--st-radius)] border border-[var(--st-line)]" />
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold leading-tight">{name}</span>
                <span className="mt-0.5 block text-sm text-[var(--st-ink-soft)]">{reason}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
