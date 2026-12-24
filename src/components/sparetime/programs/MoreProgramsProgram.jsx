import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import StoreAppPage from "@/components/sparetime/more/StoreAppPage";
import StoreRow from "@/components/sparetime/more/StoreRow";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { createActivationGuard } from "@/lib/program-activation";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { APP_STORE_PROGRAMS, APP_STORE_SECTIONS, findAppStoreProgram } from "@/lib/app-catalog";
import { isProgramListed } from "@/lib/availability";
import { CATEGORIES } from "@/lib/machine";
import { isRegisteredProgram } from "@/lib/program-registry";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { currentEntryReturn, markCurrentEntry, stageReturn, takeReturn } from "@/lib/program-return";

const LISTED = APP_STORE_PROGRAMS.filter((program) => isProgramListed(program.id));

function lockedNotice(program, installed) {
  if (program.id === "signal-room") return "The full investigation needs preview access on your account. The first transmission is free.";
  return installed ? `${program.name} isn't open on this account yet.` : `Install ${program.name} to open it.`;
}

/**
 * The App Store: a front page, the installed apps, and a page for each app.
 * Which one is showing lives in this history entry's search (?app=, ?view=, or
 * ?locked= from the access gate). Moving between them replaces the entry, so
 * Close still returns to wherever the store was opened from, and a refresh or
 * coming back from an app lands on the same page.
 */
export default function MoreProgramsProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const bodyRef = useRef(null);
  const [activate] = useState(createActivationGuard);
  const { ready, isInstalled, install, uninstall } = useInstalledPrograms();
  const resolve = useProgramResolver();
  const [message, setMessage] = useState("");

  const requested = findAppStoreProgram(search.locked ?? search.app);
  const app = requested && isProgramListed(requested.id) ? requested : null;
  const view = search.view === "installed" ? "installed" : "browse";
  const installedPrograms = LISTED.filter((program) => isInstalled(program.id));

  useEffect(() => {
    const back = takeReturn("more-programs") ?? currentEntryReturn();
    if (!back) return;
    if (bodyRef.current) bodyRef.current.scrollTop = Number(back.scrollTop) || 0;
    if (typeof back.focus === "string") document.getElementById(back.focus)?.focus({ preventScroll: true });
  }, []);

  // Moving between store pages: start an app's page at its name, and come back to the row it was opened from.
  const appId = app?.id ?? null;
  const shownRef = useRef(appId);
  useEffect(() => {
    const previous = shownRef.current;
    if (previous === appId) return;
    shownRef.current = appId;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    if (appId) document.getElementById("store-app-name")?.focus({ preventScroll: true });
    else document.getElementById(`entry-${previous}`)?.focus();
  }, [appId]);

  const show = (next) => {
    setMessage("");
    navigate({ to: "/program/$programId", params: { programId: "more-programs" }, search: next, replace: true, state: true });
  };
  const viewSearch = view === "installed" ? { view } : {};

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
    uninstall(program.id);
    setMessage(`${program.name} was removed. Anything saved in it is kept if you install it again.`);
  };

  // Sent here by the access gate, or by Signal Room for its full investigation.
  const stillLocked = app && ready && search.locked === app.id && (app.id === "signal-room" || resolve(app.id).status === "locked");
  const lockedText = stillLocked ? lockedNotice(app, isInstalled(app.id)) : null;

  const rows = (programs) => (
    <ul>
      {programs.map((program) => (
        <StoreRow
          key={program.id}
          program={program}
          installed={isInstalled(program.id)}
          onShow={(id) => show({ ...viewSearch, app: id })}
          onInstall={add}
          onOpen={open}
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
            onRemove={remove}
          />
        ) : (
          <>
            <header className="space-y-4">
              <div className="space-y-1">
                <p className="font-display text-[1.6rem]">App Store</p>
                <p className="text-[15px] text-[var(--st-ink-soft)]">Apps to add to your Sparetime computer.</p>
              </div>
              <div role="group" aria-label="App Store view" className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={view === "browse"} onClick={() => show({})} className={`st-hand st-button ${view === "browse" ? "st-on" : ""}`}>
                  Browse
                </button>
                <button type="button" aria-pressed={view === "installed"} onClick={() => show({ view: "installed" })} className={`st-hand st-button ${view === "installed" ? "st-on" : ""}`}>
                  Installed ({installedPrograms.length})
                </button>
              </div>
            </header>
            {view === "browse" ? (
              APP_STORE_SECTIONS.map((category) => (
                <section key={category} aria-labelledby={`store-${category}`}>
                  <h3 id={`store-${category}`} className="st-title border-b border-[var(--st-line)] pb-2">{CATEGORIES[category].label}</h3>
                  {rows(LISTED.filter((program) => program.category === category))}
                </section>
              ))
            ) : installedPrograms.length > 0 ? (
              rows(installedPrograms)
            ) : (
              <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing installed yet. Choose Browse to find an app.</p>
            )}
          </>
        )}
        <p role="status" className="sr-only">{message}</p>
      </div>
    </ProgramWindow>
  );
}
