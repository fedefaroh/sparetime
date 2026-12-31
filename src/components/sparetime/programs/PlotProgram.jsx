import { useCallback, useRef, useState } from "react";
import Dark from "@/components/sparetime/blackout/Dark";
import Field from "@/components/sparetime/plot/Field";
import Front from "@/components/sparetime/plot/Front";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { newPlot, savedPlot } from "@/lib/plot-rules";
import { PLOT_ASIDE, PLOT_KEY, parsePlot, plotText } from "@/lib/plot-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

const anySeed = () => 1 + Math.floor(Math.random() * 9999);
const WHERE = { quiet: "plot", survive: "survive", create: "create" }; // where each one's kept
/** Everything as it was left. If any of it can't be read, it's all copied to one side first, and what can be read is kept. */
function open() {
  const raw = readStoredString(PLOT_KEY);
  const { broken, ...saved } = parsePlot(raw);
  const aside = broken && writeStoredString(`${PLOT_ASIDE}${Date.now()}`, raw);
  if (aside) writeStoredString(PLOT_KEY, plotText(saved)); // the copy’s safe, so it’s only put aside once
  return { saved, broken, stuck: broken && !aside };
}

/** Plot: a walled field of your own, made of blocks, to dig, plant and build in, to live off, or to do anything with. */
export default function PlotProgram() {
  const closeProgram = useCloseProgram();
  const [{ saved: first, broken, stuck }] = useState(open);
  const [unkept, setUnkept] = useState(stuck); // the browser wouldn't save the last thing
  const [going, setGoing] = useState(null); // { mode, w, begun, round }, or null at the gate
  const [last, setLast] = useState(first.survive ? "survive" : "quiet");
  const latest = useRef(first);
  const write = useCallback((some) => {
    latest.current = { ...latest.current, ...some };
    if (!stuck) setUnkept(!writeStoredString(PLOT_KEY, plotText(latest.current))); // never over something that couldn't be put aside
  }, [stuck]);
  const start = (mode, afresh = false) => {
    const kept = afresh ? null : latest.current[WHERE[mode]];
    if (afresh) write({ [WHERE[mode]]: null });
    setLast(mode);
    setGoing((was) => ({ mode, w: newPlot(kept ?? undefined, anySeed(), mode), begun: Boolean(kept), round: (was?.round ?? 0) + 1 }));
  };
  return (
    <Dark name="Plot" unkept={unkept}>
      {going ? (
        <Field key={going.round} w={going.w} begun={going.begun} speed={latest.current.speed} onKeep={(speed) => write({ speed, [WHERE[going.mode]]: savedPlot(going.w) })} onAfresh={() => start(going.mode, true)} onGate={() => setGoing(null)} />
      ) : <Front saved={latest.current} last={last} onStart={start} onLeave={closeProgram} />}
      {unkept || broken ? <p role="status" className="st-plot-notice">{unkept ? "This browser isn’t letting Sparetime save, so what you build won’t be here next time." : "Something that was saved here can’t be read. It’s been put to one side."}</p> : null}
    </Dark>
  );
}
