import { useEffect, useState } from "react";
import Field from "@/components/sparetime/bulletin/Field";
import { HouseRules } from "@/components/sparetime/bulletin/Rules";
import Masthead from "@/components/sparetime/bulletin/Masthead";
import PictureChoice from "@/components/sparetime/bulletin/PictureChoice";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { HANDLE_MAX, HANDLE_MIN, readHandle } from "@/lib/bulletin";
import { checkHandle, joinBulletin } from "@/lib/bulletin-fns";
import { FIRST_PICTURE } from "@/lib/bulletin-pictures";
import { YOUNGEST } from "@/lib/bulletin-rules";
import { NAME_LENGTH } from "@/lib/person";

const PAUSE = 600; // ms

/** The first visit: a handle that is only yours, a name and a picture. */
export default function Join({ onJoined }) {
  const { name: homeName } = usePreferences();
  const [handle, setHandle] = useState("");
  const [name, setName] = useState(null); // null until typed: the name from Settings shows
  const [picture, setPicture] = useState(FIRST_PICTURE);
  const [answer, setAnswer] = useState({}); // what was said about the handle: { problem } or { free }
  const [agreed, setAgreed] = useState(false);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // Answers a moment after the typing stops.
  useEffect(() => {
    if (!handle.trim()) return undefined;
    let current = true;
    const timer = setTimeout(async () => {
      const { problem } = readHandle(handle);
      const result = problem ? { problem } : await checkHandle({ data: { handle } }).catch(() => ({}));
      if (current) setAnswer(result.problem ? { problem: result.problem } : result.handle ? { free: result.handle } : {});
    }, PAUSE);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [handle]);
  const submit = async (event) => {
    event.preventDefault();
    const { problem } = readHandle(handle);
    if (problem) return setAnswer({ problem });
    setBusy(true);
    setFailed(false);
    try {
      const result = await joinBulletin({ data: { handle, name: name ?? homeName, picture, agreed } });
      if (result.profile) return onJoined(result.profile);
      if (agreed) setAnswer({ problem: result.problem });
      else setProblem(result.problem);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-[30rem] space-y-5">
      <Masthead>Your first time here. Choose who you’ll be.</Masthead>
      <Field
        id="bulletin-handle"
        label="Handle"
        value={handle}
        maxLength={HANDLE_MAX + 1}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="@"
        required
        problem={answer.problem}
        note={answer.free ? `@${answer.free} is free.` : `Only yours, and it can’t be changed later. ${HANDLE_MIN} to ${HANDLE_MAX} letters, numbers or underscores.`}
        onChange={(event) => {
          setHandle(event.target.value);
          setAnswer({});
        }}
      />
      <Field
        id="bulletin-name"
        label="Display name"
        value={name ?? homeName}
        maxLength={NAME_LENGTH}
        autoComplete="off"
        spellCheck={false}
        note="Anything you like. Other people can use the same one. Everyone on Bulletin sees it."
        onChange={(event) => setName(event.target.value)}
      />
      <PictureChoice chosen={picture} onChoose={setPicture} />
      <div className="space-y-3 border-t border-[var(--st-line)] pt-4">
        <label className="st-hand flex items-start gap-3 text-[16px] leading-snug">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--st-ink)]" />
          I’m {YOUNGEST} or older, and I’ll keep the house rules.
        </label>
        <button type="button" aria-expanded={reading} onClick={() => setReading(!reading)} className="st-hand st-button">{reading ? "Fold the house rules away" : "Read the house rules"}</button>
        {reading ? <HouseRules /> : null}
      </div>
      {problem ? <p role="alert" className="text-[15px]">{problem}</p> : null}
      {failed ? <p role="alert" className="text-[15px]">That didn’t go through. Try again in a moment.</p> : null}
      <button type="submit" disabled={busy || !handle.trim() || !agreed} className="st-hand st-button st-button-primary w-full">{busy ? "Setting up…" : "Join Bulletin"}</button>
    </form>
  );
}
