import { forwardRef, useCallback, useContext } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import { drawSheet, drawStrip, seedOf } from "@/lib/bulletin-paper";

/**
 * A sheet of paper with whatever is written on it. `of` is what makes it that sheet and no other: the same words always
 * have the same creases. `hold` is what it's held up with, and `loose` is for one lying down.
 */
export default function Leaf({ as: Tag = "div", paper = "plain", of = "", hold, fresh = false, answers = 0, loose = false, className = "", children, ...rest }) {
  const part = useContext(Hour);
  const draw = useCallback((w, h) => drawSheet(w, h, { paper, seed: seedOf(of), hold, fresh, answers, loose, part }), [paper, of, hold, fresh, answers, loose, part]);
  return <Tag data-paper={paper} className={`st-leaf ${className}`} {...rest}><Drawn draw={draw} />{children}</Tag>;
}
/** A strip torn off a pad, for a few words. */
export const Strip = forwardRef(function Strip({ as: Tag = "p", className = "", children, ...rest }, ref) {
  const part = useContext(Hour);
  const draw = useCallback((w, h) => drawStrip(w, h, part), [part]);
  return <Tag ref={ref} className={`st-strip ${className}`} {...rest}><Drawn draw={draw} />{children}</Tag>;
});
