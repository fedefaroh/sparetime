import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import Cut from "@/components/sparetime/home/Cut";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import StoreAppPage from "@/components/sparetime/more/StoreAppPage";
import StoreCounter from "@/components/sparetime/more/StoreCounter";
import StoreRail from "@/components/sparetime/more/StoreRail";
import StoreShelves from "@/components/sparetime/more/StoreShelves";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { createActivationGuard } from "@/lib/program-activation";
import { useProgramResolver } from "@/hooks/useProgramResolver";
import { APP_STORE_PROGRAMS, APP_STORE_SECTIONS, findAppStoreProgram } from "@/lib/app-catalog";
import { searchApps } from "@/lib/app-search";
import { closedNote, isProgramFound, isProgramKept, isProgramListed } from "@/lib/availability";
import { CATEGORIES } from "@/lib/machine";
import { pauseRadio } from "@/lib/playback";
import { isRegisteredProgram, loadProgram } from "@/lib/program-registry";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { currentEntryReturn, markCurrentEntry, stageReturn, takeReturn } from "@/lib/program-return";
import { deleteSavedData, hasSavedData } from "@/lib/saved-data";
import { counterApps, createStore, planStore } from "@/lib/store-room";

const LEAST = 700; // milliseconds a download shows for, so a quick one can still be seen

function lockedNotice(program, installed) {
  return installed ? `${program.name} isn't open on this account yet.` : `${program.name} isn't on this device yet. Download it and it's yours.`;
}

const plain = (name) => name.replace(/^(Sparetime|The) /, "");
/** By kind, then by name. */
const inShelfOrder = (a, b) => APP_STORE_SECTIONS.indexOf(a.category) - APP_STORE_SECTIONS.indexOf(b.category) || plain(a.name).localeCompare(plain(b.name), "en");

/**
 * The App Store: the inside of the shop. One app at a time stands on the counter, all of them on the shelves, and an app's
 * page opens where the shelves were. What is showing lives in this history entry's search (?app= is on the counter, with
 * ?about=1 its page is open, ?view= for the person's own, ?locked= from the access gate, ?cat= and ?q= for the category and
 * search). Moving between them replaces the entry, so Close still returns to wherever the store was opened from, and a
 * refresh or coming back from an app lands on the same place.
 */
export default function MoreProgramsProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const shelfTop = useRef(null); // how far down the shelves are, or null to find the app on the counter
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

  // With nothing asked for, something they don't have yet stands on the counter: chosen once, so it stays put.
  const [offered, offer] = useState(null);
  useEffect(() => {
    if (ready) offer(counterApps(listed.filter(({ id }) => !closedNote(id)), isInstalled, new Date(), 1)[0] ?? null);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const onCounter = app ?? offered;
  const telling = Boolean(app && search.about);
  const picked = app ? { app: app.id } : {};

  const [back] = useState(() => (typeof window === "undefined" ? null : takeReturn("more-programs") ?? currentEntryReturn()));
  if (back && shelfTop.current === null) shelfTop.current = Number(back.scrollTop) || 0;
  const restore = () => {
    if (typeof back?.focus === "string") document.getElementById(back.focus)?.focus({ preventScroll: true });
  };

  const show = (next) => {
    setMessage("");
    navigate({ to: "/program/$programId", params: { programId: "more-programs" }, search: next, replace: true, state: true });
  };
  const viewSearch = yours ? { view: "installed" } : { ...(category && { cat: category }), ...(query && { q: query }) };
  // An app's page takes the shelves' place, and closing it gives the focus back.
  const tell = (id, open) => {
    show({ ...viewSearch, app: id, ...(open && { about: 1 }) });
    if (!open) requestAnimationFrame(() => (document.getElementById("store-about") ?? document.getElementById(`entry-${id}`))?.focus({ preventScroll: true }));
  };

  // Keep the search in this history entry once typing pauses, so coming back from an app finds it again.
  useEffect(() => {
    if (query === searchText || yours) return undefined;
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
    const restore = { scrollTop: shelfTop.current ?? 0, focus };
    const origin = { kind: "program", programId: "more-programs", restore };
    if (!isValidDestination(programId, origin, isRegisteredProgram)) return;
    await activate(async () => {
      stageReturn("more-programs", restore);
      markCurrentEntry(restore);
      await navigate({ to: "/program/$programId", params: { programId }, state: openedFrom(origin) });
    });
  };
  // What happened is said on the counter for a while, and a failure until the next thing.
  useEffect(() => {
    if (!message || message.includes("couldn’t")) return undefined;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  // A real download: the app's code is fetched, and then it's one of the person's programs.
  const download = async (program) => {
    if (app?.id !== program.id) show({ ...viewSearch, app: program.id });
    setGetting((now) => [...now, program.id]);
    setMessage("");
    try {
      await Promise.all([loadProgram(program.id), new Promise((done) => setTimeout(done, LEAST))]);
      install(program.id);
      setRang((times) => times + 1);
      setMessage(`${program.name} is on this device.`);
    } catch {
      setMessage(`${program.name} couldn’t be downloaded. Check your connection and try again.`);
    }
    setGetting((now) => now.filter((id) => id !== program.id));
  };
  const remove = (program) => {
    if (program.id === "radio") pauseRadio();
    uninstall(program.id);
    setMessage(`${program.name} was deleted.${hasSavedData(program.id) ? " What you saved in it is still here." : ""}`);
  };
  const erase = (program) => {
    const done = deleteSavedData(program.id);
    setMessage(done ? `What you saved in ${program.name} was deleted.` : `What you saved in ${program.name} could not be deleted on this device.`);
    return done;
  };

  // Sent here by the access gate.
  const stillLocked = app && ready && !closedNote(app.id) && search.locked === app.id && resolve(app.id).status === "locked";
  const lockedText = stillLocked ? lockedNotice(app, isInstalled(app.id)) : null;

  const shown = query.trim() ? searchApps(listed, query) : (yours ? yourPrograms : category ? listed.filter((program) => program.category === category) : listed).toSorted(inShelfOrder);
  const count = !query.trim() ? "" : shown.length === 0 ? "No apps match" : shown.length === 1 ? "1 app matches" : `${shown.length} apps match`;
  const empty = (
    <div className="st-boards-clear">
      <p>{count ? `${count} “${query.trim()}”.` : "Nothing here yet. Choose All, and download something you like the look of."}</p>
      {count ? <button type="button" onClick={() => { setQuery(""); show({}); }} className="st-hand st-button">Show all apps</button> : null}
    </div>
  );

  return (
    <Room programId="more-programs" title="App Store" planOf={planStore} draw={createStore} bell={rang} says="Everything’s free" onClose={closeProgram}>
      {({ plan, place, room, part }) => (
        <StoreInside restore={restore}>
          {room.board ? <p aria-hidden="true" className="st-shop-board" style={place(room.board)}><Cut>Everything</Cut><Cut>is free</Cut></p> : null}
          {onCounter ? (
            <StoreCounter
              program={onCounter}
              installed={isInstalled(onCounter.id)}
              getting={getting}
              news={message || lockedText || null}
              telling={telling}
              plan={plan}
              place={place}
              onAbout={(open) => tell(onCounter.id, open)}
              onDownload={download}
              onOpen={(program, focus) => open(program.id, focus)}
              onDelete={remove}
            />
          ) : null}
          <StoreRail
            plan={plan}
            place={place}
            query={query}
            sections={APP_STORE_SECTIONS.filter((id) => listed.some((program) => program.category === id))}
            category={category}
            yours={yours}
            onQuery={(text) => {
              shelfTop.current = 0;
              setQuery(text);
              if (yours || telling) show({ ...picked });
            }}
            onCategory={(id) => { shelfTop.current = 0; setQuery(""); show({ ...picked, ...(id && { cat: id }) }); }}
            onYours={() => { shelfTop.current = 0; setQuery(""); show({ ...picked, view: "installed" }); }}
          />
          <p role="status" className="sr-only">{count ? `${count} ${query.trim()}` : ""}</p>
          {telling ? (
            <StoreAppPage
              program={app}
              installed={isInstalled(app.id)}
              plan={plan}
              place={place}
              part={part}
              onBack={() => tell(app.id, false)}
              onShow={(id) => tell(id, true)}
              onDeleteData={erase}
            />
          ) : (
            <StoreShelves
              key={[category, yours, query].join()}
              programs={shown}
              chosen={onCounter?.id}
              isInstalled={isInstalled}
              plan={plan}
              place={place}
              part={part}
              empty={empty}
              scroll={shelfTop}
              label={yours ? "Yours" : category ? CATEGORIES[category].label : "All apps"}
              onPick={(id) => { if (id !== app?.id) show({ ...viewSearch, app: id }); }}
              onAbout={(id) => tell(id, true)}
            />
          )}
        </StoreInside>
      )}
    </Room>
  );
}

/** Runs `restore` once the shop is there to be put back as it was. */
function StoreInside({ restore, children }) {
  useEffect(() => restore(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return children;
}
