import { useCallback, useEffect, useRef } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Room from "@/components/sparetime/room/Room";
import AboutSettings from "@/components/sparetime/settings/AboutSettings";
import AppearanceSettings from "@/components/sparetime/settings/AppearanceSettings";
import PointerSettings from "@/components/sparetime/settings/PointerSettings";
import PrivacySettings from "@/components/sparetime/settings/PrivacySettings";
import ProgramOrderSettings from "@/components/sparetime/settings/ProgramOrderSettings";
import SettingsShelf from "@/components/sparetime/settings/SettingsShelf";
import SoundMotionSettings from "@/components/sparetime/settings/SoundMotionSettings";
import WorkSettings from "@/components/sparetime/settings/WorkSettings";
import YouSettings from "@/components/sparetime/settings/YouSettings";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useAuth } from "@/lib/AuthContext";
import { useLibraryPrograms } from "@/hooks/useLibraryPrograms";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { currentEntryReturn, takeReturn } from "@/lib/program-return";
import { createSettings, planSettings } from "@/lib/settings-room";

const SECTIONS = [
  { id: "you", label: "You" },
  { id: "appearance", label: "Appearance" },
  { id: "sound", label: "Sound and motion" },
  { id: "programs", label: "Programs" },
  { id: "privacy", label: "Privacy" },
  { id: "work", label: "Your work" },
  { id: "about", label: "About" },
];
const APPEARANCE = { light: "Light", dark: "Dark", system: "Follows this device" };

/**
 * Settings, as a room (Room, settings-room.js): seven things on a shelf, and under them one open drawer with whatever belongs
 * to the chosen one. The open section lives in this history entry's search (?section=), so a refresh or coming back from a
 * program lands on it.
 */
export default function SettingsProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const openFrom = useOpenFrom("settings");
  const { appearance, name, systemSounds, saveFailed } = usePreferences();
  const { reduceMotion } = useSparetime();
  const count = useLibraryPrograms().filter((program) => program.category !== "system").length;
  const { user } = useAuth();
  const paneRef = useRef(null);
  const reading = useRef(true); // until the first section has been put where it was left

  const section = SECTIONS.find(({ id }) => id === search.section) ?? SECTIONS[0];
  // What stands on the shelf shows how things are set.
  const draw = useCallback((plan, part) => createSettings(plan, part, { name, appearance, sound: systemSounds }), [name, appearance, systemSounds]);
  const now = {
    you: user ? `${name || "No name yet"}, signed in` : name || "Add your name",
    appearance: APPEARANCE[appearance],
    sound: `Sounds ${systemSounds ? "on" : "off"}, ${reduceMotion ? "reduced" : "full"} motion`,
    programs: `${count} in your library`,
    privacy: "What is kept, and what isn’t",
    work: "What is saved on this device",
    about: "What Sparetime is",
  };

  // Back from a program opened here: the same place, on the same button, once the
  // section has read what it shows.
  useEffect(() => {
    const back = takeReturn("settings") ?? currentEntryReturn();
    if (!back) return;
    requestAnimationFrame(() => {
      if (paneRef.current) paneRef.current.scrollTop = Number(back.scrollTop) || 0;
      if (typeof back.focus === "string") document.getElementById(back.focus)?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    if (paneRef.current && !reading.current) paneRef.current.scrollTop = 0;
    reading.current = false;
  }, [section.id]);

  const show = (id) =>
    navigate({ to: "/program/$programId", params: { programId: "settings" }, search: { section: id }, replace: true, state: true });
  const open = (programId, focus, itsSearch) => openFrom(programId, { scrollTop: paneRef.current?.scrollTop ?? 0, focus }, itsSearch);

  return (
    <Room programId="settings" title="Settings" planOf={planSettings} draw={draw} onClose={closeProgram}>
      {({ plan, place }) => (
        <>
          <SettingsShelf sections={SECTIONS} open={section.id} now={now} plan={plan} place={place} onOpen={show} />
          <section ref={paneRef} aria-labelledby="settings-title" className="st-planks st-setting-drawer" style={place(plan.pane)}>
            <h2 id="settings-title" className="sr-only">{section.label}</h2>
            {saveFailed && section.id !== "work" ? (
              <p role="alert" className="st-asking">
                Couldn’t be saved in this browser. The change lasts until this page closes.
              </p>
            ) : null}
            <div className="st-planks-two">
              {section.id === "you" ? <YouSettings /> : null}
              {section.id === "appearance" ? (
                <>
                  <AppearanceSettings />
                  <PointerSettings />
                </>
              ) : null}
              {section.id === "sound" ? <SoundMotionSettings /> : null}
              {section.id === "programs" ? <ProgramOrderSettings onOpenStore={(focus) => open("more-programs", focus)} /> : null}
              {section.id === "privacy" ? <PrivacySettings onAccount={() => show("you")} /> : null}
              {section.id === "work" ? <WorkSettings onOpen={open} /> : null}
              {section.id === "about" ? <AboutSettings /> : null}
            </div>
          </section>
        </>
      )}
    </Room>
  );
}
