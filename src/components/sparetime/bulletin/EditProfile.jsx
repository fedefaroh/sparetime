import { useState } from "react";
import Field from "@/components/sparetime/bulletin/Field";
import PictureChoice from "@/components/sparetime/bulletin/PictureChoice";
import { ABOUT_LENGTH, AWAY_LENGTH } from "@/lib/bulletin";
import { saveBulletinProfile } from "@/lib/bulletin-fns";
import { NAME_LENGTH } from "@/lib/person";

/** Changing what your profile says. The handle stays. */
export default function EditProfile({ profile, onSaved, onCancel }) {
  const [next, setNext] = useState(profile);
  const [state, setState] = useState("still"); // "still" | "busy" | "failed"
  const field = (key) => ({ value: next[key], onChange: (event) => setNext({ ...next, [key]: event.target.value }) });
  const save = async (event) => {
    event.preventDefault();
    setState("busy");
    try {
      const { name, about, away, picture } = next;
      onSaved((await saveBulletinProfile({ data: { name, about, away, picture } })).profile);
    } catch {
      setState("failed");
    }
  };
  return (
    <form onSubmit={save} className="space-y-5">
      <h3 className="font-display text-[1.375rem] leading-tight">Your profile</h3>
      <Field id="profile-name" label="Display name" maxLength={NAME_LENGTH} autoComplete="off" {...field("name")} note={`Your handle stays @${profile.handle}.`} />
      <Field id="profile-about" label="About" lines={3} maxLength={ABOUT_LENGTH} {...field("about")} note="A line or two. Everyone on Bulletin can read it." />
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
