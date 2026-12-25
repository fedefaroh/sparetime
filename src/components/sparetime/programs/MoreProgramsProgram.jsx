import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import StoreAppPage from "@/components/sparetime/more/StoreAppPage";
import StoreBrowse from "@/components/sparetime/more/StoreBrowse";
import StoreRow from "@/components/sparetime/more/StoreRow";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { createActivationGuard } from "@/lib/program-activation";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { APP_STORE_PROGRAMS, APP_STORE_SECTIONS, findAppStoreProgram } from "@/lib/app-catalog";
import { closedNote, isProgramFound, isProgramKept, isProgramListed } from "@/lib/availability";
import { pauseRadio } from "@/lib/playback";
import { isRegisteredProgram } from "@/lib/program-registry";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { currentEntryReturn, markCurrentEntry, stageReturn, takeReturn } from "@/lib/program-return";
import { deleteSavedData, hasSavedData } from "@/lib/saved-data";

const LISTED = APP_STORE_PROGRAMS.filter((program) => isProgramListed(program.id));

function lockedNotice(program, installed) {
  if (program.id === "signal-room") return "The full investigation needs preview access on your account. The first transmission is free.";
  return installed ? `${program.name} isn't open on this account yet.` : `Install ${program.name} to open it.`;
}

/**
 * The App Store: a front page, the installed apps, and a page for each app.
 * Which one is showing lives in this history entry's search (?app=, ?view=, or
 * ?locked= from the access gate; ?cat= and ?q= for the category and search). Moving between them replaces the entry, so
 * Close still returns to wherever the store was opened from, and a refresh or
 * coming back from an app lands on the same page.
 */
export default function MoreProgramsProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const bodyRef = useRef(null);
  const statusRef = useRef(null);
  const [activate] = useState(createActivationGuard);
  const { ready, isInstalled, install, uninstall } = useInstalledPrograms();
  const resolve = useProgramResolver();
  const [message, setMessage] = useState("");

  const requested = findAppStoreProgram(search.locked ?? search.app);
  const app = requested && isProgramFound(requested.id) ? requested : null;
  const view = search.view === "installed" ? "installed" : "browse";
  const category = APP_STORE_SECTIONS.includes(search.cat) ? search.cat : null;
  const searchText = typeof search.q === "string" || typeof search.q === "number" ? String(search.q).slice(0, 60) : "";
  const [query, setQuery] = useState(searchText);
  const installedPrograms = APP_STORE_PROGRAMS.filter((program) => isProgramKept(program.id) && isInstalled(program.id));

  useEffect(() => {
    const back = takeReturn("more-programs") ?? currentEntryReturn();
    if (!back) return;
    if (bodyRef.current) bodyRef.current.scrollTop = Number(back.scrollTop) || 0;
    if (typeof back.focus === "string") document.getElementById(back.focus)?.focus({ preventScroll: true });
  }, []);

  // Moving between store pages: start an app's page at its name, and come back to the row it was opened from.
  const appId = app?.id ?? null;
  const shownRef = useRef(appId);
  const openerRef = useRef(null);
  useEffect(() => {
    const previous = shownRef.current;
    if (previous === appId) return;
    shownRef.current = appId;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    if (appId) document.getElementById("store-app-name")?.focus({ preventScroll: true });
    else (document.getElementById(openerRef.current) ?? document.getElementById(`entry-${previous}`))?.focus();
  }, [appId]);

  const show = (next) => {
    setMessage("");
    navigate({ to: "/program/$programId", params: { programId: "more-programs" }, search: next, replace: true, state: true });
  };
  const viewSearch = view === "installed" ? { view } : { ...(category && { cat: category }), ...(query && { q: query }) };
  const showApp = (id, opener) => {
    openerRef.current = opener;
    show({ ...viewSearch, app: id });
  };

  // Keep the search in this history entry once typing pauses, so coming back from an app finds it again.
  useEffect(() => {
    if (query === searchText || view !== "browse") return;
    const timer = setTimeout(() => {
      navigate({ to: ".", search: (current) => ({ ...current, q: query || undefined }), replace: true, state: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [query, searchText, view, navigate]);

  const open = async (programId, focus) => {
    if (resolve(programId).status !== "resolved") {
      show({ ...viewSearch, locked: programId });
      return;
    }
    const restore = { scrollTop: bodyRef.current?.scrollTop ?? 0, focus };
    const origin = { kind: "program", programId: "more-programs", restore };
    if (!isValidDestination(programId, origin, isRegisteredProgram)) return;
    await activate(async () => {
      stageReturn("more-programs", restore);
      markCurrentEntry(restore);
      await navigate({ to: "/program/$programId", params: { programId }, state: openedFrom(origin) });
    });
  };
  const add = (program) => {
    install(program.id);
    setMessage(`${program.name} was installed. It's now in your programs.`);
  };
  const remove = (program) => {
    if (program.id === "radio") pauseRadio();
    uninstall(program.id);
    setMessage(`${program.name} was uninstalled.${hasSavedData(program.id) ? " What you saved in it is still on this device." : ""}`);
    // Its row leaves the Installed list, so keep keyboard focus on what happened.
    if (!app && view === "installed") statusRef.current?.focus();
  };
  const erase = (program) => {
    const done = deleteSavedData(program.id);
    setMessage(done ? `What you saved in ${program.name} was deleted.` : `What you saved in ${program.name} could not be deleted on this device.`);
    return done;
  };

  // Sent here by the access gate, or by Signal Room for its full investigation.
  const stillLocked = app && ready && !closedNote(app.id) && search.locked === app.id && (app.id === "signal-room" || resolve(app.id).status === "locked");
  const lockedText = stillLocked ? lockedNotice(app, isInstalled(app.id)) : null;

  const rows = (programs) => (
    <ul>
      {programs.map((program) => (
        <StoreRow
          key={program.id}
          program={program}
          installed={isInstalled(program.id)}
          onShow={showApp}
          onInstall={add}
          onOpen={open}
          onUninstall={view === "installed" ? remove : undefined}
        />
      ))}
    </ul>
  );

  return (
    <ProgramWindow title="App Store" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="60rem">
      <div className="mx-auto w-full space-y-6">
        {app ? (
          <StoreAppPage
            program={app}
            installed={isInstalled(app.id)}
            notice={message || lockedText}
            backLabel={view === "installed" ? "Installed" : "App Store"}
            onBack={() => show(viewSearch)}
            onInstall={add}
            onOpen={open}
            onUninstall={remove}
            onDeleteData={erase}
          />
        ) : (
          <>
            <header className="space-y-4">
              <div className="space-y-1">
                <p className="font-display text-[1.6rem]">App Store</p>
                <p className="text-[15px] text-[var(--st-ink-soft)]">Get apps, and manage the ones you have.</p>
              </div>
              <div role="group" aria-label="App Store view" className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={view === "browse"} onClick={() => { setQuery(""); show({}); }} className={`st-hand st-button ${view === "browse" ? "st-on" : ""}`}>
                  Browse
                </button>
                <button type="button" aria-pressed={view === "installed"} onClick={() => { setQuery(""); show({ view: "installed" }); }} className={`st-hand st-button ${view === "installed" ? "st-on" : ""}`}>
                  Installed ({installedPrograms.length})
                </button>
              </div>
            </header>
            <p
              ref={statusRef}
              role="status"
              tabIndex={-1}
              className={view === "installed" && message ? "rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-sm" : "sr-only"}
            >
              {message}
            </p>
            {view === "browse" ? (
              <StoreBrowse
                programs={LISTED}
                query={query}
                category={category}
                onQuery={setQuery}
                onCategory={(id) => show({ ...(id && { cat: id }), ...(query && { q: query }) })}
                isInstalled={isInstalled}
                onShow={showApp}
                onInstall={add}
                onOpen={open}
              />
            ) : installedPrograms.length > 0 ? (
              rows(installedPrograms)
            ) : (
              <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing installed yet. Choose Browse to find an app.</p>
            )}
          </>
        )}
        {app ? <p role="status" className="sr-only">{message}</p> : null}
      </div>
    </ProgramWindow>
  );
}
