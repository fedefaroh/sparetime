import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import CaseLog, { CorrectedEntry } from "@/components/sparetime/signalroom/CaseLog";
import CompletedLog from "@/components/sparetime/signalroom/CompletedLog";
import DeskScene from "@/components/sparetime/signalroom/DeskScene";
import EvidenceList from "@/components/sparetime/signalroom/EvidenceList";
import Findings from "@/components/sparetime/signalroom/Findings";
import { useAuth } from "@/lib/AuthContext";
import { answerFinding, getInvestigation } from "@/lib/investigation-fns";
import { clearChannelThreeMix } from "@/lib/line-mix";

const PIANO = ["studio", "line", "tonight"]; // recordings with the piano in them

/** The full investigation: four pages of the station log to correct. Content comes from the server, page by page. */
export default function Investigation({ desk, archiveLabel, onLeave, onArchive, onDesktop }) {
  const { user } = useAuth();
  const account = user?.id ?? null;
  const query = useQuery({
    queryKey: ["investigation", account, desk.answers],
    queryFn: () => getInvestigation({ data: { answers: desk.answers } }),
    enabled: Boolean(user),
    gcTime: 0,
    staleTime: 30 * 60 * 1000,
    retry: false,
    // Keep this account's page on screen while the next one loads.
    placeholderData: (before, from) => (from?.queryKey[1] === account ? before : undefined),
  });
  const [chosen, setChosen] = useState(null); // a page picked by hand, or null for the furthest one
  const [verdict, setVerdict] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const data = query.data;

  useEffect(() => () => clearChannelThreeMix(), []);

  const back = <button type="button" onClick={onLeave} className="st-hand st-button">Back to the receiver</button>;
  if (!user) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-[15px]">The investigation opens only on a signed-in account that owns Signal Room.</p>
        {back}
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-[15px]">The investigation could not be loaded.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => query.refetch()} disabled={query.isFetching} className="st-hand st-button">Try again</button>
          {back}
        </div>
      </div>
    );
  }
  if (!data) return <p role="status" className="text-[15px]">Loading the investigation...</p>;

  const { pages, total, ending } = data;
  const finished = Boolean(ending) && chosen === null;
  const current = Math.min(chosen ?? pages.length - 1, pages.length - 1);
  const page = pages[current];
  const solved = pages.filter((one) => one.solved).length;
  const earlier = pages.slice(0, current).flatMap((one) => one.evidence);

  const open = (index) => {
    desk.stop();
    setChosen(index);
    setVerdict(null);
    setError("");
  };
  const enter = async (id, proof) => {
    setBusy(true);
    setError("");
    try {
      const result = await answerFinding({ data: { page: page.id, id, proof } });
      setVerdict(result);
      if (result.correct) {
        setChosen(current); // stay to read the correction
        desk.saveAnswer(page.id, id, proof);
      }
    } catch {
      setError("That could not be checked. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const restart = () => {
    desk.resetInvestigation();
    setChosen(null);
    setVerdict(null);
  };

  const scene = (
    <DeskScene
      desk={desk}
      piano={PIANO.includes(desk.clip)}
      ringing={desk.clip === "bell"}
      cords={solved > 1}
      turned={Boolean(ending)}
      night={finished}
      entries={3 + solved}
      minutes={finished ? 1319 : 723}
    />
  );
  const problem = error || desk.notice;

  return (
    <div className="space-y-4">
      <CaseLog pages={pages} total={total} current={finished ? -1 : current} onOpen={open} />
      {finished ? (
        <>
          <div className="mx-auto max-w-[36rem]">{scene}</div>
          <CompletedLog desk={desk} pages={pages} ending={ending} archiveLabel={archiveLabel} onReplay={restart} onArchive={onArchive} onDesktop={onDesktop} />
        </>
      ) : (
        <div className="grid gap-4 window-wide:grid-cols-2 window-wide:grid-rows-[auto_1fr] window-wide:items-start">
          <div className="space-y-4">
            {scene}
            <div className="space-y-1">
              <h3 className="font-display text-[1.375rem] leading-tight">{page.question}</h3>
              <p className="text-[15px] text-[var(--st-ink-soft)]">The log says: {page.original}</p>
            </div>
          </div>
          <div className="space-y-4 window-wide:row-span-2">
            <EvidenceList key={page.id} desk={desk} evidence={page.evidence} />
            {earlier.length ? (
              <details className="rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
                <summary className="st-hand text-[15px] font-semibold">Evidence from earlier pages</summary>
                <div className="mt-3"><EvidenceList desk={desk} evidence={earlier} /></div>
              </details>
            ) : null}
          </div>
          <div>
            {page.solved ? (
              <section aria-label="Correction" className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
                {verdict ? <p role="status" className="text-[15px] leading-relaxed">{verdict.feedback}</p> : null}
                <CorrectedEntry page={page} />
                <button type="button" onClick={() => open(current + 1 < pages.length ? current + 1 : null)} className="st-hand st-button st-button-primary w-full">
                  {current + 1 < total ? "Next page" : "Close the log"}
                </button>
              </section>
            ) : (
              <Findings
                key={page.id}
                unlocked={page.evidence.every((item) => desk.heard[item.id])}
                findings={page.findings}
                evidence={[...page.evidence, ...earlier]}
                verdict={verdict}
                busy={busy || query.isFetching}
                onEnter={enter}
                onChange={() => setVerdict(null)}
              />
            )}
          </div>
        </div>
      )}
      {problem ? <p role="alert" className="text-sm">{problem}</p> : null}
      {back}
    </div>
  );
}
