import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Choice from "@/components/sparetime/settings/Choice";
import { CURSORS, CURSOR_IDS } from "@/lib/cursors";

/** Settings > Appearance: the cursor and its trail. Not shown where there is only touch. */
export default function PointerSettings() {
  const { cursor, trail, setCursor, setTrail, restoreDefaults } = usePreferences();
  const { reduceMotion } = useSparetime();

  return (
    <div className="space-y-6 [@media(any-pointer:coarse)_and_(not_(any-pointer:fine))]:hidden">
      <fieldset className="space-y-2">
        <legend className="st-settings-legend">Cursor</legend>
        {CURSOR_IDS.map((id) => (
          <Choice
            key={id}
            type="radio"
            name="cursor"
            value={id}
            label={CURSORS[id].label}
            checked={cursor === id}
            onChange={() => setCursor(id)}
            picture={id === "system" ? null : <img src={CURSORS[id].image} alt="" width={32} height={32} className="h-7 w-7 [image-rendering:pixelated]" />}
          />
        ))}
        <Choice
          label="Show a short trail behind the pointer"
          detail={reduceMotion ? "Hidden while reduced motion is on." : null}
          checked={trail}
          onChange={(event) => setTrail(event.target.checked)}
        />
      </fieldset>
      {/* The cursor and its trail only. */}
      <button type="button" onClick={restoreDefaults} className="st-hand st-button">
        Restore the usual cursor
      </button>
    </div>
  );
}
