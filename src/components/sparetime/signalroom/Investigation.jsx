import { useState } from "react";
import CompletedLog from "@/components/sparetime/signalroom/CompletedLog";
import EvidenceList from "@/components/sparetime/signalroom/EvidenceList";
import Findings from "@/components/sparetime/signalroom/Findings";
import { EVIDENCE } from "@/lib/signal-room-script";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px";

/** The full investigation: three recordings, a finding, one log correction. */
export default function Investigation({ desk, archiveLabel, onLeave, onArchive, onDesktop }) {
  const [answer, setAnswer] = useState(null);
  const [recorded, setRecorded] = useState(false);
  const unlocked = EVIDENCE.every((item) => desk.heard[item.id]);

  const replay = () => {
    desk.resetInvestigation();
    setAnswer(null);
    setRecorded(false);
  };
  const hear = (id) => {
    document.getElementById(`evidence-${id}`)?.scrollIntoView({ block: "nearest" });
    desk.playClip(id);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-[1.125rem] leading-tight">Where did the piano on Channel Three come from?</h2>
        <p className="text-sm text-[var(--st-ink-soft)]">
          Play the three recordings in any order. Compare what you hear and read.
        </p>
      </div>
      <div className="grid gap-4 landscape:grid-cols-2 landscape:items-start">
        <EvidenceList desk={desk} />
        <div className="space-y-4">
          {recorded ? (
            <CompletedLog
              archiveLabel={archiveLabel}
              onReplay={replay}
              onArchive={onArchive}
              onDesktop={onDesktop}
            />
          ) : (
            <Findings
              unlocked={unlocked}
              answer={answer}
              onAnswer={setAnswer}
              onHear={hear}
              onRecord={() => setRecorded(true)}
            />
          )}
          {desk.notice ? (
            <p role="alert" className="text-xs">
              {desk.notice}
            </p>
          ) : null}
          <button type="button" onClick={onLeave} className={BTN}>
            Back to the receiver
          </button>
        </div>
      </div>
    </div>
  );
}