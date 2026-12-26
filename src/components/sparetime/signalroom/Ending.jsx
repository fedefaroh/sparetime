import { useState } from "react";
import ShareToBulletin from "@/components/sparetime/ShareToBulletin";
import PaperRows from "@/components/sparetime/signalroom/PaperRows";
import TapeButton from "@/components/sparetime/signalroom/TapeButton";
import { CASE, ENDING } from "@/lib/signal-case";
import { TAPES } from "@/lib/signal-tapes";

/** The report is filed: the log put right, the whole recording, and the other side of the card. */
export default function Ending({ desk, words, headingRef, onArchive }) {
  const [turned, setTurned] = useState(false);
  return (
    <section aria-labelledby="step-title" className="space-y-4">
      <h3 id="step-title" ref={headingRef} tabIndex={-1} className="font-display text-[1.375rem] leading-tight focus:outline-none">Report filed</h3>
      <p className="text-[15px] leading-relaxed">You found the missing noon. The station log now reads:</p>
      <div className="rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4"><PaperRows rows={ENDING.entry} /></div>
      <TapeButton desk={desk} id="whole" label="Hear the whole recording" words={words && TAPES.whole.words} primary />
      <p className="text-[15px] leading-relaxed">There is still a card taped under the desk lamp. It has something on the back.</p>
      {turned ? (
        <div className="space-y-4" role="status">
          <p className="rounded-[var(--st-radius)] border border-[var(--st-border-strong)] px-4 py-5 text-center font-display tracking-[0.08em]">{ENDING.card}</p>
          <p className="text-[15px] leading-relaxed">{ENDING.after}</p>
        </div>
      ) : <button type="button" onClick={() => setTurned(true)} className="st-hand st-button">Turn the card over</button>}
      {turned ? <TapeButton desk={desk} id="tonight" label="Listen to Studio B tonight" words={words && TAPES.tonight.words} /> : null}
      <div className="flex flex-wrap gap-2 border-t border-[var(--st-line)] pt-4">
        <button type="button" onClick={onArchive} className="st-hand st-button">Read The Third Channel</button>
        <ShareToBulletin from="signal-room" share={{ kind: "result", id: "signal-room", title: `Solved ${CASE.title}`, text: "" }} />
      </div>
      <p className="text-sm text-[var(--st-ink-soft)]">To play the case again, open Menu and reset Signal Room.</p>
    </section>
  );
}
