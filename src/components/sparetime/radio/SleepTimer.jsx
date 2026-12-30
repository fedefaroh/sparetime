import Cut from "@/components/sparetime/home/Cut";
import { setSleep } from "@/lib/playback";
import { SLEEP_CHOICES } from "@/lib/radio-stations";

/** Off, or how many minutes until Radio fades away. The glass names the time it stops; nothing counts down. */
export default function SleepTimer({ minutes, style }) {
  return (
    <div role="group" aria-label="Sleep timer" className="st-set-sleep" style={style}>
      <div className="st-bench-keys" data-fill>
        {[null, ...SLEEP_CHOICES].map((choice) => (
          <button key={choice ?? 0} type="button" aria-pressed={(minutes ?? null) === choice} aria-label={choice ? `${choice} minutes` : "Off"} onClick={() => setSleep(choice)} className="st-hand st-button">{choice ?? "Off"}</button>
        ))}
      </div>
      <span aria-hidden="true"><Cut>Sleep, in minutes</Cut></span>
    </div>
  );
}
