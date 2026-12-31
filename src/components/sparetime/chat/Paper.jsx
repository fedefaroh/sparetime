import { useLayoutEffect, useMemo, useRef } from "react";
import { drawHoles } from "@/lib/chat-room";
import { sheetOf } from "@/lib/sheet";

/** The paper on the roll, with its holes going by as it's drawn up and down. `foot` keeps the newest line in sight. */
export default function Paper({ plan, place, box, part, foot, label, children }) {
  const ref = useRef(null), wide = box.w - 10, { scale } = plan;
  const holes = useMemo(() => sheetOf(drawHoles(wide, part)), [wide, part]);
  useLayoutEffect(() => { if (foot !== undefined) ref.current.scrollTop = ref.current.scrollHeight; }, [foot, plan]);
  return (
    <div ref={ref} role="region" aria-label={label} tabIndex={0} className="st-chat-paper" style={place({ x: box.x + 5, y: box.y + 9, w: wide, h: box.h - 11 })}>
      <div style={{ backgroundImage: holes, backgroundSize: `${wide * scale}px ${9 * scale}px` }}>{children}</div>
    </div>
  );
}
