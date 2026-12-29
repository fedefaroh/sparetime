import ProgramGlyph from "@/components/sparetime/ProgramGlyph";

const isSpaceKey = (event) => event.key === " " || event.key === "Spacebar" || event.key === "Space" || event.code === "Space";

/**
 * One Program Library row: the program's icon and name. `active` is the
 * program now open: a neutral selected row (aria-current="page"); selecting
 * it again does nothing (Desktop ignores it). `compact` adds the name as a
 * tooltip for the icon-only Stage library; the name stays the accessible
 * name. At home it stands on a shelf instead (`className`, with its own lettering as `children`). `withId` is off for the drawer copy, so ids stay unique.
 */
export default function ProgramIcon({ program, compact = false, active = false, withId = true, onOpen, onHint, className = "st-nav-item", children }) {
  const hint = () => onHint?.(program);
  const clearHint = () => onHint?.(null);

  return (
    <button
      id={withId ? `program-${program.id}` : undefined}
      type="button"
      aria-current={active ? "page" : undefined}
      title={compact ? program.name : undefined}
      onClick={() => onOpen(program)}
      onPointerEnter={hint}
      onPointerLeave={clearHint}
      onFocus={hint}
      onBlur={clearHint}
      onKeyDown={(event) => {
        // Activate Space on keydown as well as environments that do not synthesize
        // a native button click on keyup. Prevent the default to avoid a second
        // activation and page scroll; held keys never open another program.
        if (isSpaceKey(event)) {
          event.preventDefault();
          if (!event.repeat) onOpen(program);
          return;
        }
        if (event.repeat && event.key === "Enter") event.preventDefault();
      }}
      onKeyUp={(event) => {
        // Some keyboard drivers dispatch the Space activation only on keyup.
        // The shared activation guard coalesces keydown/keyup into one opening.
        if (isSpaceKey(event)) {
          event.preventDefault();
          onOpen(program);
        }
      }}
      className={`st-hand ${className}`}
    >
      <ProgramGlyph program={program} />
      {children ?? <span className="st-nav-label">{program.name}</span>}
    </button>
  );
}