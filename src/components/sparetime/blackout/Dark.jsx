import { useEffect, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useWholeScreen } from "@/components/sparetime/room/WholeScreen";
import { YardContext } from "@/components/sparetime/sportsground/useYard";
import { useSize } from "@/hooks/use-size";

/** The whole screen, for everything in Blackout and in Roundhouse. What's in it asks `useYard()` how much room there is, and `useEscape(back)` says what Escape does. */
export default function Dark({ unkept, name = "Blackout", children }) {
  useWholeScreen();
  const { reduceMotion } = useSparetime();
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const escape = useRef(null);
  const size = useSize(stageRef);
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
      data-window-program={name}
      data-reduce-motion={String(reduceMotion)}
      className="st-dark"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || event.repeat || event.nativeEvent.isComposing) return;
        event.preventDefault();
        escape.current?.();
      }}
    >
      <div ref={stageRef} className={`st-dark-stage ${tall ? "st-dark-tall" : "st-dark-wide"} ${short ? "st-dark-short" : ""}`}>
        <h1 ref={titleRef} tabIndex={-1} className="sr-only">{name}</h1>
        {w && h ? <YardContext.Provider value={{ w, h, tall, short, unkept, escape }}>{children}</YardContext.Provider> : null}
      </div>
    </div>
  );
}
