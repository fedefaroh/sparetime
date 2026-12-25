import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import AppearanceSettings from "@/components/sparetime/settings/AppearanceSettings";
import ProgramOrderSettings from "@/components/sparetime/settings/ProgramOrderSettings";
import SoundMotionSettings from "@/components/sparetime/settings/SoundMotionSettings";
import PointerSettings from "@/components/sparetime/settings/PointerSettings";
import { useCloseProgram } from "@/hooks/useCloseProgram";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/**
 * Settings, saved in this browser: Appearance, sound and motion, Program Library order, then the
 * cursor and pointer trail. The window body scrolls when the content is taller
 * than the Pocket workspace.
 */
export default function SettingsProgram() {
  const closeProgram = useCloseProgram();
  const { saveFailed, restoreDefaults } = usePreferences();

  return (
    <ProgramWindow title="Settings" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[32rem] space-y-6">
        <AppearanceSettings />
        <div className="border-t border-[var(--st-line)] pt-5">
          <SoundMotionSettings />
        </div>
        <div className="border-t border-[var(--st-line)] pt-5">
          <ProgramOrderSettings />
        </div>
        <div className="space-y-6 border-t border-[var(--st-line)] pt-5">
          <PointerSettings />
          {/* Restores the cursor and pointer trail only, as before. */}
          <button type="button" onClick={restoreDefaults} className={BTN}>
            Restore defaults
          </button>
        </div>

        <div className="border-t border-[var(--st-line)] pt-4">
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