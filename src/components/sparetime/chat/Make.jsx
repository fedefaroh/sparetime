import { useCallback, useMemo } from "react";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { CAST } from "@/lib/chat-cast";
import { CHOICES, SHADED, drawChoice, drawPerson, isAnimal } from "@/lib/chat-person";
import { PLACES, createPlace } from "@/lib/chat-places";
import { KINDS } from "@/lib/chat-room";
import { MANNERS, MOST } from "@/lib/chat-saved";
import { openingLine } from "@/lib/chat-voice";

const FACES = { easy: { mouth: "smile", tilt: 0.6 }, dry: { mouth: "small", lift: 1, eyes: [0.7, 0] }, bright: { mouth: "grin", shut: "glad" }, quiet: { mouth: "small", shut: true }, cheeky: { mouth: "smile", shut: "wink", tilt: 0.7 }, gentle: { mouth: "smile", blush: true }, curious: { mouth: "oh", lift: 1.4, eyes: [0.4, -0.5] }, teller: { mouth: "open", lift: 1 } };
const FURS = ["Black", "Dark", "Grey", "Pale", "White"].map((name, i) => [i, name]);
const cut = (list, many) => Array.from({ length: Math.ceil(list.length / many) }, (_, i) => list.slice(i * many, (i + 1) * many));
const { who, figure, mark, hair, face, eyes, wear, hat, glasses, neck, ears, hold, pet } = CHOICES, group = (name) => CAST.filter((one) => one.group === name).map(({ id, name: called }) => [id, called]);

/** The pages in the tray for one thing you can change: what each is called, which part of them it is, and what's on it. */
export function pagesOf(kind, animal, per) {
  const all = {
    cast: [["Women", "cast", group("women")], ["Men", "cast", group("men")], ["Animals", "cast", group("animals")]], body: animal ? [["Which animal", "who", who.slice(8)]] : [["Skin", "who", who.slice(0, 8)], ["Build", "figure", figure]],
    hair: animal ? [["Colour", "fur", FURS], ["Markings", "mark", mark]] : [["Short", "hair", hair.slice(0, 8)], ["Long", "hair", hair.slice(8, 16)], ["Up, or big", "hair", hair.slice(16)]], face: animal ? [["Eyes", "eyes", eyes], ["Details", "face", face.slice(0, 8)]] : [["Details", "face", face.slice(0, 8)], ["Beards and lines", "face", face.slice(8)], ["Eyes", "eyes", eyes]],
    wear: [["Knits and tops", "wear", wear.slice(0, 8)], ["Smart and summer", "wear", wear.slice(8, 16)], ["Coats and layers", "wear", wear.slice(16)]], hat: [["Everyday", "hat", hat.slice(0, 8)], ["Brims and jobs", "hat", hat.slice(8, 16)], ["Flowers and wraps", "hat", hat.slice(16, 24)], ["For fun", "hat", hat.slice(24)]],
    extras: [["Glasses", "glasses", glasses.slice(0, 8)], ["Fancy glasses", "glasses", glasses.slice(8)], ["At the neck", "neck", neck], ["Earrings", "ears", ears], ["In their hand", "hold", hold], ["Company", "pet", pet]], place: [["Where they sit", "place", PLACES]], manner: [["How they are", "manner", MANNERS]], names: [],
  }[kind];
  return all.flatMap(([name, part, list]) => cut(list, per).map((things) => ({ name, part, things })));
}

/** One thing they could be, drawn on them as they are now. */
function Choice({ box: { w, h }, scale, kind, id, person, part }) {
  const draw = useCallback((l) => {
    if (kind === "place") { const spot = createPlace(id, w, h, part); spot.back(l, { t: 4, still: true }); spot.front(l, {}); return; }
    if (kind === "manner") { const u = Math.min(h / 47, w / 46); drawPerson(l, w / 2, h + u * 55, u, { ...person, hat: "none" }, { holding: false, ...FACES[id] }); return; }
    if (kind === "cast") { drawChoice(l, "look", CAST.find((one) => one.id === id).look); return; }
    const bare = ["hair", "face", "eyes", "glasses", "ears"].includes(kind) ? { hat: "none", ...(kind === "eyes" || kind === "face" ? { glasses: "none" } : null) } : null;
    drawChoice(l, kind === "fur" || kind === "mark" ? "who" : kind, { ...person, ...bare, ...(kind === "fur" ? { hairShade: id } : { [kind]: id }) });
  }, [kind, id, person, part, w, h]);
  return <Drawn w={w} h={h} scale={scale} draw={draw} />;
}

/** Making them: what to change, a row to turn the pages of what there is, and the tray it's in. */
export default function Make({ plan, place, part, person, me, kind, page, pages, onKind, onPage, onChange, onMe }) {
  const { kinds, turn, rest, trays } = plan.make, animal = isAnimal(person), now = pages[page], cells = now ? (now.things.length <= 4 ? trays.four : trays.eight).cells : [];
  // They bring their own name, unless you've given one yourself.
  const lookOf = ({ name, look }) => (CAST.some((one) => one.name === person.name) ? { ...look, name } : look);
  const shaded = now && (now.part in SHADED ? now.part : null), can = shaded && person[shaded] !== "none" && !(animal && shaded === "hair");
  const chosen = useMemo(() => CAST.find(({ look }) => Object.entries(look).every(([key, value]) => person[key] === value))?.id, [person]);
  const is = (id) => (now.part === "cast" ? chosen === id : now.part === "fur" ? person.hairShade === id : person[now.part] === id), press = (id) => onChange(now.part === "cast" ? lookOf(CAST.find((one) => one.id === id)) : now.part === "fur" ? { hairShade: id } : { [now.part]: id }), step = (by) => onPage((page + by + pages.length) % pages.length);
  return (
    <>
      {plan.typing && kind === "names" ? null : kinds.map((row, r) => (
        <div key={r} className="st-bench-keys" data-fill data-kinds="" role="group" aria-label="What to change" style={place(row)}>
          {KINDS.slice(row.from, row.to).map(([id, name]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => onKind(id)} className="st-hand st-button">{id === "hair" && animal ? (["owl", "penguin", "duck"].includes(person.who) ? "Feathers" : person.who === "frog" ? "Colour" : "Fur") : name}</button>)}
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
          <div className="st-chat-turn" style={place(turn)}>
            {pages.length > 1 ? <button type="button" aria-label="The page before" onClick={() => step(-1)} className="st-hand">‹</button> : null}
            <p role="status" data-line={kind === "manner" ? "" : undefined}>{kind === "manner" ? `“${openingLine({ person, me: "" }, false, 0)}”` : now.name}{pages.length > 1 ? <span>{`${page + 1} of ${pages.length}`}</span> : null}</p>
            {pages.length > 1 ? <button type="button" aria-label="The next page" onClick={() => step(1)} className="st-hand">›</button> : null}
            {shaded ? <button type="button" aria-disabled={!can} onClick={() => { if (can) onChange({ [`${shaded}Shade`]: (person[`${shaded}Shade`] + 1) % SHADED[shaded] }); }} className="st-hand" data-shade="">Shade</button> : null}
          </div>
          <div role="group" aria-label={now.name}>
            {now.things.map(([id, name], i) => (
              <button key={`${now.part}-${id}`} type="button" aria-pressed={is(id)} onClick={() => press(id)} className="st-hand st-rolled st-chat-choice" style={place(cells[i])}>
                <Choice box={cells[i].art} scale={plan.scale} kind={now.part} id={id} person={person} part={part} />
                <b style={{ height: cells[i].tag.h * plan.scale }}><span>{name}</span></b>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
