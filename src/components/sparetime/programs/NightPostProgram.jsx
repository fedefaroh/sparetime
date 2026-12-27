import { useRef, useState, useSyncExternalStore } from "react";
import Nights from "@/components/sparetime/night-post/Nights";
import Shift from "@/components/sparetime/night-post/Shift";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { findNight } from "@/lib/night-post";
import { NIGHT_POST_KEY, parsePost } from "@/lib/night-post-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};

/**
 * Night Post: ten nights sorting smudged letters for the valley's thirty houses. The letters are in
 * night-post-letters.js, the people in night-post-people.js and the rules in night-post.js. The
 * server can't know what is saved, so the window fills in on the device.
 */
export default function NightPostProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return (
    <ProgramWindow title="Night Post" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="64rem">
      {onDevice ? <NightPost bodyRef={bodyRef} /> : <div />}
    </ProgramWindow>
  );
}

function NightPost({ bodyRef }) {
  const [post, setPost] = useState(() => parsePost(readStoredString(NIGHT_POST_KEY)));
  const [open, setOpen] = useState(null);
  const [saved, setSaved] = useState(true);
  const keep = (next) => {
    setPost(next);
    setSaved(writeStoredString(NIGHT_POST_KEY, JSON.stringify(next)));
  };
  const go = (id) => {
    setOpen(id);
    bodyRef.current?.scrollTo({ top: 0 });
  };
  const night = findNight(open);
  return (
    <div className="st-night-post mx-auto w-full max-w-[60rem] space-y-4">
      {saved ? null : <p role="status" className="text-[15px]">This device isn’t saving, so this lasts only until you leave.</p>}
      {night ? <Shift key={night.id} night={night} post={post} onKeep={keep} onOpen={go} onBack={() => go(null)} /> : <Nights post={post} onOpen={go} />}
    </div>
  );
}
