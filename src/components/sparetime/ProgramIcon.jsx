import { useState } from "react";

const isSpaceKey = (event) => event.key === " " || event.key === "Spacebar" || event.key === "Space" || event.code === "Space";

function IconArt({ src, name }) {
  const [failed, setFailed] = useState(false);

  // A missing local asset must not break the library: fall back to a plain letter.
  if (failed) {
    return (
      <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center text-sm font-bold leading-none">
        {name.slice(0, 1)}
      </span>
    );
  }

  return (
    <img src={src} alt="" width={32} height={32} draggable={false} className="h-8 w-8 [image-rendering:pixelated]" onError={() => setFailed(true)} />
  );
}

// While the library loads in, an empty frame shows first and the picture draws in by quarters.
function Picture({ program, drawing }) {
  return (
    <span className="pointer-events-none relative flex h-8 w-8 shrink-0">
      {drawing ? <span aria-hidden="true" className="st-draw-frame absolute -inset-1 border border-[var(--st-ink-soft)]" /> : null}
      <span className={drawing ? "st-draw" : undefined}>
        <IconArt src={program.icon} name={program.name} />
      </span>
    </span>
  );
}

/**
 * One Program Library tile, colored by category. `compact` shows the icon
 * only (Stage); the name stays as the accessible name and the tooltip.
 * `active` is the program now open: same place, quiet, not a control.
 */
export default function ProgramIcon({ program, drawing = false, compact = false, active = false, onOpen, onHint }) {
  const label = <span className={compact ? "sr-only" : "st-tile-label"}>{program.name}</span>;
  const style = { "--st-tile-color": program.color };

  if (active) {
    return (
      <div className={`st-tile st-tile-active ${compact ? "st-tile-compact" : ""}`} style={style} title={compact ? program.name : undefined}>
        <Picture program={program} drawing={false} />
        {label}
        <span className="sr-only"> (open)</span>
      </div>
    );
  }

  const hint = () => onHint?.(program);
  const clearHint = () => onHint?.(null);

  return (
    <button
      id={`program-${program.id}`}
      type="button"
      title={compact ? program.name : undefined}
      style={style}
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
      className={`st-hand st-tile st-tile-button ${compact ? "st-tile-compact" : ""}`}
    >
      <Picture program={program} drawing={drawing} />
      {label}
    </button>
  );
}