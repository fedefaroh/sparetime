import { useState } from "react";

const isSpaceKey = (event) => event.key === " " || event.key === "Spacebar" || event.key === "Space" || event.code === "Space";

function IconArt({ src, name }) {
  const [failed, setFailed] = useState(false);

  // A missing local asset must not break the grid: fall back to a plain tile.
  if (failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-8 w-8 items-center justify-center border border-current text-[10px] leading-none"
      >
        {name.slice(0, 1)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={32}
      height={32}
      draggable={false}
      className="h-8 w-8"
      onError={() => setFailed(true)}
    />
  );
}

export default function ProgramIcon({ program, available = false, onOpen }) {
  if (!available) {
    // Readable but plainly unavailable: no button, no tab stop, no hand cursor.
    return (
      <div className="flex w-full flex-col items-center gap-2 px-1 py-2 text-center">
        <span className="opacity-40">
          <IconArt src={program.icon} name={program.name} />
        </span>
        <span className="text-[10px] leading-[1.3] text-[var(--st-ink-soft)] opacity-70 sm:text-[11px]">
          {program.name}
          <span className="sr-only"> (not available yet)</span>
        </span>
      </div>
    );
  }

  return (
    <button
      id={`program-${program.id}`}
      type="button"
      onClick={() => onOpen(program)}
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
      className="st-hand flex min-h-[2.75rem] min-w-[2.75rem] w-full flex-col items-center gap-2 border border-transparent px-1 py-2 text-center transition-colors hover:border-[var(--st-line)] hover:bg-[var(--st-paper-deep)] active:translate-y-px"
    >
      <IconArt src={program.icon} name={program.name} />
      <span className="text-[10px] leading-[1.3] sm:text-[11px]">{program.name}</span>
    </button>
  );
}