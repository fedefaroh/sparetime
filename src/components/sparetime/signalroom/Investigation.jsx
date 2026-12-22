import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import CompletedLog from "@/components/sparetime/signalroom/CompletedLog";
import EvidenceList from "@/components/sparetime/signalroom/EvidenceList";
import Findings from "@/components/sparetime/signalroom/Findings";
import { useAuth } from "@/lib/AuthContext";
import { answerFinding, getInvestigation } from "@/lib/investigation-fns";
import { clearChannelThreeMix } from "@/lib/line-mix";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/** The full investigation: three recordings, a finding, one log correction. Content comes from the server. */
export default function Investigation({ desk, archiveLabel, onLeave, onArchive, onDesktop }) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["investigation", user?.id ?? null],
    queryFn: () => getInvestigation(),
    enabled: Boolean(user),
    gcTime: 0,
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
  const [answer, setAnswer] = useState(null);
  const [verdict, setVerdict] = useState(null);
  const [correction, setCorrection] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const data = query.data;

  useEffect(() => () => clearChannelThreeMix(), []);

  if (user && query.isError) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm">The investigation could not be loaded.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => query.refetch()} disabled={query.isFetching} className={BTN}>Try again</button>
          <button type="button" onClick={onLeave} className={BTN}>Back to the receiver</button>
        </div>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm">The investigation opens only on a signed-in account that owns Signal Room.</p>
        <button type="button" onClick={onLeave} className={BTN}>Back to the receiver</button>
      </div>
    );
  }
  if (!data) return <p role="status" className="text-sm">Loading the investigation...</p>;

  const unlocked = data.evidence.every((item) => desk.heard[item.id]);
  const judge = async (id, record) => {
    setBusy(true);
    setError("");
    try {
      return await answerFinding({ data: { id, record } });
    } catch {
      setError("That could not be checked. Try again.");
      return null;
    } finally {
      setBusy(false);
    }
  };
  const choose = async (id) => {
    setAnswer(id);
    setVerdict(null);
    setVerdict(await judge(id, false));
  };
  const record = async () => {
    const result = await judge(answer, true);
    if (result?.correction) setCorrection(result.correction);
  };
  const replay = () => {
    desk.resetInvestigation();
    setAnswer(null);
    setVerdict(null);
    setCorrection(null);
  };
  const hear = (id) => {
    document.getElementById(`evidence-${id}`)?.scrollIntoView({ block: "nearest" });
    desk.playClip(id, data.evidence.find((e) => e.id === id).steps);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-[1.125rem] leading-tight">Where did the piano on Channel Three come from?</h2>
        <p className="text-sm text-[var(--st-ink-soft)]">
          Play the three recordings in any order. Compare what you hear and read.
        </p>
      </div>
      <div className="grid gap-4 window-wide:grid-cols-2 window-wide:items-start">
        <EvidenceList desk={desk} evidence={data.evidence} />
        <div className="space-y-4">
          {correction ? (
            <CompletedLog correction={correction} archiveLabel={archiveLabel} onReplay={replay} onArchive={onArchive} onDesktop={onDesktop} />
          ) : (
            <Findings
              unlocked={unlocked}
              findings={data.findings}
              answer={answer}
              verdict={verdict}
              busy={busy}
              onAnswer={choose}
              onHear={hear}
              onRecord={record}
            />
          )}
          {error || desk.notice ? (
            <p role="alert" className="text-xs">
              {error || desk.notice}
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