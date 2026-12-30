import { Children, useContext, useLayoutEffect, useRef, useState } from "react";
import { RoomScale } from "@/components/sparetime/room/RoomScale";
import { hang } from "@/lib/bulletin-green";

/** Hangs papers of any height side by side, `least` wide or more. They stay in reading order for the keyboard and a screen reader. */
export default function Hung({ children, least: narrowest = 236, gap = 20 }) {
  const least = narrowest * (useContext(RoomScale) ?? 2) / 2;
  const ref = useRef(null);
  const [laid, setLaid] = useState(null);
  const papers = Children.toArray(children);
  useLayoutEffect(() => {
    const list = ref.current;
    const lay = () => {
      const wide = list.clientWidth, columns = Math.max(1, Math.floor((wide + gap) / (least + gap)));
      const { spots, height } = hang([...list.children].map((one) => one.offsetHeight), columns, gap);
      const next = { spots, height, each: (wide - gap * (columns - 1)) / columns };
      setLaid((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    const observer = new ResizeObserver(lay);
    observer.observe(list);
    for (const one of list.children) observer.observe(one);
    lay();
    return () => observer.disconnect();
  }, [papers.length, least, gap]);
  return (
    <ul ref={ref} className="st-hung" style={laid ? { height: laid.height } : undefined}>
      {papers.map((paper, i) => {
        const spot = laid?.spots[i];
        return <li key={paper.key} style={spot ? { width: laid.each, left: spot.column * (laid.each + gap), top: spot.top } : { width: laid?.each ?? "100%", visibility: "hidden" }}>{paper}</li>;
      })}
    </ul>
  );
}
