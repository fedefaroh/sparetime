import { usePreferences } from "@/components/sparetime/PreferencesProvider";

/** A program's own sound switch. With sound off in Settings there is nothing here to switch. */
export default function SoundSwitch({ on, onChange, className = "" }) {
  const { systemSounds } = usePreferences();
  if (!systemSounds) return <p className="flex min-h-[var(--st-touch)] items-center text-[15px] text-[var(--st-ink-soft)]">Sound is off in Settings</p>;
  return <button type="button" onClick={() => onChange(!on)} className={`st-hand st-button st-button-quiet ${className}`}>{on ? "Turn sound off" : "Turn sound on"}</button>;
}
