import Picture from "@/components/sparetime/bulletin/Picture";
import { PICTURES, PICTURE_GROUPS } from "@/lib/bulletin-pictures";

const CELL = "st-hand relative block rounded-[var(--st-radius)] border p-1 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--st-ink)]";

/** Choosing a picture, group by group. */
export default function PictureChoice({ chosen, onChoose }) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-[15px] font-semibold">Picture</legend>
      <p aria-live="polite" className="text-sm text-[var(--st-ink-soft)]">{PICTURES.find(({ id }) => id === chosen)?.name}</p>
      {PICTURE_GROUPS.map(({ name, pictures }) => (
        <div key={name}>
          <p className="mb-1.5 text-sm text-[var(--st-ink-soft)]">{name}</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-1.5">
            {pictures.map((picture) => (
              <label key={picture.id} title={picture.name} className={`${CELL} ${chosen === picture.id ? "border-[var(--st-ink)] bg-[var(--st-selected)]" : "border-transparent hover:border-[var(--st-border-strong)]"}`}>
                <input type="radio" name="bulletin-picture" value={picture.id} checked={chosen === picture.id} onChange={() => onChoose(picture.id)} className="sr-only" />
                <Picture id={picture.id} size="100%" />
                <span className="sr-only">{picture.name}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
