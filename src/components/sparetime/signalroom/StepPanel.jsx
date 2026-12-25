import { useState } from "react";
import CleanStep from "@/components/sparetime/signalroom/CleanStep";
import CutStep from "@/components/sparetime/signalroom/CutStep";
import Hint from "@/components/sparetime/signalroom/Hint";
import PlaceStep from "@/components/sparetime/signalroom/PlaceStep";
import ReportStep from "@/components/sparetime/signalroom/ReportStep";
import TuneStep from "@/components/sparetime/signalroom/TuneStep";
import { CUTS, PARTS, STEPS, TIMES, judgeCut, judgeTime } from "@/lib/signal-case";

const PARTS_OF = {
  tune: [TuneStep],
  clean: [CleanStep],
  place: [PlaceStep],
  cut: [CutStep, { question: "What do you hear as he stops?", options: CUTS, judge: judgeCut }],
  time: [CutStep, { question: "When did the silence begin?", options: TIMES, judge: judgeTime }],
  report: [ReportStep],
};

/** One step of the case. A right answer is saved at once; `onNext` moves on when the reader is ready. */
export default function StepPanel({ index, solved, desk, words, headingRef, onSolved, onNext }) {
  const [verdict, setVerdict] = useState("");
  const { id, part, title, task, hints, done } = STEPS[index];
  const [Step, extra] = PARTS_OF[id];
  const answer = ({ right, text }) => {
    if (right) onSolved(index);
    setVerdict(right ? done : text);
  };
  return (
    <section aria-labelledby="step-title" className="space-y-4">
      <div>
        <p className="text-sm text-[var(--st-ink-soft)]">Step {part} of {PARTS.length}</p>
        <h3 id="step-title" ref={headingRef} tabIndex={-1} className="font-display text-[1.375rem] leading-tight focus:outline-none">{title}</h3>
        <p className="mt-1 text-[15px] leading-relaxed">{task}</p>
      </div>
      <Step desk={desk} words={words} solved={solved} onAnswer={answer} onChange={() => setVerdict("")} {...extra} />
      <p role="status" className={`text-[15px] leading-relaxed ${solved ? "font-semibold" : ""}`}>{verdict}</p>
      {solved ? <button type="button" onClick={onNext} className="st-hand st-button st-button-primary w-full">Go on</button> : <Hint hints={hints} />}
    </section>
  );
}
