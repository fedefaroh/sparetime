import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import Choices from "@/components/sparetime/settings/Choices";

const OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Device" },
];

/** Settings > Appearance: Light, Dark or this device's own, applied at once. The lamp on the shelf shows which. */
export default function AppearanceSettings() {
  const { appearance, resolvedAppearance, setAppearance } = usePreferences();
  const says = {
    light: "The lamp is on. Programs are always light.",
    dark: "The lamp is off. Programs are always dark.",
    system: `Follows this device. Showing ${resolvedAppearance === "dark" ? "Dark" : "Light"} now.`,
  };

  return (
    <div className="space-y-2">
      <Choices legend="Light or dark" name="appearance" options={OPTIONS} value={appearance} onChange={setAppearance} />
      <p className="st-fine" aria-live="polite">{says[appearance]}</p>
    </div>
  );
}
