import ProgramIcon from "@/components/sparetime/ProgramIcon";

/**
 * The Program Library: every visible program in the person's order, as a
 * vertical list of rows. The open program keeps its place as the selected
 * row, so nothing reorders. Used in the environment and in the mobile drawer
 * (`inDrawer`: no ids, no loading, its own scroll class).
 */
export default function ProgramLibrary({ programs, activeId, compact = false, loading = false, shown = 0, inDrawer = false, onOpen, onHint }) {
  return (
    <nav aria-label="Programs" className={inDrawer ? "st-drawer-library min-h-0 flex-1 overflow-y-auto p-2" : "st-machine-library st-glitch-main"}>
      <ul className="st-nav-list">
        {programs.map((program, index) => (
          // Not yet shown while loading in: keeps its space, cannot be clicked or focused.
          <li key={program.id} className={loading && index >= shown ? "invisible" : undefined}>
            <ProgramIcon
              program={program}
              compact={compact}
              active={program.id === activeId}
              withId={!inDrawer}
              drawing={loading && index < shown}
              onOpen={onOpen}
              onHint={onHint}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}