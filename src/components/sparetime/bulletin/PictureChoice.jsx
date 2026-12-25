import Picture from "@/components/sparetime/bulletin/Picture";
import { PICTURES } from "@/lib/bulletin-pictures";

/** Choosing one of the pictures. */
export default function PictureChoice({ chosen, onChoose }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[15px] font-semibold">Picture</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">
        {PICTURES.map(({ id, name }) => (
          <label key={id} title={name} className={`st-hand relative flex justify-center rounded-[var(--st-radius)] border p-1 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--st-ink)] ${chosen === id ? "border-[var(--st-ink)] bg-[var(--st-selected)]" : "border-transparent"}`}>
            <input type="radio" name="bulletin-picture" value={id} checked={chosen === id} onChange={() => onChoose(id)} className="sr-only" />
            <Picture id={id} size={48} />
            <span className="sr-only">{name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
