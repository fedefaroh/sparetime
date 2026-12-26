import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Choice from "@/components/sparetime/settings/Choice";
import { arrivalSound } from "@/lib/system-sounds";

const MOTION = [
  { value: null, label: "Follow this device", detail: "Uses your device’s own motion setting." },
  { value: false, label: "Full", detail: "Rain falls, and the window clears as you come in." },
  { value: true, label: "Reduced", detail: "The rain stands still, and everything opens at once." },
];

/** Settings > Sound and motion. Off here is off everywhere but Radio and Signal Room; the rest can also be quieted one by one. */
export default function SoundMotionSettings() {
  const { systemSounds, setSystemSounds } = usePreferences();
  const { reduceMotion, reduceMotionIsExplicit, setReduceMotion } = useSparetime();
  const chosen = reduceMotionIsExplicit ? reduceMotion : null;

  return (
    <>
      <fieldset className="space-y-2">
        <legend className="st-settings-legend">Sound</legend>
        <Choice
          label="Sounds"
          detail="Soft notes when you arrive, open and close, and the small sounds in games, Calculator and Clock. Radio and Signal Room have their own controls."
          checked={systemSounds}
          onChange={(event) => setSystemSounds(event.target.checked)}
        />
        <button type="button" disabled={!systemSounds} onClick={arrivalSound} className="st-hand st-button">
          Hear the arrival notes
        </button>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="st-settings-legend">Motion</legend>
        {MOTION.map(({ value, label, detail }) => (
          <Choice key={label} type="radio" name="motion" label={label} detail={detail} checked={chosen === value} onChange={() => setReduceMotion(value)} />
        ))}
      </fieldset>
    </>
  );
}
