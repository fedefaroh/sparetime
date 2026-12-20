import { CHANNELS } from "@/lib/signal-room-script";

const BASE =
  "st-hand flex min-h-[2.75rem] flex-col items-center justify-center border border-[var(--st-ink)] px-2 py-1 text-center text-sm active:translate-y-px";
const ON = "bg-[var(--st-ink)] text-[var(--st-surface)]";
const OFF = "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]";

function outputLabel(speaker, headphones) {
  if (speaker && headphones) return "Desk speaker and Headphones";
  if (speaker) return "Desk speaker";
  if (headphones) return "Headphones";
  return "No output";
}

/** The operator's desk: three channels, two output switches, Play/Stop, status. */
export default function DeskPanel({ desk }) {
  const channel = CHANNELS.find((c) => c.id === desk.channel);
  return (
    <section aria-label="Operator's desk" className="space-y-3 border border-[var(--st-ink)] p-3">
      <div role="group" aria-label="Channel" className="grid grid-cols-3 gap-2">
        {CHANNELS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={desk.channel === c.id}
            onClick={() => desk.setChannel(c.id)}
            className={`${BASE} ${desk.channel === c.id ? ON : OFF}`}
          >
            <span>{c.name}</span>
            <span className="text-[10px] opacity-80">{c.tag}</span>
          </button>
        ))}
      </div>

      <div role="group" aria-label="Output" className="grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={desk.speaker}
          onClick={desk.toggleSpeaker}
          className={`${BASE} ${desk.speaker ? ON : OFF}`}
        >
          <span>Desk speaker</span>
          <span className="text-[10px] opacity-80">{desk.speaker ? "On" : "Off"}</span>
        </button>
        <button
          type="button"
          aria-pressed={desk.headphones}
          onClick={desk.toggleHeadphones}
          className={`${BASE} ${desk.headphones ? ON : OFF}`}
        >
          <span>Headphones</span>
          <span className="text-[10px] opacity-80">Monitoring {desk.headphones ? "on" : "off"}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={desk.togglePlay}
        className="st-hand inline-flex min-h-[3rem] w-full items-center justify-center border border-[var(--st-ink)] bg-[var(--st-ink)] px-4 text-sm text-[var(--st-surface)] active:translate-y-px"
      >
        {desk.playing ? "Stop" : "Play"}
      </button>

      <p role="status" aria-live="polite" className="text-xs leading-relaxed">
        {channel.name} selected. Output: {outputLabel(desk.speaker, desk.headphones)}.{" "}
        {desk.playing ? "Playing." : "Stopped."}
      </p>
      {desk.notice ? (
        <p role="alert" className="text-xs">
          {desk.notice}
        </p>
      ) : null}
    </section>
  );
}