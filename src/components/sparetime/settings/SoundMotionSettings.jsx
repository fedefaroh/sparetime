import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Choice from "@/components/sparetime/settings/Choice";
import Choices from "@/components/sparetime/settings/Choices";
import { SOUND_KINDS, VOLUMES } from "@/lib/sound-settings";
import { arrivalSound } from "@/lib/system-sounds";

const LEVELS = Object.entries(VOLUMES).map(([value, { label }]) => ({ value, label }));
const MOTION = [
  { value: null, label: "Device", detail: "Follows this device’s own setting." },
  { value: false, label: "Full", detail: "Rain falls, and things swing and settle." },
  { value: true, label: "Reduced", detail: "The rain stands still, and everything opens at once." },
];

/** Settings > Sound and motion: the one place to choose what is heard. Radio and Signal Room keep their own volume. */
export default function SoundMotionSettings() {
  const { systemSounds, setSystemSounds, soundChoices, setSoundChoice } = usePreferences();
  const { reduceMotion, reduceMotionIsExplicit, setReduceMotion } = useSparetime();
  const chosen = reduceMotionIsExplicit ? reduceMotion : null;

  return (
    <>
      <div>
        <fieldset>
          <legend className="st-settings-legend">Sound</legend>
          <Choice label="Sound" detail="Everything below, together." checked={systemSounds} onChange={(event) => setSystemSounds(event.target.checked)} />
        </fieldset>
        <fieldset disabled={!systemSounds} aria-label="Sounds for">
          {SOUND_KINDS.map(({ id, label, detail }) => (
            <Choice key={id} label={label} detail={detail} checked={soundChoices[id]} onChange={(event) => setSoundChoice({ [id]: event.target.checked })} />
          ))}
        </fieldset>
      </div>
      <div className="space-y-7">
        <div className="space-y-3">
          <Choices legend="Volume" name="volume" options={LEVELS} value={soundChoices.volume} onChange={(volume) => setSoundChoice({ volume })} disabled={!systemSounds} />
          <button type="button" disabled={!systemSounds || !soundChoices.system} onClick={arrivalSound} className="st-hand st-button">Hear the arrival notes</button>
          <p className="st-fine">Radio and Signal Room have their own volume. Games go quieter while Radio plays.</p>
        </div>
        <div className="space-y-2">
          <Choices legend="Motion" name="motion" options={MOTION} value={chosen} onChange={(value) => setReduceMotion(value)} />
          <p className="st-fine" aria-live="polite">{MOTION.find(({ value }) => value === chosen).detail}</p>
        </div>
      </div>
    </>
  );
}
