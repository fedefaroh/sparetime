import Lines from "@/components/sparetime/signalroom/Lines";
import { LINES, TRANSCRIPT_ORDER } from "@/lib/signal-room-script";

/** Transcript for the selected channel: a line appears once its audio begins, and is kept. */
export default function Transcript({ channel, revealed }) {
  const lines = TRANSCRIPT_ORDER[channel].filter((id) => revealed[id]).map((id) => LINES[id]);
  return (
    <section aria-labelledby="signal-transcript" className="space-y-2">
      <h3 id="signal-transcript" className="text-sm font-semibold">Transcript</h3>
      <Lines lines={lines} empty="Press Play. The transcript appears here as the excerpt plays." />
    </section>
  );
}
