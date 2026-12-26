import { useState } from "react";
import { findResident } from "@/lib/bulletin-residents";

/** Everyone this reader has blocked or hidden, and the way back. Only they can see it. */
export default function Blocks({ handles, onBlock }) {
  const [failed, setFailed] = useState(false);
  const undo = async (handle) => {
    setFailed(false);
    await onBlock(handle, false).catch(() => setFailed(true));
  };
  return (
    <section aria-labelledby="blocks-title" className="space-y-4">
      <div>
        <h3 id="blocks-title" className="font-display text-[1.375rem] leading-tight">Blocked and hidden</h3>
        <p className="mt-1 text-[15px] leading-snug text-[var(--st-ink-soft)]">Only you can see this list, and nobody on it is told.</p>
      </div>
      {handles.length ? (
        <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
          {handles.map((handle) => {
            const resident = findResident(handle);
            return (
              <li key={handle} className="flex items-center justify-between gap-3 py-3">
                <p className="min-w-0 break-words text-[16px]"><span className="font-semibold">{resident?.name ?? `@${handle}`}</span>{resident ? <span className="text-sm text-[var(--st-ink-soft)]"> · Resident</span> : null}</p>
                <button type="button" aria-label={`${resident ? "Bring back" : "Unblock"} ${resident?.name ?? `@${handle}`}`} onClick={() => undo(handle)} className="st-hand st-button shrink-0">{resident ? "Bring back" : "Unblock"}</button>
              </li>
            );
          })}
        </ul>
      ) : <p className="py-4 text-[15px]">Nobody. Under any pin, <strong className="font-semibold">More</strong> has a way to block or hide whoever wrote it.</p>}
      {failed ? <p role="alert" className="text-[15px]">That didn’t go through. Try again in a moment.</p> : null}
    </section>
  );
}
