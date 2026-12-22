import ProgramGlyph from "@/components/sparetime/ProgramGlyph";

const isSpaceKey = (event) => event.key === " " || event.key === "Spacebar" || event.key === "Space" || event.code === "Space";

// While the library loads in, an empty frame shows first and the icon draws in by quarters.
function Picture({ program, drawing }) {
  return (
    <span className="pointer-events-none relative flex h-4 w-4 shrink-0">
      {drawing ? <span aria-hidden="true" className="st-draw-frame absolute -inset-1 border border-[var(--st-ink-faint)]" /> : null}
      <span className={drawing ? "st-draw flex" : "flex"}>
        <ProgramGlyph program={program} />
      </span>
    </span>
  );
}

/**
 * One Program Library row: the program's icon and name. `active` is the
 * program now open: a neutral selected row (aria-current="page"); selecting
 * it again does nothing (Desktop ignores it). `compact` adds the name as a
 * tooltip for the icon-only Stage library; the name stays the accessible
 * name. `withId` is off for the drawer copy, so ids stay unique.
 */
export default function ProgramIcon({ program, drawing = false, compact = false, active = false, withId = true, onOpen, onHint }) {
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
      className="st-hand st-nav-item"
    >
      <Picture program={program} drawing={drawing} />
      <span className="st-nav-label">{program.name}</span>
    </button>
  );
}