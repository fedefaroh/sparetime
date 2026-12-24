import { useEffect, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { ItemForm, OutfitForm } from "@/components/sparetime/wardrobe/WardrobeForm";
import { ClothesList, OutfitList } from "@/components/sparetime/wardrobe/WardrobeLists";
import WardrobeProblem from "@/components/sparetime/wardrobe/WardrobeProblem";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { deleteItem, deleteOutfit, loadWardrobe, saveItem, saveOutfit, useWardrobe } from "@/lib/wardrobe-store";

const VIEWS = [{ id: "clothes", name: "Clothes" }, { id: "outfits", name: "Outfits" }];

/** Wardrobe: the clothes a person owns, and outfits made from them. Kept on this device. */
export default function WardrobeProgram() {
  const { phase, items, outfits, raw } = useWardrobe();
  const closeProgram = useCloseProgram();
  const [view, setView] = useState("clothes");
  const [editing, setEditing] = useState(null); // { entry } while a form is open; entry is null for a new one

  useEffect(() => {
    loadWardrobe();
  }, []);

  // The form closes only when the change was saved.
  const closing = (action) => (value) => {
    const saved = action(value);
    if (saved) setEditing(null);
    return saved;
  };
  const cancel = () => setEditing(null);
  const entry = editing?.entry ?? null;
  const clothes = view === "clothes";

  let body;
  if (phase === "idle") body = <p className="text-sm text-[var(--st-ink-soft)]">Opening your wardrobe…</p>;
  else if (phase !== "ready") body = <WardrobeProblem raw={raw} />;
  else if (editing && clothes) {
    body = (
      <ItemForm
        item={entry}
        usedIn={outfits.filter((outfit) => outfit.items.includes(entry?.id)).length}
        onSave={closing(saveItem)}
        onCancel={cancel}
        onDelete={() => closing(deleteItem)(entry.id)}
      />
    );
  } else if (editing) {
    body = <OutfitForm outfit={entry} items={items} onSave={closing(saveOutfit)} onCancel={cancel} onDelete={() => closing(deleteOutfit)(entry.id)} />;
  } else {
    const edit = (next) => setEditing({ entry: next });
    body = (
      <div className="mx-auto max-w-[40rem] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Show" className="flex gap-2">
            {VIEWS.map(({ id, name }) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={`st-hand st-button ${view === id ? "st-on" : ""}`}>{name}</button>
            ))}
          </div>
          <button type="button" disabled={!clothes && !items.length} onClick={() => edit(null)} className="st-hand st-button st-button-primary">{clothes ? "Add clothing" : "New outfit"}</button>
        </div>
        {clothes ? <ClothesList items={items} onEdit={edit} /> : <OutfitList outfits={outfits} items={items} onEdit={edit} />}
      </div>
    );
  }

  return <ProgramWindow title="Wardrobe" onClose={closeProgram}>{body}</ProgramWindow>;
}
