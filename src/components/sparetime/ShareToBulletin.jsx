import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { isProgramLaunchable } from "@/lib/availability";
import { keepDraft, readDraft } from "@/lib/bulletin-draft";

/** Takes something from `from` to a new post on Bulletin. Only there for someone who has Bulletin. */
export default function ShareToBulletin({ from, share, restore = {}, label = "Share on Bulletin" }) {
  const { isInstalled } = useInstalledPrograms();
  const openFrom = useOpenFrom(from);
  if (!isProgramLaunchable("bulletin") || !isInstalled("bulletin")) return null;
  const go = () => {
    keepDraft({ ...readDraft(), share });
    openFrom("bulletin", restore, { write: 1 });
  };
  return <button type="button" onClick={go} aria-label="Share on Bulletin" className="st-hand st-button">{label}</button>;
}
