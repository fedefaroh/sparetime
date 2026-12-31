import { useCallback, useMemo } from "react";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { CHOICES, SHADED, drawChoice, drawPerson, isAnimal } from "@/lib/chat-person";
import { PLACES, createPlace } from "@/lib/chat-places";
import { KINDS } from "@/lib/chat-room";
import { MANNERS, MOST } from "@/lib/chat-saved";
import { openingLine } from "@/lib/chat-voice";

const FACES = { easy: { mouth: "smile", tilt: 0.6 }, dry: { mouth: "small", lift: 1, eyes: [0.7, 0] }, bright: { mouth: "grin", shut: "glad" }, quiet: { mouth: "small", shut: true } };
const WAYS = { easy: "Easygoing: “Pull up a chair.”", dry: "Dry: “Oh, it’s you. Good.”", bright: "Cheerful: “You’re here! How are you?”", quiet: "Quiet: “Sit as long as you like.”" };
const HINTS = { who: "Who’s across the table from you.", face: "A face to go with it.", glasses: "Nobody’s checking their eyesight.", place: "Where they’ll be when you look in." };

/** One thing they could be, drawn on them as they are now. */
function Choice({ box: { w, h }, scale, kind, id, person, part }) {
  const draw = useCallback((l) => {
    if (kind === "place") { const spot = createPlace(id, w, h, part); spot.back(l, { t: 4, still: true }); spot.front(l, {}); } else if (kind === "manner") drawPerson(l, w / 2, h + Math.min(h / 47, w / 46) * 55, Math.min(h / 47, w / 46), { ...person, hat: "none" }, { mug: false, ...FACES[id] });
    else drawChoice(l, kind, { ...person, ...(kind === "hair" || kind === "face" || kind === "glasses" ? { hat: "none" } : null), [kind]: id });
  }, [kind, id, person, part, w, h]);
  return <Drawn w={w} h={h} scale={scale} draw={draw} />;
}

/** Making them: what to change, and a tray of what there is. Pressing what's chosen again gives it another shade. */
export default function Make({ tray, plan, place, part, person, me, kind, onKind, onChange, onMe }) {
  const { kinds, words, rest, trays } = plan.make, cells = trays[tray]?.cells, animal = isAnimal(person), list = { ...CHOICES, place: PLACES, manner: MANNERS }[kind] ?? [], fur = animal && kind === "hair";
  const things = useMemo(() => (fur ? list.slice(0, 5).map((_, i) => [i, ["Black", "Dark", "Grey", "Pale", "White"][i]]) : list), [fur, list]);
  const press = (id) => {
    if (fur) return onChange({ hairShade: id });
    const shade = `${kind}Shade`;
    return onChange(person[kind] === id && SHADED[kind] && id !== "none" ? { [shade]: (person[shade] + 1) % SHADED[kind] } : { [kind]: id });
  };
  const hint = fur ? "What colour they are." : kind === "manner" ? WAYS[person.manner] : HINTS[kind] ?? (plan.shape !== "wide" ? "Press again for another shade." : "Press one to try it on. Press it again for another shade.");
  return (
    <>
      {plan.typing && kind === "names" ? null : kinds.map((row, r) => (
        <div key={r} className="st-bench-keys" data-fill data-kinds="" role="group" aria-label="What to change" style={place(row)}>
          {KINDS.slice(row.from, row.to).map(([id, name]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => onKind(id)} className="st-hand st-button">{id === "hair" && animal ? (person.who === "owl" ? "Feathers" : "Fur") : name}</button>)}
        </div>
      ))}
      {kind === "names" ? (
        <div className="st-chat-names" style={place(rest)}>
          <label>Their name<input key={person.name} defaultValue={person.name} maxLength={MOST.name} autoComplete="off" onBlur={(event) => onChange({ name: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} /></label>
          <label>What they call you<input key={me} defaultValue={me} maxLength={MOST.name} autoComplete="off" placeholder="Nothing yet" onBlur={(event) => onMe(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} /></label>
          <p>{openingLine({ person, me }, false)}<b>{person.name}</b></p>
        </div>
      ) : (
        <>
          <p className="st-chat-hint" role="status" style={place(words)}>{hint}</p>
          <div role="group" aria-label={KINDS.find(([id]) => id === kind)[1]}>
            {things.map(([id, name], i) => (
              <button key={id} type="button" aria-pressed={fur ? person.hairShade === id : person[kind] === id} onClick={() => press(id)} className="st-hand st-rolled st-chat-choice" style={place(cells[i])}>
                <Choice box={cells[i].art} scale={plan.scale} kind={fur ? "who" : kind} id={fur ? person.who : id} person={fur ? { ...person, hairShade: id } : person} part={part} />
                <b style={{ height: cells[i].tag.h * plan.scale }}><span>{name}</span></b>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
