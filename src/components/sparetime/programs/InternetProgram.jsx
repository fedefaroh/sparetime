import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useHydrated, useNavigate, useSearch } from "@tanstack/react-router";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import Cut from "@/components/sparetime/home/Cut";
import Bar, { KeepKey, Turns } from "@/components/sparetime/internet/Bar";
import Directory from "@/components/sparetime/internet/Directory";
import Cord from "@/components/sparetime/internet/Cord";
import Drawer from "@/components/sparetime/internet/Drawer";
import Results from "@/components/sparetime/internet/Results";
import SitePage from "@/components/sparetime/internet/SitePage";
import { useProgramReset } from "@/components/sparetime/ProgramReset";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMinute } from "@/hooks/useMinute";
import { PAGES } from "@/lib/internet-pages";
import { readInternetSnapshot } from "@/lib/internet-snapshot";
import { keepPage, loadInternet, useInternetStore, wentTo } from "@/lib/internet-store";
import { START, askedFor, goBack, goForward, packed, isOpenAt, placeOf, siteAt, somewhere, visit } from "@/lib/internet-web";
import { OPEN } from "@/lib/internet-draw";
import { SOCKETS, drawLine, planLine, startle } from "@/lib/line-room";
import { createActivationGuard } from "@/lib/program-activation";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { isRegisteredProgram } from "@/lib/program-registry";
import { currentEntryReturn, markCurrentEntry, peekReturn, stageReturn, takeReturn } from "@/lib/program-return";
import { keySound, paperSound } from "@/lib/system-sounds";

const SITE_NAMES = {
  directory: { name: "Directory", whole: "The directory" },
  alder: { name: "Alder Street", whole: "Alder Street, the station" },
  tern: { name: "Tern Street", whole: "Tern Street Reading Room" },
  wren: { name: "O. Finch", whole: "O. Finch, Secondhand" },
};
const readSnapshot = (raw) => {
  const place = readInternetSnapshot(raw, PAGES);
  return place && { trail: place.stack.length ? { past: place.stack, ahead: place.ahead } : START, positions: place.positions };
};

/** A slip of paper, going from the key to where kept pages are. */
function slip() {
  const [room, key, drawer] = [".st-line", '[aria-label="Keep this page"]', "[data-line-drawer]"].map((one) => document.querySelector(one));
  if (!drawer || !key || !room.animate || key.closest("[data-reduce-motion='true']")) return;
  const [r, a, b] = [room, key, drawer].map((one) => one.getBoundingClientRect()), paper = document.createElement("i"), zoom = r.width / room.offsetWidth;
  paper.className = "st-line-slip";
  room.append(paper);
  const at = (box) => [(box.left + box.width / 2 - r.left) / zoom - 26, (box.top + box.height / 2 - r.top) / zoom - 16], [[x, y], [x2, y2]] = [at(a), at(b)];
  paper.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${(x + x2) / 2}px, ${Math.min(y, y2) + Math.abs(y2 - y) * 0.35}px) rotate(-7deg)`, offset: 0.5 }, { transform: `translate(${x2}px, ${y2}px)` }], { duration: 520, easing: "steps(14)" }).finished.finally(() => paper.remove());
}

/**
 * Internet: a small web that belongs to Sparetime, read in the line room, where every wire in the valley comes in
 * (line-room.js). The keys over the screen work the same everywhere; on it is the directory, a page of a site, or what a
 * search found. The board has a socket for each site. Back and Forward stay inside the room, and each place keeps its scroll position. Where someone is
 * travels in this entry of the browser's history, so a refresh, or coming back from a program
 * a page opened, returns them there. How it works is in internet-web.js; what is on it is in
 * internet-pages.js.
 */
export default function InternetProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const [activate] = useState(createActivationGuard);
  const { kept, been, ready, saved } = useInternetStore();
  const now = useMinute();
  const pageRef = useRef(null);
  const headingRef = useRef(null);
  const moved = useRef(false); // whether the reader has gone anywhere, so focus follows them
  const seen = useRef(new Set());

  const [asNew] = useState(useProgramReset()?.outcome === "done"); // just reset, so it opens at the directory

  // Memory first; after a refresh elsewhere, this entry's own return target.
  // History state is read only once hydrated (client navigation such as
  // browser Back), so a server-rendered first paint always matches.
  const hydrated = useHydrated();
  const { page: asked } = useSearch({ strict: false }); // a page someone shared, or opened in a new tab
  const [restored] = useState(() => (asNew ? { trail: START, positions: {} } : readSnapshot(peekReturn("internet") ?? (hydrated ? currentEntryReturn() : null))));
  const positions = useRef(restored?.positions ?? {});
  const [trail, setTrail] = useState(restored?.trail ?? (typeof asked === "string" && Object.hasOwn(PAGES, asked) ? visit(START, asked) : START));
  const place = placeOf(trail);

  useEffect(() => {
    takeReturn("internet");
    loadInternet();
  }, []);

  // After a refresh of this page, the entry still says where it was.
  useLayoutEffect(() => {
    if (restored) return;
    const back = readSnapshot(currentEntryReturn());
    if (!back) return;
    positions.current = back.positions;
    setTrail(back.trail);
  }, [restored]);

  const remember = () => {
    positions.current[place] = pageRef.current?.scrollTop ?? 0;
    return packed(trail, positions.current);
  };
  const latest = useRef(remember);
  useEffect(() => {
    latest.current = remember;
  });
  // Written as the reader goes, not as the page closes: by then a browser no longer keeps it.
  const writing = useRef(null);
  const noteSoon = () => {
    clearTimeout(writing.current);
    writing.current = setTimeout(() => markCurrentEntry(latest.current()), 250);
  };
  useEffect(() => {
    if (asNew) noteSoon();
    return () => clearTimeout(writing.current);
  }, [asNew]);

  useLayoutEffect(() => {
    pageRef.current?.scrollTo({ top: positions.current[place] ?? 0 });
    if (!moved.current) return;
    headingRef.current?.focus({ preventScroll: true });
    noteSoon();
  }, [place]);
  useEffect(() => {
    if (ready) wentTo(place);
    seen.current.add(place);
  }, [place, ready]);

  const move = (step) => {
    remember();
    moved.current = true;
    setTrail(step(trail));
  };
  const go = (next) => {
    if (next === place) return pageRef.current?.scrollTo({ top: 0 });
    remember();
    delete positions.current[next];
    moved.current = true;
    return setTrail(visit(trail, next));
  };

  // Leave for another program. Its history entry records this page as the
  // origin, so Close (or Back) there returns to the same page and position.
  const openProgram = (programId) => {
    const restore = remember();
    const origin = { kind: "program", programId: "internet", restore };
    if (!isValidDestination(programId, origin, isRegisteredProgram)) return;
    // One opening per burst of clicks or taps, released even if navigation fails.
    activate(async () => {
      stageReturn("internet", restore);
      markCurrentEntry(restore);
      await navigate({ to: "/program/$programId", params: { programId }, state: openedFrom(origin) });
    });
  };

  const [calls, setCalls] = useState(0); // counts what's been asked for, so it's seen coming in along the wires
  const [drawer, setDrawer] = useState(false);
  const hear = (next) => { keySound(); setCalls((n) => n + 1); if (drawer) setDrawer(false); go(next); };
  const turn = (step) => { keySound(); setCalls((n) => n + 1); if (drawer) setDrawer(false); move(step); };
  const shut = () => { paperSound(); setDrawer(false); document.querySelector("[data-line-drawer]")?.focus({ preventScroll: true }); };
  const web = { go: hear, been };
  const page = Object.hasOwn(PAGES, place) ? PAGES[place] : null;
  const site = place === "home" ? "directory" : siteAt(place) ? page.site.id : page ? "directory" : null;
  const lit = SOCKETS.map((id) => !OPEN[id] || (Boolean(now) && isOpenAt(OPEN[id], now))); // a lamp's on when somebody's in
  const [ternIn, wrenIn, papers] = [lit[2], lit[3], kept.length > 0];
  const draw = useCallback((plan, part) => drawLine(plan, part, [true, true, ternIn, wrenIn], papers), [ternIn, wrenIn, papers]);
  const plug = (id) => hear(id === "directory" ? "home" : id);
  const isKept = kept.includes(place);
  const turns = <Turns canBack={trail.past.length > 1} canForward={trail.ahead.length > 0} onBack={() => turn(goBack)} onForward={() => turn(goForward)} />;
  const keep = <KeepKey kept={isKept} onKeep={page ? () => { paperSound(); if (!isKept) slip(); keepPage(place, !isKept); } : null} />;
  return (
    <Room programId="internet" title="Internet" planOf={planLine} draw={draw} bell={calls} foot={false} shrinks onClose={closeProgram}>
      {({ plan, place: put, part }) => {
        const narrow = plan.shape === "narrow", size = { w: plan.screen.w, h: narrow ? 78 : plan.shape === "low" ? 76 : 88, scale: plan.scale };
        const open = <button type="button" data-line-drawer aria-expanded={drawer} onClick={() => { if (drawer) shut(); else { paperSound(); setDrawer(true); } }} className={narrow ? "st-hand st-button" : "st-hand st-line-drawer"} style={narrow ? undefined : put(plan.drawer)}>{narrow ? "Kept pages" : <Cut>Kept pages</Cut>}</button>;
        return (
          <Hour.Provider value={part}>
            <div
              className="st-vera st-line" data-shape={plan.shape}
              onKeyDown={(event) => {
                if (event.key !== "Escape" || !drawer || event.defaultPrevented || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.stopPropagation();
                shut();
              }}
            >
              {plan.docks ? <div className="st-notes-desk-docks" style={put(plan.docks)}><RadioDock /></div> : null}
              <Bar key={place} place={place} been={been} onGo={hear} style={put(plan.bar)} before={narrow ? null : turns} after={narrow ? null : keep} />
              <div ref={pageRef} onScroll={noteSoon} className="st-line-glass" style={put(plan.screen)} data-site={site ?? "results"} inert={(narrow && drawer) || undefined}>
                {saved ? null : <p role="status" className="st-line-unsaved">This device isn’t saving, so kept pages last only until you leave.</p>}
                {page ? (
                  <SitePage key={place} page={page} now={now} web={web} headingRef={headingRef} fresh={!seen.current.has(place)} onAction={openProgram} place={() => packed(trail, positions.current)} size={size} />
                ) : place === "home" ? (
                  <Directory now={now} web={web} headingRef={headingRef} size={size} onSomewhere={() => hear(somewhere(been, place))} />
                ) : (
                  <Results key={place} asked={askedFor(place)} web={web} headingRef={headingRef} />
                )}
              </div>
              {narrow ? <div role="group" aria-label="Pages" className="st-bench-keys st-line-keys" style={put(plan.keys)}>{turns}{keep}{open}</div> : null}
              <nav aria-label="Sites" inert={(drawer && !narrow) || undefined}>
                {SOCKETS.map((id, i) => <button key={id} type="button" aria-label={`${SITE_NAMES[id].whole}${OPEN[id] ? lit[i] ? ", open now" : ", closed now" : ""}`} aria-current={site === id ? "true" : undefined} onClick={() => plug(id)} className="st-hand st-socket" style={put(plan.sockets[i])}><Cut>{SITE_NAMES[id].name}</Cut></button>)}
              </nav>
              <Cord plan={plan} at={SOCKETS.indexOf(site)} onPlug={(i) => plug(SOCKETS[i])} />
              {plan.win ? <button type="button" aria-label="The birds on the wire" onClick={startle} className="st-hand" style={put(plan.win)} /> : null}
              {narrow ? null : open}
              {drawer ? <Drawer kept={kept} web={web} style={put(plan.sheet)} onLetGo={(id) => { paperSound(true); keepPage(id, false); }} onClose={shut} /> : null}
            </div>
          </Hour.Provider>
        );
      }}
    </Room>
  );
}
