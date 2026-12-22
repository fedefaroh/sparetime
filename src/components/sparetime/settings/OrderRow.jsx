import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { CATEGORIES } from "@/lib/machine";

const MOVE =
  "st-hand inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--st-radius)] border border-[var(--st-ink)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)] disabled:border-[var(--st-line)] disabled:text-[var(--st-disabled)]";

/**
 * One program in the order list. Not a way to open the program. While editing
 * it offers Move earlier / Move later and, on mouse and trackpad, dragging.
 */
export default function OrderRow({ program, index, total, editing, dragging, dragProps, onMove }) {
  return (
    <li
      {...(editing ? dragProps : {})}
      className={`flex min-h-[2.75rem] items-center gap-2 rounded-[6px] border bg-[var(--st-surface)] px-2 py-1 ${
        dragging ? "border-dashed border-[var(--st-ink-soft)] opacity-60" : "border-[var(--st-line)]"
      }`}
    >
      {editing ? <GripVertical aria-hidden="true" className="hidden h-4 w-4 shrink-0 text-[var(--st-ink-soft)] [@media(pointer:fine)]:block" /> : null}
      <span className="w-6 shrink-0 text-right text-xs tabular-nums text-[var(--st-ink-soft)]">{index + 1}</span>
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--st-outline-color)]"
        style={{ backgroundColor: program.color }}
      >
        <img src={program.icon} alt="" width={32} height={32} draggable={false} className="h-6 w-6 [image-rendering:pixelated]" />
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{program.name}</span>
      {editing ? (
        <span className="flex shrink-0 gap-1">
          <button id={`order-${program.id}-up`} type="button" disabled={index === 0} onClick={() => onMove(program.id, -1)} aria-label={`Move ${program.name} earlier`} className={MOVE}>
            <ChevronUp aria-hidden="true" className="h-4 w-4" />
          </button>
          <button id={`order-${program.id}-down`} type="button" disabled={index === total - 1} onClick={() => onMove(program.id, 1)} aria-label={`Move ${program.name} later`} className={MOVE}>
            <ChevronDown aria-hidden="true" className="h-4 w-4" />
          </button>
        </span>
      ) : (
        <span className="hidden shrink-0 text-xs text-[var(--st-ink-soft)] min-[420px]:inline">{CATEGORIES[program.category].label}</span>
      )}
    </li>
  );
}