import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { arrivalSound } from "@/lib/system-sounds";

function Choice({ label, detail, checked, onChange }) {
  return (
    <label className="flex min-h-[2.75rem] items-start gap-3 border border-[var(--st-line)] p-3">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--st-ink)]" />
      <span>
        <span className="block text-sm">{label}</span>
        <span className="mt-1 block text-xs leading-snug text-[var(--st-ink-soft)]">{detail}</span>
      </span>
    </label>
  );
}

/** Settings > Sound and motion. Sound here is Sparetime's own; programs keep their own controls. */
export default function SoundMotionSettings() {
  const { systemSounds, setSystemSounds } = usePreferences();
  const { reduceMotion, reduceMotionIsExplicit, setReduceMotion } = useSparetime();

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-[16px] font-semibold">Sound and motion</legend>
      <Choice label="System sounds" detail="A few soft notes when you arrive, open and close." checked={systemSounds} onChange={setSystemSounds} />
      <button type="button" disabled={!systemSounds} onClick={arrivalSound} className="st-hand st-button">
        Hear the arrival notes
      </button>
      <Choice
        label="Reduce motion"
        detail={reduceMotionIsExplicit ? "The rain stands still, and everything opens at once." : "Following your device’s own setting."}
        checked={reduceMotion}
        onChange={setReduceMotion}
      />
    </fieldset>
  );
}
