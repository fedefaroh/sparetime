import { useState } from "react";

/**
 * A program's original icon artwork drawn in the current text color (CSS
 * mask), so it reads in Light and Dark without changing the files. A hidden
 * probe image detects a missing asset and falls back to the first letter.
 */
export default function ProgramGlyph({ program, size = 16 }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span aria-hidden="true" className="st-glyph-fallback" style={{ width: size, height: size }}>
        {program.name.slice(0, 1)}
      </span>
    );
  }

  return (
    <span aria-hidden="true" className="st-glyph" style={{ width: size, height: size, "--st-glyph-src": `url("${program.icon}")` }}>
      <img src={program.icon} alt="" width={size} height={size} draggable={false} onError={() => setFailed(true)} className="hidden" />
    </span>
  );
}