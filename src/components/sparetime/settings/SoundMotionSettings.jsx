import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Choice from "@/components/sparetime/settings/Choice";
import { SOUND_KINDS, VOLUMES } from "@/lib/sound-settings";
import { arrivalSound } from "@/lib/system-sounds";

const MOTION = [
  { value: null, label: "Follow this device", detail: "Uses your device’s own motion setting." },
  { value: false, label: "Full", detail: "Rain falls, and the window clears as you come in." },
  { value: true, label: "Reduced", detail: "The rain stands still, and everything opens at once." },
];

/** Settings > Sound and motion: the one place to choose what is heard. Radio and Signal Room keep their own volume. */
export default function SoundMotionSettings() {
  const { systemSounds, setSystemSounds, soundChoices, setSoundChoice } = usePreferences();
  const { reduceMotion, reduceMotionIsExplicit, setReduceMotion } = useSparetime();
  const chosen = reduceMotionIsExplicit ? reduceMotion : null;

  return (
    <>
      <fieldset className="space-y-2">
        <legend className="st-settings-legend">Sound</legend>
        <Choice label="Sound" detail="Everything below, on or off together." checked={systemSounds} onChange={(event) => setSystemSounds(event.target.checked)} />
      </fieldset>
      <fieldset disabled={!systemSounds} className="space-y-2 disabled:opacity-50">
        <legend className="st-settings-legend">Sounds for</legend>
        {SOUND_KINDS.map(({ id, label, detail }) => (
          <Choice key={id} label={label} detail={detail} checked={soundChoices[id]} onChange={(event) => setSoundChoice({ [id]: event.target.checked })} />
        ))}
      </fieldset>
      <fieldset disabled={!systemSounds} className="space-y-2 disabled:opacity-50">
        <legend className="st-settings-legend">Volume</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(VOLUMES).map(([id, { label }]) => (
            <Choice key={id} type="radio" name="volume" label={label} checked={soundChoices.volume === id} onChange={() => setSoundChoice({ volume: id })} />
          ))}
        </div>
        <button type="button" disabled={!systemSounds || !soundChoices.system} onClick={arrivalSound} className="st-hand st-button">Hear the arrival notes</button>
        <p className="text-sm text-[var(--st-ink-soft)]">Radio and Signal Room have their own volume. Games go quieter while Radio plays.</p>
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
