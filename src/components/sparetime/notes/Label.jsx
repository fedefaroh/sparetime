import { useLayoutEffect, useRef } from "react";
import { useLettering } from "@/hooks/useLettering";

/** What's written on a label: a smaller, closer hand for a long name, never a cut-off end. `at` is where the label is, in drawn pixels. */
export default function Label({ at, scale, children: text }) {
  const boxRef = useRef(null);
  const lettering = useLettering();
  const size = Math.round(at.h * scale * 0.34);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const words = box.firstElementChild;
    for (const [fit, stretch, wrap] of [[1, 100], [0.88, 100], [0.88, 84], [0.76, 84], [0.7, 70], [0.62, 70], [0.62, 70, "anywhere"]]) {
      words.style.setProperty("--fit", fit);
      words.style.fontStretch = `${stretch}%`;
      words.style.overflowWrap = wrap ?? "normal";
      if (words.scrollWidth <= box.clientWidth && words.offsetHeight <= box.clientHeight) return;
    }
  }, [text, size, lettering]);
  return <span ref={boxRef} className="st-notes-label" style={{ left: (at.x + 3) * scale, top: (at.y + 3) * scale, width: (at.w - 6) * scale, height: (at.h - 6) * scale, "--label": `${size}px` }}><span>{text}</span></span>;
}
