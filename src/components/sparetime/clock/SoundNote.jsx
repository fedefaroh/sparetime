import { useEffect, useState } from "react";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";

/** What has to be true for something to be heard, said only when it isn't. */
export default function SoundNote({ waiting }) {
  const { systemSounds, soundChoices } = usePreferences();
  const [pressed, setPressed] = useState(true);
  useEffect(() => {
    const look = () => setPressed(navigator.userActivation?.hasBeenActive ?? true);
    look();
    window.addEventListener("pointerup", look);
    window.addEventListener("keyup", look);
    return () => {
      window.removeEventListener("pointerup", look);
      window.removeEventListener("keyup", look);
    };
  }, []);
  const words = !systemSounds || !soundChoices.alarms
    ? "Alarm sounds are off in Settings, so you’ll see this but not hear it."
    : waiting && !pressed
      ? "Press anywhere once, so this browser lets it make a sound."
      : "";
  return words ? <p className="text-[15px]">{words}</p> : null;
}
