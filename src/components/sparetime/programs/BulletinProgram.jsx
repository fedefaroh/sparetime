import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import Board from "@/components/sparetime/bulletin/Board";
import Compose from "@/components/sparetime/bulletin/Compose";
import Guest from "@/components/sparetime/bulletin/Guest";
import Join from "@/components/sparetime/bulletin/Join";
import LogOn from "@/components/sparetime/bulletin/LogOn";
import Masthead from "@/components/sparetime/bulletin/Masthead";
import Profile from "@/components/sparetime/bulletin/Profile";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useBulletin } from "@/hooks/useBulletin";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMinute } from "@/hooks/useMinute";
import { useAuth } from "@/lib/AuthContext";
import { accountState } from "@/lib/account";
import { dayOf } from "@/lib/bulletin";

/**
 * Bulletin: short posts between people with a Sparetime account. Newest first, with an end.
 * Whose page is open lives in this history entry's search (?who=), so a refresh lands on it.
 */
export default function BulletinProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const auth = useAuth();
  const { me, visit, setMe, logOn, enter, logOff, refresh, deletePost } = useBulletin();
  const now = useMinute()?.getTime() ?? Date.now();
  const [writing, setWriting] = useState(false);
  const [entering, setEntering] = useState(null); // the server's answer, held until the line has opened
  const topRef = useRef(null);
  const who = typeof search.who === "string" ? search.who : null;
  const state = accountState(auth);
  const profile = me.data;

  const show = (handle) => {
    setWriting(false);
    navigate({ to: "/program/$programId", params: { programId: "bulletin" }, search: handle ? { who: handle } : {}, replace: true, state: true });
  };
  // In braces: browsers now return a promise from scrolling, which React would take for a clean-up.
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [who, writing]);
  const dial = useCallback(async () => setEntering(await logOn()), [logOn]);
  const arrive = useCallback(() => enter(entering), [enter, entering]);

  const waiting = <p role="status" className="py-8 text-center text-[15px] text-[var(--st-ink-soft)]">One moment…</p>;
  let inside;
  if (state === "checking") inside = waiting;
  else if (state === "error") inside = <Trouble onRetry={() => auth.refresh().catch(() => {})} />;
  else if (state === "guest") inside = <Guest />;
  else if (me.isPending) inside = waiting;
  else if (me.isError) inside = <Trouble busy={me.isFetching} onRetry={() => me.refetch()} />;
  else if (!profile) inside = <Join onJoined={setMe} />;
  else if (!visit) inside = <LogOn profile={profile} onLogOn={dial} onDone={arrive} />;
  else {
    const place = writing ? "write" : who === profile.handle ? "me" : who ? "other" : "board";
    const tab = (id, label, press) => (
      <button type="button" aria-current={place === id ? "page" : undefined} onClick={press} className={`st-hand st-button ${place === id ? "st-on" : ""}`}>{label}</button>
    );
    inside = (
      <div ref={topRef} className="scroll-mt-4 space-y-4">
        <Masthead>
          @{profile.handle}{visit.lastVisit ? `. Last here ${dayOf(visit.lastVisit, now)}. ` : ". Your first visit. "}
          <button type="button" onClick={() => { show(null); logOff(); setEntering(null); }} className="st-hand min-h-[2rem] px-1 text-[var(--st-ink)] underline underline-offset-4">Log off</button>
        </Masthead>
        <nav aria-label="Bulletin" className="flex flex-wrap gap-2">
          {tab("board", "Everyone", () => show(null))}
          {tab("me", "Your page", () => show(profile.handle))}
          {tab("write", "New post", () => setWriting(true))}
        </nav>
        {place === "write" ? (
          <Compose profile={profile} onCancel={() => setWriting(false)} onPosted={() => { refresh(); show(null); }} />
        ) : who ? (
          <Profile key={who} handle={who} now={now} onDelete={deletePost} onSaved={(next) => { setMe(next); refresh(); }} />
        ) : (
          <Board lastVisit={visit.lastVisit} now={now} onPerson={show} onDelete={deletePost} />
        )}
      </div>
    );
  }

  return (
    <ProgramWindow title="Bulletin" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[40rem]">{inside}</div>
    </ProgramWindow>
  );
}
