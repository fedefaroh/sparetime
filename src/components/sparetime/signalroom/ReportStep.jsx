import { useState } from "react";
import Choices from "@/components/sparetime/signalroom/Choices";
import { CAUSES, PEOPLE, evidence, judgeReport } from "@/lib/signal-case";

/** Step 5: what happened, who did it, and the two things that prove it. */
export default function ReportStep({ onAnswer, onChange }) {
  const [report, setReport] = useState({ cause: null, person: null, proof: [] });
  const set = (patch) => {
    setReport({ ...report, ...patch });
    onChange();
  };
  // A third choice takes the place of the oldest.
  const pick = (id) => set({ proof: report.proof.includes(id) ? report.proof.filter((one) => one !== id) : [...report.proof, id].slice(-2) });
  return (
    <div className="space-y-5">
      <Choices title="What silenced the station?" options={CAUSES} chosen={report.cause} onChoose={(cause) => set({ cause })} />
      <Choices title="Who did it?" options={PEOPLE} chosen={report.person} onChoose={(person) => set({ person })} />
      <div role="group" aria-label="Which two things prove it?" className="space-y-2">
        <p aria-hidden="true" className="text-[15px] font-semibold">Which two things prove it?</p>
        <div className="flex flex-wrap gap-2">
          {evidence().map(({ id, name }) => (
            <button key={id} type="button" aria-pressed={report.proof.includes(id)} onClick={() => pick(id)} className={`st-hand st-button ${report.proof.includes(id) ? "st-on" : ""}`}>{name}</button>
          ))}
        </div>
      </div>
      <button type="button" disabled={!report.cause || !report.person || report.proof.length !== 2} onClick={() => onAnswer(judgeReport(report))} className="st-hand st-button st-button-primary w-full">File the report</button>
    </div>
  );
}
