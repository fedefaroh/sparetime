import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import StoreAppPage from "@/components/sparetime/more/StoreAppPage";
import StoreBar from "@/components/sparetime/more/StoreBar";
import StoreBrowse from "@/components/sparetime/more/StoreBrowse";
import StoreRow from "@/components/sparetime/more/StoreRow";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { createActivationGuard } from "@/lib/program-activation";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { APP_STORE_PROGRAMS, APP_STORE_SECTIONS, appVerb, findAppStoreProgram } from "@/lib/app-catalog";
import { closedNote, isProgramFound, isProgramKept, isProgramListed } from "@/lib/availability";
import { pauseRadio } from "@/lib/playback";
import { isRegisteredProgram } from "@/lib/program-registry";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { currentEntryReturn, markCurrentEntry, stageReturn, takeReturn } from "@/lib/program-return";
import { deleteSavedData, hasSavedData } from "@/lib/saved-data";

function lockedNotice(program, installed) {
  return installed ? `${program.name} isn't open on this account yet.` : `${program.name} isn't in your programs. Press ${appVerb(program)} to add it and open it.`;
}

/**
 * The App Store: a wall of apps, the ones this person has, and a page for each app.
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
  const [starting, setStarting] = useState(null); // { id, focus } of an app being added, about to open

  const requested = findAppStoreProgram(search.locked ?? search.app);
  const app = requested && isProgramFound(requested.id) ? requested : null;
  const yours = search.view === "installed";
  const listed = APP_STORE_PROGRAMS.filter((program) => isProgramListed(program.id));
  const category = listed.some((program) => program.category === search.cat) ? search.cat : null;
  const searchText = typeof search.q === "string" || typeof search.q === "number" ? String(search.q).slice(0, 60) : "";
  const [query, setQuery] = useState(searchText);
  const yourPrograms = APP_STORE_PROGRAMS.filter((program) => isProgramKept(program.id) && isInstalled(program.id));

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
  const viewSearch = yours ? { view: "installed" } : { ...(category && { cat: category }), ...(query && { q: query }) };
  const showApp = (id, opener) => {
    openerRef.current = opener;
    show({ ...viewSearch, app: id });
  };

  // Keep the search in this history entry once typing pauses, so coming back from an app finds it again.
  useEffect(() => {
    if (query === searchText || yours) return;
    const timer = setTimeout(() => {
      navigate({ to: ".", search: (current) => ({ ...current, q: query || undefined }), replace: true, state: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [query, searchText, yours, navigate]);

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
  // One press: an app that isn't in the person's programs is added first, and opens once it is there.
  const start = (program, focus) => {
    if (isInstalled(program.id)) {
      open(program.id, focus);
      return;
    }
    setStarting({ id: program.id, focus });
    install(program.id);
  };
  const startingHere = starting !== null && isInstalled(starting.id);
  useEffect(() => {
    if (!startingHere) return;
    setStarting(null);
    open(starting.id, starting.focus);
  }, [startingHere]); // eslint-disable-line react-hooks/exhaustive-deps
  const remove = (program) => {
    if (program.id === "radio") pauseRadio();
    uninstall(program.id);
    setMessage(`${program.name} was uninstalled.${hasSavedData(program.id) ? " What you saved in it is still on this device." : ""}`);
    // Its row leaves the Yours list, so keep keyboard focus on what happened.
    if (!app && yours) statusRef.current?.focus();
  };
  const erase = (program) => {
    const done = deleteSavedData(program.id);
    setMessage(done ? `What you saved in ${program.name} was deleted.` : `What you saved in ${program.name} could not be deleted on this device.`);
    return done;
  };

  // Sent here by the access gate.
  const stillLocked = app && ready && !closedNote(app.id) && search.locked === app.id && resolve(app.id).status === "locked";
  const lockedText = stillLocked ? lockedNotice(app, isInstalled(app.id)) : null;

  return (
    <ProgramWindow title="App Store" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="60rem">
      <div className="mx-auto w-full space-y-6">
        {app ? (
          <StoreAppPage
            program={app}
            installed={isInstalled(app.id)}
            notice={message || lockedText}
            backLabel={yours ? "Yours" : "App Store"}
            onBack={() => show(viewSearch)}
            onShow={(id) => show({ ...viewSearch, app: id })}
            onStart={start}
            onUninstall={remove}
            onDeleteData={erase}
          />
        ) : (
          <>
            <header className="space-y-1">
              <p className="font-display text-[1.6rem]">App Store</p>
              <p className="text-[15px] text-[var(--st-ink-soft)]">Pick something. It opens straight away, and stays in your programs.</p>
            </header>
            <StoreBar
              query={query}
              sections={APP_STORE_SECTIONS.filter((id) => listed.some((program) => program.category === id))}
              category={category}
              yours={yours}
              count={yourPrograms.length}
              onQuery={(text) => {
                setQuery(text);
                if (yours) show({});
              }}
              onCategory={(id) => show({ ...(id && { cat: id }), ...(query && { q: query }) })}
              onYours={() => { setQuery(""); show({ view: "installed" }); }}
            />
            {yours ? (
              <>
                <p ref={statusRef} role="status" tabIndex={-1} className={message ? "rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-sm" : "sr-only"}>{message}</p>
                {yourPrograms.length > 0 ? (
                  <ul>{yourPrograms.map((program) => <StoreRow key={program.id} program={program} onShow={showApp} onStart={start} onUninstall={remove} />)}</ul>
                ) : (
                  <p className="text-[15px] text-[var(--st-ink-soft)]">Nothing here yet. Choose All to find an app.</p>
                )}
              </>
            ) : (
              <StoreBrowse programs={listed} query={query} category={category} onShowAll={() => { setQuery(""); show({}); }} onShow={showApp} onStart={start} />
            )}
          </>
        )}
        {app ? <p role="status" className="sr-only">{message}</p> : null}
      </div>
    </ProgramWindow>
  );
}
