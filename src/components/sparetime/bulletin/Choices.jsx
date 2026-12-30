import Piece from "@/components/sparetime/notes/Piece";

/** Things laid out to choose from. Each option has a `piece` to show, or `show`. With `many`, any number can be on; else one. */
export default function Choices({ label, note, name, options, chosen, many = false, wide, onChoose }) {
  return (
    <fieldset className="st-picks" style={wide ? { "--each": `calc(var(--u) * ${wide}px)` } : undefined}>
      <legend>{label}</legend>
      {note ? <p className="st-picks-note">{note}</p> : null}
      <div>
        {options.map((option) => {
          const on = many ? chosen.includes(option.id) : chosen === option.id;
          return (
            <label key={option.id} className="st-hand" data-on={on || undefined}>
              <input type={many ? "checkbox" : "radio"} name={name} value={option.id} checked={on} onChange={() => onChoose(option.id)} className="sr-only" />
              <span className="st-pick" style={option.piece ? { aspectRatio: `${option.piece.width} / ${option.piece.height}` } : undefined}>{option.piece ? <Piece piece={option.piece} /> : option.show}</span>
              <span>{option.name}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
