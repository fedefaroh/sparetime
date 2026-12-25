import { useState } from "react";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useLibraryPrograms } from "@/hooks/useLibraryPrograms";
import { defaultArrangement, moveItem, reconcileDraft } from "@/lib/program-order";

// After a move, keep focus on the moved program's button (or its other button at an end).
function focusMove(id, delta) {
  requestAnimationFrame(() => {
    const first = document.getElementById(`order-${id}-${delta < 0 ? "up" : "down"}`);
    const other = document.getElementById(`order-${id}-${delta < 0 ? "down" : "up"}`);
    (first && !first.disabled ? first : other)?.focus();
  });
}

/**
 * Editing the Program Library order: a draft while editing, Done saves it,
 * Cancel discards it, Restore Default Order clears the saved order. Only the
 * programs visible now can appear or move, and each stays inside its group.
 */
export function useOrderEditor() {
  const programs = useLibraryPrograms();
  const { saveProgramOrder, restoreProgramOrder } = usePreferences();
  const [draft, setDraft] = useState(null); // program ids while editing
  const [announcement, setAnnouncement] = useState("");
  const [dragId, setDragId] = useState(null);

  const byId = Object.fromEntries(programs.map((p) => [p.id, p]));
  const visibleIds = programs.map((p) => p.id);
  const editing = draft !== null;
  const ids = editing ? reconcileDraft(draft, visibleIds) : visibleIds;
  const list = ids.map((id) => byId[id]);
  const isDefault = ids.join() === defaultArrangement(ids).join();

  const canMove = (id, to) => byId[ids[to]]?.category === byId[id].category;

  const moveTo = (id, to) => {
    if (!canMove(id, to)) return false;
    const from = ids.indexOf(id);
    const next = moveItem(ids, from, to);
    if (next === ids) return false;
    setDraft(next);
    const group = next.filter((other) => byId[other].category === byId[id].category);
    setAnnouncement(`${byId[id].name} moved to position ${group.indexOf(id) + 1} of ${group.length} in its group.`);
    return true;
  };

  return {
    list,
    editing,
    isDefault,
    announcement,
    dragId,
    canMove: (id, delta) => canMove(id, ids.indexOf(id) + delta),
    start: () => {
      setDraft(visibleIds);
      setAnnouncement("Editing order. Use Move earlier and Move later, then Done.");
    },
    move: (id, delta) => {
      if (moveTo(id, ids.indexOf(id) + delta)) focusMove(id, delta);
    },
    done: () => {
      saveProgramOrder(ids);
      setDraft(null);
      setAnnouncement("Program order saved.");
    },
    cancel: () => {
      setDraft(null);
      setAnnouncement("Changes discarded.");
    },
    restore: () => {
      restoreProgramOrder();
      setDraft(null);
      setAnnouncement("Default order restored.");
    },
    dragPropsFor: (id) => ({
      draggable: true,
      onDragStart: (event) => {
        setDragId(id);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", id);
      },
      onDragOver: (event) => {
        if (dragId) event.preventDefault();
      },
      onDrop: (event) => {
        event.preventDefault();
        if (dragId) moveTo(dragId, ids.indexOf(id));
        setDragId(null);
      },
      onDragEnd: () => setDragId(null),
    }),
  };
}