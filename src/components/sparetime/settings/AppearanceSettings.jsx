import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import AppearancePreview from "@/components/sparetime/settings/AppearancePreview";

const OPTIONS = [
  { id: "light", label: "Light", detail: "Always the light gray appearance." },
  { id: "dark", label: "Dark", detail: "Always the charcoal dark appearance." },
  { id: "system", label: "System", detail: "Follows this device’s light or dark setting." },
];

/** Settings > Appearance: Light, Dark or System, applied at once. */
export default function AppearanceSettings() {
  const { appearance, resolvedAppearance, setAppearance } = usePreferences();

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-[16px] font-semibold">Appearance</legend>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
        {OPTIONS.map((option) => {
          const checked = appearance === option.id;
          return (
            <label
              key={option.id}
              className={`st-hand flex flex-col gap-2 rounded-[var(--st-radius)] border p-2 hover:bg-[var(--st-hover)] ${
                checked ? "border-[var(--st-ink)] bg-[var(--st-selected)]" : "border-[var(--st-line)]"
              }`}
            >
              <AppearancePreview kind={option.id} />
              <span className="flex min-h-[1.75rem] items-center gap-2">
                <input
                  type="radio"
                  name="appearance"
                  value={option.id}
                  checked={checked}
                  onChange={() => setAppearance(option.id)}
                  className="h-4 w-4 shrink-0 accent-[var(--st-ink)]"
                />
                <span className="text-sm font-semibold">{option.label}</span>
                {checked ? <span className="ml-auto text-xs text-[var(--st-ink-soft)]">Selected</span> : null}
              </span>
              <span className="text-xs leading-snug text-[var(--st-ink-soft)]">{option.detail}</span>
            </label>
          );
        })}
      </div>
      {appearance === "system" ? (
        <p className="text-xs text-[var(--st-ink-soft)]" aria-live="polite">
          Showing {resolvedAppearance === "dark" ? "Dark" : "Light"} to match this device.
        </p>
      ) : null}
    </fieldset>
  );
}