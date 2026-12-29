import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import StoreAppPage from "@/components/sparetime/more/StoreAppPage";
import StoreBar from "@/components/sparetime/more/StoreBar";
import StoreBrowse from "@/components/sparetime/more/StoreBrowse";
import StoreWindow from "@/components/sparetime/more/StoreWindow";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { createActivationGuard } from "@/lib/program-activation";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { APP_STORE_PROGRAMS, APP_STORE_SECTIONS, findAppStoreProgram } from "@/lib/app-catalog";
import { closedNote, isProgramFound, isProgramKept, isProgramListed } from "@/lib/availability";
import { pauseRadio } from "@/lib/playback";
import { isRegisteredProgram, loadProgram } from "@/lib/program-registry";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { currentEntryReturn, markCurrentEntry, stageReturn, takeReturn } from "@/lib/program-return";
import { deleteSavedData, hasSavedData } from "@/lib/saved-data";

const LEAST = 700; // milliseconds a download shows for, so a quick one can still be seen

function lockedNotice(program, installed) {
  return installed ? `${program.name} isn't open on this account yet.` : `${program.name} isn't on this device yet. Download it and it's yours.`;
}

/**
 * The App Store: a shop front, one list of apps by kind, and a page for each app.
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
  const [getting, setGetting] = useState([]); // ids coming down now
  const [rang, setRang] = useState(0); // how many have come down since the store opened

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
  // What happened is said at the foot of the window for a while, and a failure until the next thing.
  useEffect(() => {
    if (!message || message.includes("couldn’t")) return undefined;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  // A real download: the app's code is fetched, and then it's one of the person's programs.
  const download = async (program) => {
    setGetting((now) => [...now, program.id]);
    setMessage("");
    try {
      await Promise.all([loadProgram(program.id), new Promise((done) => setTimeout(done, LEAST))]);
      install(program.id);
      setRang((times) => times + 1);
      setMessage(`${program.name} is on this device.`);
    } catch {
      setMessage(`${program.name} couldn’t be downloaded. Check your connection, then try again.`);
    }
    setGetting((now) => now.filter((id) => id !== program.id));
  };
  const remove = (program) => {
    if (program.id === "radio") pauseRadio();
    uninstall(program.id);
    setMessage(`${program.name} was deleted.${hasSavedData(program.id) ? " What you saved in it is still on this device." : ""}`);
    // Its row leaves the Yours list, so keep keyboard focus on what happened.
    if (!app && yours) requestAnimationFrame(() => statusRef.current?.focus());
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
      <div className="st-store mx-auto w-full space-y-6">
        {app ? (
          <StoreAppPage
            program={app}
            installed={isInstalled(app.id)}
            getting={getting}
            notice={message || lockedText}
            backLabel={yours ? "Yours" : "App Store"}
            onBack={() => show(viewSearch)}
            onShow={(id) => show({ ...viewSearch, app: id })}
            onDownload={download}
            onOpen={(program, focus) => open(program.id, focus)}
            onDelete={remove}
            onDeleteData={erase}
          />
        ) : (
          <>
            <StoreWindow programs={listed} rang={rang} onShow={showApp} />
            <StoreBar
              query={query}
              sections={APP_STORE_SECTIONS.filter((id) => listed.some((program) => program.category === id))}
              category={category}
              yours={yours}
              onQuery={(text) => {
                setQuery(text);
                if (yours) show({});
              }}
              onCategory={(id) => show({ ...(id && { cat: id }), ...(query && { q: query }) })}
              onYours={() => { setQuery(""); show({ view: "installed" }); }}
            />
            <StoreBrowse
              programs={yours ? yourPrograms : category && !query.trim() ? listed.filter((program) => program.category === category) : listed}
              query={query}
              category={category}
              yours={yours}
              isInstalled={isInstalled}
              getting={getting}
              onShowAll={() => { setQuery(""); show({}); }}
              onShow={showApp}
              onDownload={download}
              onOpen={(program, focus) => open(program.id, focus)}
              onDelete={remove}
            />
            <p ref={statusRef} role="status" tabIndex={-1} className={message ? "st-store-news" : "sr-only"}>{message}</p>
          </>
        )}
        {app ? <p role="status" className="sr-only">{message}</p> : null}
      </div>
    </ProgramWindow>
  );
}
