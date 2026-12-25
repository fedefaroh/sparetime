import { useEffect, useRef } from "react";
import { CHANNELS, CUES, LINES, clockTime } from "@/lib/signal-room-script";

/** What has been heard on a channel, in order, with one row for each run of moments that went by unheard. */
function rowsOf(cues, revealed, reach) {
  const rows = [];
  for (const cue of cues) {
    if (revealed[cue.id]) rows.push({ ...cue, missed: 0 });
    else if (cue.at < reach) {
      const last = rows.at(-1);
      if (last?.missed) last.missed += 1;
      else rows.push({ id: cue.id, at: cue.at, missed: 1 });
    }
  }
  return rows;
}

/** The selected channel's transcript. A line appears as it is heard, and is kept. Any time winds the tape there. */
export default function Transcript({ channel, revealed, position, reach, playing, onWind }) {
  const listRef = useRef(null);
  const cues = CUES[channel];
  const rows = rowsOf(cues, revealed, reach);
  const count = cues.filter(({ id }) => revealed[id]).length;
  const now = rows.findLast((row) => !row.missed && row.at <= position)?.id;
  const spoken = playing && now ? LINES[now] : null;

  // Keep the line being heard in sight, without moving the page.
  useEffect(() => {
    const list = listRef.current;
    const row = now && list?.querySelector(`[data-line="${now}"]`);
    if (row) list.scrollTop = row.offsetTop - list.clientHeight / 2;
  }, [now, channel]);

  return (
    <section aria-labelledby="signal-transcript" className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="signal-transcript" className="text-sm font-semibold">{CHANNELS[channel - 1].name}: transcript</h3>
        <p className="text-sm tabular-nums text-[var(--st-ink-soft)]">Heard {count} of {cues.length}</p>
      </div>
      <p aria-live="polite" className="sr-only">{spoken ? `${spoken.who ? `${spoken.who}: ` : ""}${spoken.text}` : ""}</p>
      {channel === 3 && revealed["three-hiss"] && count === 0 ? <p className="text-[15px]">{LINES["three-hiss"].text}</p> : null}
      {rows.length === 0 ? (
        <p className="text-[15px] text-[var(--st-ink-soft)]">Press Play. The transcript fills in as you listen.</p>
      ) : (
        <ol ref={listRef} className="relative max-h-[22rem] overflow-y-auto rounded-[var(--st-radius)] border border-[var(--st-border-strong)] py-1">
          {rows.map((row) => (
            <li key={row.id} data-line={row.id} aria-current={row.id === now ? "true" : undefined} className={`flex items-start gap-1 px-1 ${row.id === now ? "bg-[var(--st-selected)] text-[var(--st-selected-text)]" : ""}`}>
              <button type="button" aria-label={`Wind to ${clockTime(row.at, true)}`} onClick={() => onWind(row.at - 1)} className="st-hand st-button st-button-quiet shrink-0 text-sm font-normal tabular-nums">
                {clockTime(row.at, true)}
              </button>
              <p className={`py-1.5 pr-2 text-[15px] leading-relaxed ${row.missed ? "text-[var(--st-ink-soft)]" : ""}`}>
                {row.missed ? `${row.missed === 1 ? "Something" : `${row.missed} things`} went by here.` : (
                  <>
                    {row.who ? <strong>{row.who}: </strong> : null}
                    {row.text}
                  </>
                )}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
