import { useState } from "react";
import Post from "@/components/sparetime/bulletin/Post";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { useDesk } from "@/hooks/useBulletin";
import { FOR_GOOD, dayOf } from "@/lib/bulletin";
import { reasonLabel } from "@/lib/bulletin-rules";

const PAUSES = [[0, "Don’t pause them"], [1, "Pause them for a day"], [7, "Pause them for a week"], [30, "Pause them for a month"], [FOR_GOOD, "Pause them for good"]];
const WHAT = { pin: "A pin", answer: "An answer", page: "A page" };

/** One thing people have reported: what it is, why, and what to do about it. */
function Case({ one, now, onSettle, onPause }) {
  const [days, setDays] = useState(0);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const { kind, id, said, person, pin, reports, held, own, gone, pausedUntil } = one;
  const decide = async (down) => {
    setBusy(true);
    setProblem("");
    try {
      if (days && person) {
        const result = await onPause(person.handle, days);
        if (result.problem) throw new Error(result.problem);
      }
      await onSettle({ kind, id, down });
    } catch {
      setProblem("That didn’t go through. Try again in a moment.");
      setBusy(false);
    }
  };
  const reasons = [...new Set(reports.map(({ reason }) => reason))].map((reason) => [reason, reports.filter((report) => report.reason === reason).length]);
  const notes = reports.map(({ note }) => note).filter(Boolean);
  return (
    <li className="space-y-4 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface-2)] p-4">
      <div>
        <p className="text-[16px] font-semibold">{WHAT[kind]}{person ? ` by @${person.handle}` : " by someone who has left"}, reported by {reports.length === 1 ? "one person" : `${reports.length} people`}</p>
        {gone ? <p className="mt-1 text-[15px]">They’ve already taken it down themself. These are the words as they were reported.</p> : null}
        {held ? <p className="mt-1 text-[15px]">Enough people reported it that nobody else can see it until you decide.</p> : null}
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-[15px]">{reasons.map(([reason, count]) => <li key={reason}>{reasonLabel(reason)}{count > 1 ? ` (${count})` : ""}</li>)}</ul>
        {notes.map((note, index) => <p key={index} className="mt-2 break-words border-l border-[var(--st-border-strong)] pl-3 text-[15px]">“{note}”</p>)}
      </div>
      {pin ? <Post post={pin} now={now} dated /> : <blockquote className="whitespace-pre-wrap break-words rounded-[2px] border border-[var(--st-border-strong)] bg-[var(--st-surface)] p-3 text-[16px] leading-relaxed">{said || "There were no words in it."}</blockquote>}
      {person && !own ? (
        <label className="block space-y-1.5 text-[15px]">
          <span className="block font-semibold">And @{person.handle}?</span>
          <select value={days} disabled={busy} onChange={(event) => setDays(Number(event.target.value))} className="st-hand min-h-[var(--st-touch)] w-full max-w-[20rem] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-[16px]">
            {PAUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {days === FOR_GOOD ? <span className="block text-sm">Everything they’ve put up disappears for everyone else. You can undo it below.</span> : pausedUntil ? <span className="block text-sm">They’re already paused.</span> : null}
        </label>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {gone || !person ? <button type="button" disabled={busy} onClick={() => decide(true)} className="st-hand st-button st-button-primary">Done</button> : (
          <>
            <button type="button" disabled={busy} onClick={() => decide(true)} className="st-hand st-button st-button-primary">{kind === "page" ? "Clear the page" : "Take it down"}</button>
            <button type="button" disabled={busy} onClick={() => decide(false)} className="st-hand st-button">Leave it up</button>
          </>
        )}
      </div>
      <p role="alert" className="text-[15px] empty:hidden">{problem}</p>
    </li>
  );
}

/** The owner's desk: what needs a decision, and who is paused. */
export default function Desk({ now, onSettle, onPause }) {
  const query = useDesk();
  const [failed, setFailed] = useState(false);
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Clearing the desk…</p>;
  if (query.isError && !query.data) return <Trouble busy={query.isFetching} onRetry={() => query.refetch()} />;
  const { cases, paused } = query.data;
  const letBack = async (handle) => {
    setFailed(false);
    await onPause(handle, 0).catch(() => setFailed(true));
  };
  return (
    <div className="space-y-8">
      <section aria-labelledby="desk-title" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="desk-title" className="font-display text-[1.375rem] leading-tight">Your desk</h3>
            <p className="mt-1 text-[15px] leading-snug text-[var(--st-ink-soft)]">Only you see this. You aren’t shown who reported what, so nobody has to worry about saying so.</p>
          </div>
          <button type="button" disabled={query.isFetching} onClick={() => query.refetch()} className="st-hand st-button st-button-quiet">{query.isRefetching ? "Checking…" : "Check again"}</button>
        </div>
        {cases.length ? <ul className="space-y-5">{cases.map((one) => <Case key={`${one.kind} ${one.id}`} one={one} now={now} onSettle={onSettle} onPause={onPause} />)}</ul> : <p className="py-4 text-[16px]">Nothing needs you. All quiet.</p>}
      </section>
      {paused.length ? (
        <section aria-labelledby="paused-title">
          <h3 id="paused-title" className="mb-3 text-[16px] font-semibold">Paused</h3>
          <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
            {paused.map(({ handle, until }) => (
              <li key={handle} className="flex items-center justify-between gap-3 py-3 text-[15px]">
                <p className="min-w-0 break-words"><span className="font-semibold">@{handle}</span>, {until === FOR_GOOD ? "for good" : `until ${dayOf(until, now, true)}`}</p>
                <button type="button" aria-label={`Let @${handle} back`} onClick={() => letBack(handle)} className="st-hand st-button shrink-0">Let them back</button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {failed ? <p role="alert" className="text-[15px]">That didn’t go through. Try again in a moment.</p> : null}
    </div>
  );
}
