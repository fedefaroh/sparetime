import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { CURSORS, CURSOR_IDS } from "@/lib/cursors";

/** Settings > Cursor and Pointer trail (unchanged from earlier phases, moved here). */
export default function PointerSettings() {
  const { cursor, trail, setCursor, setTrail } = usePreferences();
  const { reduceMotion } = useSparetime();

  return (
    <>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-[16px] font-semibold">Cursor</legend>
        {CURSOR_IDS.map((id) => (
          <label key={id} className="flex min-h-[2.75rem] items-center gap-3 border border-[var(--st-line)] px-3">
            <input
              type="radio"
              name="cursor"
              value={id}
              checked={cursor === id}
              onChange={() => setCursor(id)}
              className="h-4 w-4 accent-[var(--st-ink)]"
            />
            <span className="flex-1 text-sm">
              {CURSORS[id].label}
              {id === "hand" ? <span className="text-[var(--st-ink-soft)]"> (default)</span> : null}
            </span>
            {id !== "system" ? (
              <img src={CURSORS[id].image} alt="" width={32} height={32} className="h-8 w-8 [image-rendering:pixelated]" />
            ) : null}
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-[16px] font-semibold">Pointer trail</legend>
        <label className="flex items-start gap-3 border border-[var(--st-line)] p-3">
          <input
            type="checkbox"
            checked={trail}
            onChange={(event) => setTrail(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--st-ink)]"
          />
          <span>
            <span className="block text-sm">Show a short trail behind the pointer</span>
            <span className="mt-1 block text-xs leading-snug text-[var(--st-ink-soft)]">
              {reduceMotion ? "Hidden while reduced motion is on." : "Mouse and trackpad only. Touch screens never show it."}
            </span>
          </span>
        </label>
      </fieldset>
    </>
  );
}