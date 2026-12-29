import { GripVertical } from "lucide-react";
import { CATEGORIES } from "@/lib/machine";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";

/**
 * One program in the order list. Not a way to open the program. While editing
 * it offers Move earlier / Move later and, on mouse and trackpad, dragging.
 */
export default function OrderRow({ program, canMove, editing, dragging, dragProps, onMove }) {
  return (
    <li
      {...(editing ? dragProps : {})}
      className={dragging ? "opacity-50" : undefined}
    >
      {editing ? <GripVertical aria-hidden="true" className="hidden h-4 w-4 shrink-0 [@media(pointer:fine)]:block" /> : null}
      <ProgramGlyph program={program} />
      <span className="min-w-0 flex-1 truncate font-bold">{program.name}</span>
      {editing ? (
        <span className="flex shrink-0 gap-1">
          <button id={`order-${program.id}-up`} type="button" disabled={!canMove(-1)} onClick={() => onMove(program.id, -1)} aria-label={`Move ${program.name} earlier`} className="st-hand st-button">
            Up
          </button>
          <button id={`order-${program.id}-down`} type="button" disabled={!canMove(1)} onClick={() => onMove(program.id, 1)} aria-label={`Move ${program.name} later`} className="st-hand st-button">
            Down
          </button>
        </span>
      ) : (
        <span className="st-fine shrink-0">{CATEGORIES[program.category].label}</span>
      )}
    </li>
  );
}