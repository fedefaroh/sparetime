import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useHydrated, useNavigate, useSearch } from "@tanstack/react-router";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import ArticlePage from "@/components/sparetime/internet/ArticlePage";
import SearchHome from "@/components/sparetime/internet/SearchHome";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { PAGES } from "@/lib/internet-pages";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { createActivationGuard } from "@/lib/program-activation";
import { isRegisteredProgram } from "@/lib/program-registry";
import { currentEntryReturn, markCurrentEntry, peekReturn, stageReturn, takeReturn } from "@/lib/program-return";
import { readInternetSnapshot } from "@/lib/internet-snapshot";

const readSnapshot = (raw) => readInternetSnapshot(raw, PAGES);

/**
 * Internet: Sparetime's own closed archive. Navigation stays inside this window
 * as a small stack of pages; each page remembers its scroll position, so going
 * back (or following a link back) returns the reader to where they were. When
 * the reader leaves through an article link, the place is kept so coming back
 * from that program restores the same page and position.
 */
export default function InternetProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const bodyRef = useRef(null);
  const [activate] = useState(createActivationGuard);
  // Memory first; after a refresh elsewhere, this entry's own return target.
  // History state is read only once hydrated (client navigation such as
  // browser Back), so a server-rendered first paint always matches.
  const hydrated = useHydrated();
  const [restored] = useState(() =>
    readSnapshot(peekReturn("internet") ?? (hydrated ? currentEntryReturn() : null)),
  );
  const positions = useRef(restored?.positions ?? {});
  const { page: asked } = useSearch({ strict: false }); // an article someone shared
  const [stack, setStack] = useState(restored?.stack ?? (typeof asked === "string" && Object.hasOwn(PAGES, asked) ? [asked] : [])); // [] is the search page
  const [moved, setMoved] = useState(Boolean(restored));
  const [query, setQuery] = useState(restored?.query ?? "");
  // Pages whose text has already come in; a restored page counts as seen.
  const seenPages = useRef(new Set(restored?.stack?.length ? [restored.stack[restored.stack.length - 1]] : []));

  useEffect(() => {
    takeReturn("internet");
  }, []);

  const currentId = stack[stack.length - 1] ?? "home";
  const previousId = stack[stack.length - 2];

  useLayoutEffect(() => {
    bodyRef.current?.scrollTo({ top: positions.current[currentId] ?? 0 });
  }, [currentId]);

  const remember = () => {
    positions.current[currentId] = bodyRef.current?.scrollTop ?? 0;
  };
  const open = (id) => {
    remember();
    delete positions.current[id];
    setMoved(true);
    setStack((s) => [...s, id]);
  };
  const back = () => {
    remember();
    setMoved(true);
    setStack((s) => s.slice(0, -1));
  };
  const go = (id) => (previousId === id ? back() : open(id));

  // Leave for another program. Its history entry records this article as the
  // origin, so Close (or Back) there returns to the same page and position.
  const openProgram = (programId) => {
    remember();
    const restore = { stack, query, positions: { ...positions.current } };
    const origin = { kind: "program", programId: "internet", restore };
    if (!isValidDestination(programId, origin, isRegisteredProgram)) return;
    // One opening per burst of clicks or taps, released even if navigation fails.
    activate(async () => {
      stageReturn("internet", restore);
      markCurrentEntry(restore);
      await navigate({ to: "/program/$programId", params: { programId }, state: openedFrom(origin) });
    });
  };

  const backLabel = previousId ? `Back to ${PAGES[previousId].title}` : "Back to search";

  return (
    <ProgramWindow title="Internet" bodyRef={bodyRef} onClose={closeProgram}>
      {currentId === "home" ? (
        <SearchHome
          query={query}
          onQuery={setQuery}
          startOpen={moved}
          onOpen={open}
          onAbout={() => open("about")}
        />
      ) : (
        <ArticlePage
          key={currentId}
          page={PAGES[currentId]}
          pageId={currentId}
          seen={seenPages.current}
          backLabel={backLabel}
          onBack={back}
          onGo={go}
          onAction={openProgram}
          focusHeading={moved}
        />
      )}
    </ProgramWindow>
  );
}