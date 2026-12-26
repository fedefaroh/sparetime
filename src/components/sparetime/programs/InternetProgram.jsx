import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useHydrated, useNavigate, useSearch } from "@tanstack/react-router";
import Bar from "@/components/sparetime/internet/Bar";
import Directory from "@/components/sparetime/internet/Directory";
import Results from "@/components/sparetime/internet/Results";
import SitePage from "@/components/sparetime/internet/SitePage";
import { useProgramReset } from "@/components/sparetime/ProgramReset";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMinute } from "@/hooks/useMinute";
import { PAGES } from "@/lib/internet-pages";
import { readInternetSnapshot } from "@/lib/internet-snapshot";
import { keepPage, loadInternet, useInternetStore, wentTo } from "@/lib/internet-store";
import { START, askedFor, goBack, goForward, packed, placeOf, somewhere, visit } from "@/lib/internet-web";
import { createActivationGuard } from "@/lib/program-activation";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { isRegisteredProgram } from "@/lib/program-registry";
import { currentEntryReturn, markCurrentEntry, peekReturn, stageReturn, takeReturn } from "@/lib/program-return";

const readSnapshot = (raw) => {
  const place = readInternetSnapshot(raw, PAGES);
  return place && { trail: place.stack.length ? { past: place.stack, ahead: place.ahead } : START, positions: place.positions };
};

/**
 * Internet: a small web that belongs to Sparetime. The bar at the top works the same
 * everywhere; under it is the directory, a page of a site, or what a search found. Back and
 * Forward stay inside this window, and each place keeps its scroll position. Where someone is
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

  const web = { go, been };
  const page = Object.hasOwn(PAGES, place) ? PAGES[place] : null;
  const isKept = kept.includes(place);
  return (
    <ProgramWindow title="Internet" onClose={closeProgram} flush>
      <div className="flex h-full min-h-0 flex-col">
        <Bar
          key={place}
          place={place}
          canBack={trail.past.length > 1}
          canForward={trail.ahead.length > 0}
          onBack={() => move(goBack)}
          onForward={() => move(goForward)}
          onGo={go}
          kept={isKept}
          onKeep={page ? () => keepPage(place, !isKept) : null}
        />
        {saved ? null : <p role="status" className="border-b border-[var(--st-line)] px-4 py-2 text-sm">This device isn’t saving, so kept pages last only until you leave.</p>}
        <div ref={pageRef} onScroll={noteSoon} className="min-h-0 flex-1 overflow-auto overscroll-contain">
          {page ? (
            <SitePage key={place} page={page} now={now} web={web} headingRef={headingRef} fresh={!seen.current.has(place)} onAction={openProgram} place={() => packed(trail, positions.current)} />
          ) : place === "home" ? (
            <Directory now={now} web={web} kept={kept} headingRef={headingRef} onSomewhere={() => go(somewhere(been, place))} />
          ) : (
            <Results key={place} asked={askedFor(place)} web={web} headingRef={headingRef} />
          )}
        </div>
      </div>
    </ProgramWindow>
  );
}
