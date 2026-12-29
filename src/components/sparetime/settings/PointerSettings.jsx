import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Choice from "@/components/sparetime/settings/Choice";
import Choices from "@/components/sparetime/settings/Choices";
import { CURSORS, CURSOR_IDS } from "@/lib/cursors";

const OPTIONS = CURSOR_IDS.map((id) => ({ value: id, label: id === "system" ? "Device" : CURSORS[id].label, picture: id === "system" ? null : CURSORS[id].image }));

/** Settings > Appearance: the cursor and its trail. Not shown where there is only touch. */
export default function PointerSettings() {
  const { cursor, trail, setCursor, setTrail, restoreDefaults } = usePreferences();
  const { reduceMotion } = useSparetime();

  return (
    <div className="space-y-3 [@media(any-pointer:coarse)_and_(not_(any-pointer:fine))]:hidden">
      <Choices legend="Pointer" name="cursor" options={OPTIONS} value={cursor} onChange={setCursor} />
      <p className="st-fine" aria-live="polite">{CURSORS[cursor].label}</p>
      <Choice
        label="A short trail"
        detail={reduceMotion ? "Hidden while reduced motion is on." : "It follows the pointer."}
        checked={trail}
        onChange={(event) => setTrail(event.target.checked)}
      />
      {/* The cursor and its trail only. */}
      <button type="button" onClick={restoreDefaults} className="st-hand st-button">
        Restore the usual cursor
      </button>
    </div>
  );
}
