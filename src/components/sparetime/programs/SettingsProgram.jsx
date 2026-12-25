import { useEffect, useRef } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import AboutSettings from "@/components/sparetime/settings/AboutSettings";
import AppearanceSettings from "@/components/sparetime/settings/AppearanceSettings";
import PointerSettings from "@/components/sparetime/settings/PointerSettings";
import ProgramOrderSettings from "@/components/sparetime/settings/ProgramOrderSettings";
import SoundMotionSettings from "@/components/sparetime/settings/SoundMotionSettings";
import WorkSettings from "@/components/sparetime/settings/WorkSettings";
import YouSettings from "@/components/sparetime/settings/YouSettings";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useAuth } from "@/lib/AuthContext";
import { useLibraryPrograms } from "@/hooks/useLibraryPrograms";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { currentEntryReturn, takeReturn } from "@/lib/program-return";

const SECTIONS = [
  { id: "you", label: "You" },
  { id: "appearance", label: "Appearance" },
  { id: "sound", label: "Sound and motion" },
  { id: "programs", label: "Programs" },
  { id: "work", label: "Your work" },
  { id: "about", label: "About" },
];
const APPEARANCE = { light: "Light", dark: "Dark", system: "Follows this device" };

/**
 * Settings, the control room: six sections. With room to spare the list stays beside the
 * open section; on a narrow window the list comes first and each section has a way back
 * (index.css decides, so nothing jumps). The open section lives in this history entry's
 * search (?section=), so a refresh or coming back from a program lands on it.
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
  const titleRef = useRef(null);
  const listRef = useRef(null);

  const chosen = SECTIONS.find(({ id }) => id === search.section) ?? null;
  const section = chosen ?? SECTIONS[0]; // beside the list, You is open to begin with
  const now = {
    you: user ? `${name || "No name yet"}, signed in` : name || "Add your name",
    appearance: APPEARANCE[appearance],
    sound: `Sounds ${systemSounds ? "on" : "off"}, ${reduceMotion ? "reduced" : "full"} motion`,
    programs: `${count} in your library`,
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

  // Where the list and the section take turns, focus follows to the one now showing.
  const chosenId = chosen?.id ?? null;
  const beforeRef = useRef(chosenId);
  useEffect(() => {
    const before = beforeRef.current;
    if (before === chosenId) return;
    beforeRef.current = chosenId;
    if (paneRef.current) paneRef.current.scrollTop = 0;
    if (!chosenId) document.getElementById(`settings-${before}`)?.focus();
    else if (!listRef.current?.getClientRects().length) titleRef.current?.focus({ preventScroll: true });
  }, [chosenId]);

  const show = (id) =>
    navigate({ to: "/program/$programId", params: { programId: "settings" }, search: id ? { section: id } : {}, replace: true, state: true });
  const open = (programId, focus, itsSearch) => openFrom(programId, { scrollTop: paneRef.current?.scrollTop ?? 0, focus }, itsSearch);

  return (
    <ProgramWindow title="Settings" onClose={closeProgram} flush>
      <div className="st-settings">
        <div className="st-settings-panes" data-open={chosen ? "true" : undefined}>
          <nav ref={listRef} aria-label="Settings sections" className="st-settings-list">
            <ul>
              {SECTIONS.map(({ id, label }) => (
                <li key={id}>
                  <button
                    id={`settings-${id}`}
                    type="button"
                    aria-current={section.id === id ? "true" : undefined}
                    onClick={() => show(id)}
                    className="st-hand st-settings-row"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block">{label}</span>
                      <span className="st-settings-now">{now[id]}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="st-settings-more h-4 w-4 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <section ref={paneRef} aria-labelledby="settings-title" className="st-settings-pane">
            <button type="button" onClick={() => show(null)} className="st-hand st-button st-button-quiet st-settings-back">
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              All settings
            </button>
            <h3 id="settings-title" ref={titleRef} tabIndex={-1} className="font-display text-[1.35rem] outline-none">
              {section.label}
            </h3>
            {saveFailed && section.id !== "work" ? (
              <p role="alert" className="rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-sm">
                Couldn’t be saved in this browser. The change lasts until this page closes.
              </p>
            ) : null}
            {section.id === "you" ? <YouSettings /> : null}
            {section.id === "appearance" ? (
              <>
                <AppearanceSettings />
                <PointerSettings />
              </>
            ) : null}
            {section.id === "sound" ? <SoundMotionSettings /> : null}
            {section.id === "programs" ? <ProgramOrderSettings onOpenStore={(focus) => open("more-programs", focus)} /> : null}
            {section.id === "work" ? <WorkSettings onOpen={open} /> : null}
            {section.id === "about" ? <AboutSettings /> : null}
          </section>
        </div>
      </div>
    </ProgramWindow>
  );
}
