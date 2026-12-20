import { useEffect, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import ClipPlayer from "@/components/sparetime/video/ClipPlayer";
import ClipShelf from "@/components/sparetime/video/ClipShelf";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { SOURCES, releasePlayback } from "@/lib/playback";
import { VIDEO_CLIPS } from "@/lib/video-clips";

/** Video: a shelf of clips and one player. Closing the window stops playback. */
export default function VideoProgram() {
  const closeProgram = useCloseProgram();
  const [clipId, setClipId] = useState(null);
  const [lastId, setLastId] = useState(null);
  const clip = VIDEO_CLIPS.find((c) => c.id === clipId);

  // Closing the program resumes Radio promptly (if a clip had interrupted it).
  useEffect(() => () => releasePlayback(SOURCES.video), []);

  const back = () => {
    setLastId(clipId);
    setClipId(null);
  };

  return (
    <ProgramWindow title="Video" onClose={closeProgram}>
      {clip ? (
        <ClipPlayer key={clip.id} clip={clip} onBack={back} />
      ) : (
        <ClipShelf onSelect={setClipId} focusId={lastId} />
      )}
    </ProgramWindow>
  );
}