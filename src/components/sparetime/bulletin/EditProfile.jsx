import { useContext, useEffect, useRef, useState } from "react";
import Choices from "@/components/sparetime/bulletin/Choices";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import Field from "@/components/sparetime/bulletin/Field";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import PageWall from "@/components/sparetime/bulletin/PageWall";
import PictureChoice from "@/components/sparetime/bulletin/PictureChoice";
import Post from "@/components/sparetime/bulletin/Post";
import Wallpaper from "@/components/sparetime/bulletin/Wallpaper";
import { ABOUT_LENGTH, AWAY_LENGTH, FACTS, FACTS_KEPT, FACT_LENGTH, HANDLE_MAX, HOLDS, SIGNATURE_LENGTH, WALLPAPERS } from "@/lib/bulletin";
import { drawHold } from "@/lib/bulletin-paper";
import { FRAMES, KEEPSAKES, LIGHTS, PLATES, SHELF_ROOM, drawFrame, drawKeepsake, drawLights, drawPlate } from "@/lib/bulletin-wall";
import { NAME_LENGTH } from "@/lib/person";
import { STATIONS } from "@/lib/radio-stations";

const drawn = (list, piece) => list.map((one) => ({ ...one, piece: piece(one.id) }));
const OPTIONS = {
  frame: drawn(FRAMES, (id) => drawFrame(id, false)), plate: drawn(PLATES, (id) => drawPlate(60, 26, id)), light: drawn(LIGHTS, (id) => (id === "lamp" ? drawKeepsakeLamp() : drawLights(60, id, "night"))),
  keep: drawn(KEEPSAKES, drawKeepsake), hold: drawn(HOLDS, drawHold), wall: WALLPAPERS.map((one) => ({ ...one, show: <Wallpaper id={one.id} className="st-roll" /> })),
};
/** The top of a frame with its lamp on, to choose it by. */
function drawKeepsakeLamp() {
  const whole = drawFrame("oak", true), w = 60, h = 25, pixels = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) pixels[y * w + x] = whole.pixels[y * whole.width + x + 16];
  return { width: w, height: h, pixels };
}
// Which part of the wall each drawer changes, for a narrow screen that can't show all of it.
const DRAWERS = [["picture", "Picture", ["top"]], ["frame", "Frame", ["top"]], ["wall", "Wall", ["top"]], ["shelf", "Shelf", ["shelf"]], ["words", "Words", ["words"]], ["pins", "Pins", []]];
const SAMPLE = { id: "sample", text: "This is how your pins will hang.", paper: "plain", share: null, mine: false };

/** Changing your page: the wall as it will be, and a drawer for each part of it. Nothing is kept until it's saved. With an account the handle stays as it was chosen. */
export default function EditProfile({ profile, alone, now, onChanging, onSave, onSaved, onCancel }) {
  const part = useContext(Hour);
  const [next, setNext] = useState(profile);
  const [drawer, setDrawer] = useState("picture");
  const [state, setState] = useState("still"); // "still" | "busy" | "failed"
  const [problem, setProblem] = useState(""); // about the handle
  const panel = useRef(null), wall = useRef(null);
  useEffect(() => {
    onChanging(true);
    return () => onChanging(false);
  }, [onChanging]);
  // The wall turns to whatever is being changed.
  useEffect(() => {
    const part = wall.current.querySelector({ shelf: "[data-all] .st-keeps", words: "[data-all] .st-ownwall-who" }[drawer] ?? "none");
    wall.current.scrollTop = part?.offsetParent ? part.getBoundingClientRect().bottom - wall.current.firstChild.getBoundingClientRect().top - wall.current.clientHeight : 0;
  }, [drawer]);
  const set = (patch) => setNext((was) => ({ ...was, ...patch }));
  const field = (key) => ({ value: next[key], onChange: (event) => set({ [key]: event.target.value }) });
  const fact = (at, patch) => setNext((was) => ({ ...was, facts: Array.from({ length: Math.max(was.facts.length, at + 1) }, (_, i) => { const one = was.facts[i] ?? { about: FACTS.find(({ id }) => !was.facts.some((other) => other.about === id)).id, text: "" }; return i === at ? { ...one, ...patch } : one; }) }));
  const keep = (id) => set({ keeps: next.keeps.includes(id) ? next.keeps.filter((one) => one !== id) : [...next.keeps, id].slice(-SHELF_ROOM) });
  const open = (id) => {
    setDrawer(id);
    panel.current.scrollTop = 0;
  };
  const save = async (event) => {
    event.preventDefault();
    setState("busy");
    setProblem("");
    try {
      const result = await onSave(next);
      if (result.profile) return onSaved(result.profile);
      setProblem(result.problem);
      open("words");
      setState("still");
    } catch {
      setState("failed");
    }
  };
  const shown = { ...next, facts: next.facts.filter(({ text }) => text.trim()) };
  const drawers = {
    picture: () => <PictureChoice chosen={next.picture} onChoose={(picture) => set({ picture })} />,
    frame: () => (
      <>
        <Choices label="Frame" name="bulletin-frame" wide={104} options={OPTIONS.frame} chosen={next.frame} onChoose={(frame) => set({ frame })} />
        <Choices label="Nameplate" name="bulletin-plate" wide={124} options={OPTIONS.plate} chosen={next.plate} onChoose={(plate) => set({ plate })} />
      </>
    ),
    wall: () => (
      <>
        <Choices label="Lights" name="bulletin-light" wide={124} options={OPTIONS.light} chosen={next.light} onChoose={(light) => set({ light })} />
        <Choices label="Wallpaper" name="bulletin-wallpaper" options={OPTIONS.wall} chosen={next.wallpaper} onChoose={(wallpaper) => set({ wallpaper })} />
      </>
    ),
    shelf: () => (
      <>
        <Choices label="On your shelf" note={`${next.keeps.length} of ${SHELF_ROOM}. Press something to put it up or take it down.${next.keeps.length === SHELF_ROOM ? " One more, and the first comes off." : ""}`} many name="bulletin-keeps" options={OPTIONS.keep} chosen={next.keeps} onChoose={keep} />
        <Leaf of="station" loose className="st-form-leaf">
          <label htmlFor="profile-station">The radio</label>
          <select id="profile-station" {...field("station")} aria-describedby="profile-station-note" className="st-hand st-written-line">
            <option value="">No radio</option>
            {STATIONS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          <p id="profile-station-note">Whoever visits can turn it on. It never starts by itself.</p>
        </Leaf>
      </>
    ),
    words: () => (
      <>
        <Leaf of="words" loose className="st-form-leaf">
          <Field id="profile-name" label="Name" maxLength={NAME_LENGTH} autoComplete="off" {...field("name")} note={alone ? undefined : `Your handle stays @${profile.handle}.`} />
          {alone ? <Field id="profile-handle" label="Handle" maxLength={HANDLE_MAX + 1} autoComplete="off" autoCapitalize="none" spellCheck={false} {...field("handle")} problem={problem} note="Letters, numbers and underscores." /> : null}
          <Field id="profile-about" label="About you" lines={3} maxLength={ABOUT_LENGTH} {...field("about")} note={alone ? "A line or two." : "A line or two. Everyone on Bulletin can read it."} />
          <Field id="profile-away" label="Away sign" maxLength={AWAY_LENGTH} autoComplete="off" {...field("away")} note="Like “Gone for coffee. Back Sunday.” Clear it to take the sign down." />
        </Leaf>
        <Leaf as="fieldset" of="facts" paper="lined" loose className="st-form-leaf st-form-facts">
          <legend>A few things about you</legend>
          {Array.from({ length: FACTS_KEPT }, (_, i) => {
            const one = next.facts[i], taken = next.facts.map(({ about }) => about);
            return (
              <div key={i}>
                <select aria-label={`Thing ${i + 1}`} disabled={i > next.facts.length} value={one?.about ?? FACTS.find(({ id }) => !taken.includes(id)).id} onChange={(event) => fact(i, { about: event.target.value })} className="st-hand">{FACTS.filter(({ id }) => id === one?.about || !taken.includes(id)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select>
                <input type="text" aria-label={`${FACTS.find(({ id }) => id === one?.about)?.name ?? `Thing ${i + 1}`}, in your words`} disabled={i > next.facts.length} value={one?.text ?? ""} maxLength={FACT_LENGTH} autoComplete="off" onChange={(event) => fact(i, { text: event.target.value })} />
              </div>
            );
          })}
        </Leaf>
      </>
    ),
    pins: () => (
      <>
        <Choices label="What holds up your pins" name="bulletin-hold" wide={92} options={OPTIONS.hold} chosen={next.hold} onChoose={(hold) => set({ hold })} />
        <Leaf of="signature" loose className="st-form-leaf">
          <Field id="profile-signature" label="Signature" maxLength={SIGNATURE_LENGTH} autoComplete="off" {...field("signature")} note="A few words under every pin you put up, old ones too." />
        </Leaf>
        <div className="st-form-sample"><Post post={{ ...SAMPLE, author: shown, postedAt: now }} now={now} /></div>
      </>
    ),
  };
  return (
    <form onSubmit={save} className="st-workbench">
      <Wallpaper id={next.wallpaper} ref={wall} className="st-workbench-wall">
        <div data-all><PageWall profile={shown} /></div>
        {DRAWERS.find(([id]) => id === drawer)[2].length ? <div data-one><PageWall profile={shown} only={DRAWERS.find(([id]) => id === drawer)[2]} /></div> : null}
      </Wallpaper>
      <div className="st-workbench-side" data-part={part}>
        <div role="group" aria-label="What to change" className="st-bench-keys st-workbench-drawers">
          {DRAWERS.map(([id, name]) => <button key={id} type="button" aria-pressed={drawer === id} onClick={() => open(id)} className="st-hand st-button">{name}</button>)}
        </div>
        <div ref={panel} className="st-workbench-drawer" role="region" aria-label={DRAWERS.find(([id]) => id === drawer)[1]}>{drawers[drawer]()}</div>
        <div className="st-workbench-foot">
          {!alone && problem ? <Strip role="alert">{problem}</Strip> : null}
          {state === "failed" ? <Strip role="alert">That wasn’t saved. Try again in a moment.</Strip> : null}
          <div className="st-bench-keys" data-fill>
            <button type="button" disabled={state === "busy"} onClick={onCancel} className="st-hand st-button">Leave it as it was</button>
            <button type="submit" disabled={state === "busy"} className="st-hand st-button st-key-main">{state === "busy" ? "Saving…" : "Save your page"}</button>
          </div>
        </div>
      </div>
    </form>
  );
}
