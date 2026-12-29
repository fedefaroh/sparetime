import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { toggleRadio, useRadio } from "@/lib/playback";

/** A key on the dashboard for the radio, lit while it plays, or null until it's been used this session. */
export function useRadioKey() {
  const radio = useRadio();
  const { isInstalled } = useInstalledPrograms();
  if (!radio.used || !isInstalled("radio")) return null;
  return { id: "radio", label: `${radio.playing ? "Pause" : "Play"} radio, ${radio.station.name}`, words: "Radio", on: radio.playing, onClick: toggleRadio };
}
