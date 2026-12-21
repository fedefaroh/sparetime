import ProgramIcon from "@/components/sparetime/ProgramIcon";
import { emptySlots } from "@/lib/machine";

/**
 * The Program Library: every visible program in its fixed order, colored by
 * category. Empty slots only complete the last group of six; they are quiet,
 * not controls, and hidden from assistive technology. The open program keeps
 * its place as a quiet tile, so nothing reorders.
 */
export default function ProgramLibrary({ programs, activeId, compact, loading, shown, onOpen, onHint }) {
  const empty = emptySlots(programs.length);
  return (
    <nav aria-label="Programs" className="st-machine-library st-glitch-main">
      <ul className="st-library-grid" data-compact={compact ? "true" : undefined}>
        {programs.map((program, index) => (
          // Not yet shown while loading in: keeps its space, cannot be clicked or focused.
          <li key={program.id} className={loading && index >= shown ? "invisible" : undefined}>
            <ProgramIcon
              program={program}
              compact={compact}
              active={program.id === activeId}
              drawing={loading && index < shown}
              onOpen={onOpen}
              onHint={onHint}
            />
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <li key={`empty-${i}`} aria-hidden="true" className="st-tile-slot">
            <span className={`st-tile st-tile-empty ${compact ? "st-tile-compact" : ""}`} />
          </li>
        ))}
      </ul>
    </nav>
  );
}