import TapeClock from "@/components/sparetime/signalroom/TapeClock";
import { CHANNELS } from "@/lib/signal-room-script";

const BASE = "st-hand st-button min-h-[3.25rem] flex-col gap-0 whitespace-normal px-2 py-1.5 text-center leading-tight";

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
    <section aria-label="Operator's desk" className="space-y-3">
      <div role="group" aria-label="Channel" className="grid grid-cols-3 gap-2">
        {CHANNELS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={desk.channel === c.id}
            onClick={() => desk.setChannel(c.id)}
            className={`${BASE} ${desk.channel === c.id ? "st-on" : ""}`}
          >
            <span>{c.name}</span>
            <span className="text-sm font-normal">{c.tag}</span>
          </button>
        ))}
      </div>

      <div role="group" aria-label="Output" className="grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={desk.speaker}
          onClick={desk.toggleSpeaker}
          className={`${BASE} ${desk.speaker ? "st-on" : ""}`}
        >
          <span>Desk speaker</span>
          <span className="text-sm font-normal">{desk.speaker ? "On" : "Off"}</span>
        </button>
        <button
          type="button"
          aria-pressed={desk.headphones}
          onClick={desk.toggleHeadphones}
          className={`${BASE} ${desk.headphones ? "st-on" : ""}`}
        >
          <span>Headphones</span>
          <span className="text-sm font-normal">Monitoring {desk.headphones ? "on" : "off"}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={desk.togglePlay}
        className="st-hand st-button st-button-primary w-full"
      >
        {desk.playing ? "Stop" : "Play"}
      </button>

      <TapeClock position={desk.position} reach={desk.reach} onWind={desk.windTo} />

      <p role="status" aria-live="polite" className="text-sm leading-relaxed text-[var(--st-ink-soft)]">
        {channel.name} selected. Output: {outputLabel(desk.speaker, desk.headphones)}.{" "}
        {desk.playing ? "Playing." : "Stopped."}
      </p>
      {desk.notice ? (
        <p role="alert" className="text-sm">
          {desk.notice}
        </p>
      ) : null}
    </section>
  );
}
