import { useState } from "react";
import Field from "@/components/sparetime/bulletin/Field";
import PageHead from "@/components/sparetime/bulletin/PageHead";
import PictureChoice from "@/components/sparetime/bulletin/PictureChoice";
import Swatches from "@/components/sparetime/bulletin/Swatches";
import Wallpaper from "@/components/sparetime/bulletin/Wallpaper";
import { ABOUT_LENGTH, AWAY_LENGTH, HANDLE_MAX, SIGNATURE_LENGTH, WALLPAPERS } from "@/lib/bulletin";
import { NAME_LENGTH } from "@/lib/person";
import { STATIONS } from "@/lib/radio-stations";

/** Changing your page, with the top of it shown as it will be. With an account the handle stays as it was chosen. */
export default function EditProfile({ profile, alone, onSave, onSaved, onCancel }) {
  const [next, setNext] = useState(profile);
  const [state, setState] = useState("still"); // "still" | "busy" | "failed"
  const [problem, setProblem] = useState(""); // about the handle
  const set = (patch) => setNext((now) => ({ ...now, ...patch }));
  const field = (key) => ({ value: next[key], onChange: (event) => set({ [key]: event.target.value }) });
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
    <form onSubmit={save} className="space-y-6">
      <Wallpaper id={next.wallpaper} className={next.wallpaper === "none" ? "" : "st-papered"}><PageHead profile={next} /></Wallpaper>
      <PictureChoice chosen={next.picture} onChoose={(picture) => set({ picture })} />
      <Swatches label="Wallpaper" note="It covers your whole page, behind everything." name="bulletin-wallpaper" options={WALLPAPERS} chosen={next.wallpaper} onChoose={(wallpaper) => set({ wallpaper })} sample={(id) => <Wallpaper id={id} className="h-12 rounded-[2px] border border-[var(--st-line)] bg-[var(--st-surface-2)]" />} />
      <div className="space-y-5 border-t border-[var(--st-line)] pt-5">
        <Field id="profile-name" label="Display name" maxLength={NAME_LENGTH} autoComplete="off" {...field("name")} note={alone ? undefined : `Your handle stays @${profile.handle}.`} />
        {alone ? <Field id="profile-handle" label="Handle" maxLength={HANDLE_MAX + 1} autoComplete="off" autoCapitalize="none" spellCheck={false} {...field("handle")} problem={problem} note="Letters, numbers and underscores." /> : null}
        <Field id="profile-about" label="About" lines={3} maxLength={ABOUT_LENGTH} {...field("about")} note={alone ? "A line or two." : "A line or two. Everyone on Bulletin can read it."} />
        <Field id="profile-signature" label="Signature" maxLength={SIGNATURE_LENGTH} autoComplete="off" {...field("signature")} note="A few words under every pin you put up, old ones too." />
        <Field id="profile-away" label="Away message" maxLength={AWAY_LENGTH} autoComplete="off" {...field("away")} note="Like “Gone for coffee. Back Sunday.” Clear it when you’re back." />
        <div className="space-y-1.5">
          <label htmlFor="profile-station" className="block text-[15px] font-semibold">Page station</label>
          <select id="profile-station" {...field("station")} aria-describedby="profile-station-note" className="st-hand min-h-[var(--st-touch)] w-full max-w-[22rem] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-[16px]">
            <option value="">None</option>
            {STATIONS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          <p id="profile-station-note" className="text-sm text-[var(--st-ink-soft)]">Something to listen to while on your page. It only plays when asked.</p>
        </div>
      </div>
      {!alone && problem ? <p role="alert" className="text-[15px]">{problem}</p> : null}
      {state === "failed" ? <p role="alert" className="text-[15px]">That wasn’t saved. Try again in a moment.</p> : null}
      <div className="flex flex-wrap gap-2 border-t border-[var(--st-line)] pt-4">
        <button type="submit" disabled={state === "busy"} className="st-hand st-button st-button-primary">{state === "busy" ? "Saving…" : "Save your page"}</button>
        <button type="button" disabled={state === "busy"} onClick={onCancel} className="st-hand st-button">Cancel</button>
      </div>
    </form>
  );
}
