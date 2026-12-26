import { useState } from "react";

/**
 * A program's icon (scripts/art/icons.mjs), 24 by 24, so sizes go in twenty-fours. It is drawn in the current text color (CSS
 * mask), so it reads in Light and Dark without changing the files. A hidden
 * probe image detects a missing asset and falls back to the first letter.
 */
export default function ProgramGlyph({ program, size = 24 }) {
  const [failed, setFailed] = useState(false);

  // A list may show its icons larger (the phone home does).
  const side = `var(--st-glyph-size, ${size}px)`;

  if (failed) {
    return (
      <span aria-hidden="true" className="st-glyph-fallback" style={{ width: side, height: side }}>
        {program.name.slice(0, 1)}
      </span>
    );
  }

  return (
    <span aria-hidden="true" className="st-glyph" style={{ width: side, height: side, "--st-glyph-src": `url("${program.icon}")` }}>
      <img src={program.icon} alt="" width={size} height={size} draggable={false} onError={() => setFailed(true)} className="hidden" />
    </span>
  );
}