import { useLayoutEffect, useRef, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import ArticlePage from "@/components/sparetime/internet/ArticlePage";
import SearchHome from "@/components/sparetime/internet/SearchHome";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { PAGES } from "@/lib/internet-pages";

/**
 * Internet: Sparetime's own closed archive. Navigation stays inside this window
 * as a small stack of pages; each page remembers its scroll position, so going
 * back (or following a link back) returns the reader to where they were.
 */
export default function InternetProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const positions = useRef({});
  const [stack, setStack] = useState([]); // [] is the search page
  const [moved, setMoved] = useState(false);
  const [query, setQuery] = useState("");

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
          backLabel={backLabel}
          onBack={back}
          onGo={go}
          focusHeading={moved}
        />
      )}
    </ProgramWindow>
  );
}