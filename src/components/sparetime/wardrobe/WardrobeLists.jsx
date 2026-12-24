import Swatch from "@/components/sparetime/wardrobe/Swatch";
import { TYPES } from "@/lib/wardrobe-store";

const ROW = "st-hand flex min-h-[var(--st-touch)] w-full items-center gap-3 border-b border-[var(--st-line)] px-1 py-2 text-left hover:bg-[var(--st-hover)]";

/** Every piece of clothing, grouped by type. Choosing one opens it for editing. */
export function ClothesList({ items, onEdit }) {
  if (!items.length) return <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing here yet. Add a few things you wear often to start.</p>;
  return TYPES.map((type) => {
    const group = items.filter((item) => item.type === type.id);
    return group.length ? (
      <section key={type.id} aria-label={type.name}>
        <h3 className="st-title mb-1">{type.name}</h3>
        <ul>
          {group.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onEdit(item)} className={ROW}>
                <Swatch color={item.color} />
                <span className="min-w-0 flex-1 break-words text-[15px]">{item.name}</span>
                <span className="text-sm text-[var(--st-ink-soft)]">{item.color}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    ) : null;
  });
}

/** Every saved outfit with the clothes in it. Choosing one opens it for editing. */
export function OutfitList({ outfits, items, onEdit }) {
  if (!items.length) return <p className="text-[15px] text-[var(--st-ink-soft)]">Add some clothes first, then put them together here.</p>;
  if (!outfits.length) return <p className="text-[15px] text-[var(--st-ink-soft)]">No outfits yet. Choose New outfit to put one together.</p>;
  return (
    <ul>
      {outfits.map((outfit) => {
        const pieces = TYPES.flatMap((type) => items.filter((item) => item.type === type.id && outfit.items.includes(item.id)));
        return (
          <li key={outfit.id}>
            <button type="button" onClick={() => onEdit(outfit)} className={ROW}>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-[15px] font-semibold">{outfit.name}</span>
                <span className="block break-words text-sm text-[var(--st-ink-soft)]">{pieces.length ? pieces.map(({ name }) => name).join(", ") : "Nothing in this outfit now"}</span>
              </span>
              <span className="flex max-w-[40%] flex-wrap justify-end gap-1">{pieces.map((item) => <Swatch key={item.id} color={item.color} />)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
