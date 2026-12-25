import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Choice from "@/components/sparetime/settings/Choice";
import { arrivalSound } from "@/lib/system-sounds";

const MOTION = [
  { value: null, label: "Follow this device", detail: "Uses your device’s own motion setting." },
  { value: false, label: "Full", detail: "Rain falls, and the window clears as you come in." },
  { value: true, label: "Reduced", detail: "The rain stands still, and everything opens at once." },
];

/** Settings > Sound and motion. Sound here is Sparetime's own; programs keep their own controls. */
export default function SoundMotionSettings() {
  const { systemSounds, setSystemSounds } = usePreferences();
  const { reduceMotion, reduceMotionIsExplicit, setReduceMotion } = useSparetime();
  const chosen = reduceMotionIsExplicit ? reduceMotion : null;

  return (
    <>
      <fieldset className="space-y-2">
        <legend className="st-settings-legend">Sound</legend>
        <Choice
          label="System sounds"
          detail="A few soft notes when you arrive, open and close. Programs have their own sound controls."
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
