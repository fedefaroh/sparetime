import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { CURSORS, CURSOR_IDS } from "@/lib/cursors";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px";

/** Desktop settings: cursor choice and the pointer trail, saved in this browser. */
export default function SettingsProgram() {
  const closeProgram = useCloseProgram();
  const { cursor, trail, saveFailed, setCursor, setTrail, restoreDefaults } = usePreferences();
  const { reduceMotion } = useSparetime();

  return (
    <ProgramWindow title="Settings" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[32rem] space-y-6">
        <fieldset className="space-y-2">
          <legend className="mb-2 font-display text-[1rem]">Cursor</legend>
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
          <legend className="mb-2 font-display text-[1rem]">Pointer trail</legend>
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
                {reduceMotion
                  ? "Hidden while reduced motion is on."
                  : "Mouse and trackpad only. Touch screens never show it."}
              </span>
            </span>
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--st-line)] pt-4">
          <button type="button" onClick={restoreDefaults} className={BTN}>
            Restore defaults
          </button>
          {saveFailed ? (
            <p role="alert" className="text-xs text-[var(--st-ink)]">
              Couldn’t be saved in this browser. The change lasts until this page closes.
            </p>
          ) : (
            <p className="text-xs text-[var(--st-ink-soft)]">Saved in this browser only.</p>
          )}
        </div>
      </div>
    </ProgramWindow>
  );
}