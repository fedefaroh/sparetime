import { useState } from "react";
import Field from "@/components/sparetime/bulletin/Field";
import PictureChoice from "@/components/sparetime/bulletin/PictureChoice";
import { ABOUT_LENGTH, AWAY_LENGTH, HANDLE_MAX } from "@/lib/bulletin";
import { NAME_LENGTH } from "@/lib/person";

/** Changing what your profile says. With an account the handle stays as it was chosen. */
export default function EditProfile({ profile, alone, onSave, onSaved, onCancel }) {
  const [next, setNext] = useState(profile);
  const [state, setState] = useState("still"); // "still" | "busy" | "failed"
  const [problem, setProblem] = useState(""); // about the handle
  const field = (key) => ({ value: next[key], onChange: (event) => setNext({ ...next, [key]: event.target.value }) });
  const save = async (event) => {
    event.preventDefault();
    setState("busy");
    setProblem("");
    try {
      const result = await onSave(next);
      if (result.profile) return onSaved(result.profile);
      setProblem(result.problem);
      setState("still");
    } catch {
      setState("failed");
    }
  };
  return (
    <form onSubmit={save} className="space-y-5">
      <h3 className="font-display text-[1.375rem] leading-tight">Your profile</h3>
      <Field id="profile-name" label="Display name" maxLength={NAME_LENGTH} autoComplete="off" {...field("name")} note={alone ? undefined : `Your handle stays @${profile.handle}.`} />
      {alone ? <Field id="profile-handle" label="Handle" maxLength={HANDLE_MAX + 1} autoComplete="off" autoCapitalize="none" spellCheck={false} {...field("handle")} problem={problem} note="Letters, numbers and underscores." /> : null}
      <Field id="profile-about" label="About" lines={3} maxLength={ABOUT_LENGTH} {...field("about")} note={alone ? "A line or two." : "A line or two. Everyone on Bulletin can read it."} />
      <Field id="profile-away" label="Away message" maxLength={AWAY_LENGTH} autoComplete="off" {...field("away")} note="Like “Gone for coffee. Back Sunday.” Clear it when you’re back." />
      <PictureChoice chosen={next.picture} onChoose={(picture) => setNext({ ...next, picture })} />
      {state === "failed" ? <p role="alert" className="text-[15px]">That wasn’t saved. Try again in a moment.</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={state === "busy"} className="st-hand st-button st-button-primary">{state === "busy" ? "Saving…" : "Save"}</button>
        <button type="button" disabled={state === "busy"} onClick={onCancel} className="st-hand st-button">Cancel</button>
      </div>
    </form>
  );
}
