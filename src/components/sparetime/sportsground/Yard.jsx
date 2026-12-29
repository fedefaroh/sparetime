import { useEffect, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useWholeScreen } from "@/components/sparetime/room/WholeScreen";
import { boards } from "@/components/sparetime/sportsground/boards";
import { YardContext } from "@/components/sparetime/sportsground/useYard";
import { useLettering } from "@/hooks/useLettering";
import { useSize } from "@/hooks/use-size";

/**
 * The whole screen, for everything at The Sports Ground. What's in it asks `useYard()` how much room there is, and `useEscape(back)` says
 * what Escape does there. `unkept` is whether the browser wouldn't save the last thing, and a new `flash` is somebody taking the team's picture.
 */
export default function Yard({ unkept, flash, children }) {
  useWholeScreen();
  const { reduceMotion } = useSparetime();
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const escape = useRef(null);
  const lettering = useLettering(); // the names on the ground are cut out of it
  const size = useSize(stageRef);
  const [planks, setPlanks] = useState(null);
  useEffect(() => setPlanks(boards()), []);
  const [w, h] = size ? [Math.round(size.width), Math.round(size.height)] : [0, 0];
  const tall = w / h < 0.98;
  const short = !tall && h < 480;

  // Opening it moves focus to its name, unless something in it has it. If what had the focus goes, the name takes it.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage.contains(document.activeElement)) titleRef.current.focus({ preventScroll: true });
    const observer = new MutationObserver(() => {
      if (stage.isConnected && document.activeElement === document.body) titleRef.current?.focus({ preventScroll: true });
    });
    observer.observe(stage, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      data-sparetime-program-window
      data-window-program="The Sports Ground"
      data-reduce-motion={String(reduceMotion)}
      className="st-sport"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || event.repeat || event.nativeEvent.isComposing) return;
        event.preventDefault();
        escape.current?.();
      }}
    >
      <div ref={stageRef} className={`st-sport-stage ${tall ? "st-sport-tall" : ""} ${tall && h < 780 ? "st-sport-small" : ""} ${short ? "st-sport-short" : ""}`} style={planks ?? undefined}>
        <h1 ref={titleRef} tabIndex={-1} className="sr-only">The Sports Ground</h1>
        {w && h && planks && lettering ? <YardContext.Provider value={{ w, h, tall, short, unkept, escape }}>{children}</YardContext.Provider> : null}
        {flash && !reduceMotion ? <i key={flash} aria-hidden="true" className="st-sport-flash" /> : null}
      </div>
    </div>
  );
}
