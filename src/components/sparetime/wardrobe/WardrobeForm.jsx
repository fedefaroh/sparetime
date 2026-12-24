import { useState } from "react";
import Swatch from "@/components/sparetime/wardrobe/Swatch";
import { COLORS, NAME_LIMIT, TYPES, cleanName } from "@/lib/wardrobe-store";

const FIELD = "mt-1 block min-h-[var(--st-touch)] w-full rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-base text-[var(--st-ink)]";
const NOT_SAVED = "That could not be saved on this device, so nothing was changed.";

/** The frame both forms share: a heading, a name, Save and Cancel, and Delete for something already saved. */
function EditForm({ heading, nameHint, name, onName, problem, onSave, onCancel, onDelete, deleteText, children }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const missing = cleanName(name) ? problem : "Give it a name first.";
    setError(missing || (onSave() ? "" : NOT_SAVED));
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-[34rem] space-y-5">
      <h3 className="font-display text-[1.4rem] leading-tight">{heading}</h3>
      <label className="block text-[15px]">
        Name
        <input type="text" value={name} autoFocus maxLength={NAME_LIMIT} autoComplete="off" placeholder={nameHint} onChange={(event) => onName(event.target.value)} className={FIELD} />
      </label>
      {children}
      {error ? <p role="alert" className="text-[15px]">{error}</p> : null}
      {confirming ? (
        <div role="alertdialog" aria-label="Confirm delete" className="space-y-3 border-t border-[var(--st-line)] pt-4">
          <p className="text-[15px]">{deleteText} This can&apos;t be undone.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setConfirming(false); if (!onDelete()) setError(NOT_SAVED); }} className="st-hand st-button">Delete</button>
            <button type="button" autoFocus onClick={() => setConfirming(false)} className="st-hand st-button">Keep it</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 border-t border-[var(--st-line)] pt-4">
          <button type="submit" className="st-hand st-button st-button-primary">Save</button>
          <button type="button" onClick={onCancel} className="st-hand st-button">Cancel</button>
          {onDelete ? <button type="button" onClick={() => { setError(""); setConfirming(true); }} className="st-hand st-button ml-auto">Delete</button> : null}
        </div>
      )}
    </form>
  );
}

export function ItemForm({ item, usedIn, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(item?.name ?? "");
  const [type, setType] = useState(item?.type ?? TYPES[0].id);
  const [color, setColor] = useState(item?.color ?? COLORS[0]);
  const outfits = usedIn ? ` It will also come out of ${usedIn} ${usedIn === 1 ? "outfit" : "outfits"}.` : "";
  return (
    <EditForm
      heading={item ? "Edit clothing" : "Add clothing"}
      nameHint="Blue linen shirt"
      name={name}
      onName={setName}
      onSave={() => onSave({ id: item?.id, name, type, color })}
      onCancel={onCancel}
      onDelete={item ? onDelete : null}
      deleteText={`Delete “${item?.name}”?${outfits}`}
    >
      <label className="block text-[15px]">
        Type
        <select value={type} onChange={(event) => setType(event.target.value)} className={FIELD}>
          {TYPES.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend className="text-[15px]">Color</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {COLORS.map((option) => (
            <button key={option} type="button" aria-pressed={option === color} onClick={() => setColor(option)} className={`st-hand st-button gap-2 px-3 ${option === color ? "st-on" : ""}`}>
              <Swatch color={option} />
              {option}
            </button>
          ))}
        </div>
      </fieldset>
    </EditForm>
  );
}

export function OutfitForm({ outfit, items, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(outfit?.name ?? "");
  const [chosen, setChosen] = useState(outfit?.items ?? []);
  const toggle = (id) => setChosen(chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id]);
  return (
    <EditForm
      heading={outfit ? "Edit outfit" : "New outfit"}
      nameHint="Sunday lunch"
      name={name}
      onName={setName}
      problem={items.some(({ id }) => chosen.includes(id)) ? "" : "Choose at least one piece of clothing."}
      onSave={() => onSave({ id: outfit?.id, name, items: chosen })}
      onCancel={onCancel}
      onDelete={outfit ? onDelete : null}
      deleteText={`Delete “${outfit?.name}”? The clothes in it stay in your wardrobe.`}
    >
      {TYPES.map((type) => {
        const group = items.filter((item) => item.type === type.id);
        return group.length ? (
          <fieldset key={type.id}>
            <legend className="text-sm text-[var(--st-ink-soft)]">{type.name}</legend>
            {group.map((item) => (
              <label key={item.id} className="st-hand flex min-h-[var(--st-touch)] items-center gap-3 border-b border-[var(--st-line)] py-2">
                <input type="checkbox" checked={chosen.includes(item.id)} onChange={() => toggle(item.id)} className="h-5 w-5 shrink-0 accent-[var(--st-ink)]" />
                <Swatch color={item.color} />
                <span className="min-w-0 break-words text-[15px]">{item.name} <span className="text-[var(--st-ink-soft)]">{item.color}</span></span>
              </label>
            ))}
          </fieldset>
        ) : null;
      })}
    </EditForm>
  );
}
