import { ChevronDown, ChevronRight } from "lucide-react";
import ProgramIcon from "@/components/sparetime/ProgramIcon";
import { useFoldedGroups } from "@/hooks/useFoldedGroups";
import { groupPrograms } from "@/lib/program-groups";

/**
 * The Program Library: every visible program in its group, in the person's order. A
 * group folds away under its heading, leaving only the open program's row, and System
 * stays at the bottom. On a phone at home the same list is a grid of icons with every
 * group open (see index.css), so its headings are plain text there. Used in the
 * environment and in the mobile drawer (`inDrawer`: no ids, its own scroll class).
 */
export default function ProgramLibrary({ programs, activeId, compact = false, inDrawer = false, onOpen, onHint }) {
  const [folded, toggle] = useFoldedGroups();

  const groups = groupPrograms(programs).map((group) => {
    const open = !folded.includes(group.id);
    const Fold = open ? ChevronDown : ChevronRight;
    const system = group.id === "system";
    return (
      <section key={group.id} aria-label={group.label} data-group={group.id} data-folded={open || system ? undefined : "true"} className="st-nav-group">
        <h2 className="st-nav-name">{group.label}</h2>
        {system ? null : (
          <button type="button" id={inDrawer ? undefined : `group-${group.id}`} aria-expanded={open} onClick={() => toggle(group.id)} className="st-hand st-nav-head">
            <span>{group.label}</span>
            <span className="flex items-center gap-1.5 tabular-nums">
              {open ? null : <span aria-hidden="true">{group.programs.length}</span>}
              <Fold aria-hidden="true" className="h-4 w-4" />
            </span>
          </button>
        )}
        <ul className="st-nav-list">
          {group.programs.map((program) => (
            <li key={program.id} data-open={program.id === activeId ? "true" : undefined}>
              <ProgramIcon program={program} compact={compact} active={program.id === activeId} withId={!inDrawer} onOpen={onOpen} onHint={onHint} />
            </li>
          ))}
        </ul>
      </section>
    );
  });

  return (
    <nav aria-label="Programs" className={inDrawer ? "st-drawer-library" : "st-machine-library"}>
      <div className="st-nav-scroll">{groups.filter(({ key }) => key !== "system")}</div>
      {groups.filter(({ key }) => key === "system")}
    </nav>
  );
}
