import { useState } from "react";

const isSpaceKey = (event) => event.key === " " || event.key === "Spacebar" || event.key === "Space" || event.code === "Space";

// One highlight for hover, keyboard focus and press: the label inverts.
const HIGHLIGHT =
  "group-hover:bg-[var(--st-ink)] group-hover:text-[var(--st-paper)] group-focus-visible:bg-[var(--st-ink)] group-focus-visible:text-[var(--st-paper)] group-active:bg-[var(--st-ink)] group-active:text-[var(--st-paper)]";
const LABEL = "px-1 text-[13px] leading-[1.3] sm:text-sm";

function IconArt({ src, name }) {
  const [failed, setFailed] = useState(false);

  // A missing local asset must not break the grid: fall back to a plain tile.
  if (failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center border border-current text-xs leading-none"
      >
        {name.slice(0, 1)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={48}
      height={48}
      draggable={false}
      className="h-12 w-12"
      onError={() => setFailed(true)}
    />
  );
}

// While the desktop loads in, an empty frame shows first and the picture draws in by quarters.
function Picture({ program, drawing }) {
  return (
    <span className="pointer-events-none relative flex h-12 w-12">
      {drawing ? <span aria-hidden="true" className="st-draw-frame absolute inset-0 border border-[var(--st-line)]" /> : null}
      <span className={drawing ? "st-draw" : undefined}>
        <IconArt src={program.icon} name={program.name} />
      </span>
    </span>
  );
}

export default function ProgramIcon({ program, available = false, drawing = false, onOpen, onHint }) {
  if (!available) {
    // Readable but plainly unavailable: no button, no tab stop, no hand cursor.
    return (
      <div className="flex w-full flex-col items-center gap-2 px-1 py-2 text-center">
        <span className="opacity-40">
          <Picture program={program} drawing={drawing} />
        </span>
        <span className={`${LABEL} text-[var(--st-ink-soft)] opacity-70`}>
          {program.name}
          <span className="sr-only"> (not available yet)</span>
        </span>
      </div>
    );
  }

  const hint = () => onHint?.(program.name);
  const clearHint = () => onHint?.(null);

  return (
    <button
      id={`program-${program.id}`}
      type="button"
      onClick={() => onOpen(program)}
      onPointerEnter={hint}
      onPointerLeave={clearHint}
      onFocus={hint}
      onBlur={clearHint}
      onKeyDown={(event) => {
        // Activate Space on keydown as well as environments that do not synthesize
        // a native button click on keyup. Prevent the default to avoid a second
        // activation and page scroll; held keys never open another window.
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
      className="st-hand group flex min-h-[2.75rem] min-w-[2.75rem] w-full flex-col items-center gap-2 px-1 py-2 text-center"
    >
      <Picture program={program} drawing={drawing} />
      <span className={`${LABEL} ${HIGHLIGHT}`}>{program.name}</span>
    </button>
  );
}