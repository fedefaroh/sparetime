import { useCallback, useRef, useState } from "react";
import Field from "@/components/sparetime/plot/Field";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { newPlot, savedPlot } from "@/lib/plot-rules";
import { PLOT_ASIDE, PLOT_KEY, parsePlot, plotText } from "@/lib/plot-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

const anySeed = () => 1 + Math.floor(Math.random() * 9999);
/** The plot as it was left, or new ground. One that can't be read is copied to one side first. */
function open() {
  const raw = readStoredString(PLOT_KEY);
  const { speed, plot, broken } = parsePlot(raw);
  const aside = broken && writeStoredString(`${PLOT_ASIDE}${Date.now()}`, raw);
  if (aside) writeStoredString(PLOT_KEY, plotText({ speed, plot: null })); // the copy’s safe, so it’s only put aside once
  return { w: newPlot(plot ?? undefined, anySeed()), speed, begun: Boolean(plot), broken, stuck: broken && !aside, round: 0 };
}

/** Plot: a walled field of your own, made of blocks, to dig, plant and build in for as long as you like. */
export default function PlotProgram() {
  const closeProgram = useCloseProgram();
  const [at, setAt] = useState(open);
  const [speed, setSpeed] = useState(at.speed);
  const [unkept, setUnkept] = useState(at.stuck); // the browser wouldn't save the last thing
  const latest = useRef({});
  latest.current = { w: at.w, speed, stuck: at.stuck };
  const keep = useCallback(() => {
    const { w, speed: quick, stuck } = latest.current;
    if (!stuck) setUnkept(!writeStoredString(PLOT_KEY, plotText({ speed: quick, plot: savedPlot(w) }))); // never over something that couldn't be put aside
  }, []);
  const afresh = () => {
    const w = newPlot(undefined, anySeed());
    if (!at.stuck) setUnkept(!writeStoredString(PLOT_KEY, plotText({ speed, plot: null })));
    setAt({ ...at, w, begun: false, round: at.round + 1 });
  };
  return (
    <ProgramWindow title="Plot" onClose={closeProgram}>
      {unkept ? <p role="status" className="mb-3 text-[15px]">This browser isn’t letting Sparetime save, so what you build won’t be here next time.</p> : null}
      {at.broken && !at.stuck ? <p role="status" className="mb-3 text-[15px]">The plot that was saved here can’t be read. It’s been put to one side, and this is new ground.</p> : null}
      <Field key={at.round} w={at.w} begun={at.begun} speed={speed} onSpeed={setSpeed} onKeep={keep} onAfresh={afresh} />
    </ProgramWindow>
  );
}
