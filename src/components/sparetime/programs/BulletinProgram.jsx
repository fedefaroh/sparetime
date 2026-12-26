import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import Board from "@/components/sparetime/bulletin/Board";
import Compose from "@/components/sparetime/bulletin/Compose";
import Join from "@/components/sparetime/bulletin/Join";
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
 * Bulletin: short posts, newest first, with an end. It opens straight onto the board: signed
 * in, that is the one shared online; without an account, one kept in this browser alone.
 * Whose page is open lives in this history entry's search (?who=), so a refresh lands on it.
 */
export default function BulletinProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const auth = useAuth();
  const state = accountState(auth);
  const { alone, me, visit, setMe, write, save, pin, remove } = useBulletin(state === "guest" || state === "signed-in");
  const now = useMinute()?.getTime() ?? Date.now();
  const [writing, setWriting] = useState(Boolean(search.write)); // another program can send something here to be shared
  const topRef = useRef(null);
  const who = typeof search.who === "string" ? search.who : null;
  const profile = me.data;

  const show = (handle) => {
    setWriting(false);
    navigate({ to: "/program/$programId", params: { programId: "bulletin" }, search: handle ? { who: handle } : {}, replace: true, state: true });
  };
  // In braces: browsers now return a promise from scrolling, which React would take for a clean-up.
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [who, writing]);

  let inside;
  if (state === "error") inside = <Trouble onRetry={() => auth.refresh().catch(() => {})} />;
  else if (me.isError) inside = <Trouble busy={me.isFetching} onRetry={() => me.refetch()} />;
  else if (visit.isError) inside = <Trouble busy={visit.isFetching} onRetry={() => visit.refetch()} />;
  else if (me.isSuccess && !profile) inside = <Join onJoined={setMe} />;
  else if (!profile || !visit.data) inside = <p role="status" className="py-8 text-center text-[15px] text-[var(--st-ink-soft)]">One moment…</p>;
  else {
    const { lastVisit } = visit.data;
    const place = writing ? "write" : who === profile.handle ? "me" : who ? "other" : "board";
    const tab = (id, label, press) => (
      <button type="button" aria-current={place === id ? "page" : undefined} onClick={press} className={`st-hand st-button ${place === id ? "st-on" : ""}`}>{label}</button>
    );
    inside = (
      <div ref={topRef} className="scroll-mt-4 space-y-5">
        <Masthead>@{profile.handle}{lastVisit ? `. Last here ${dayOf(lastVisit, now)}.` : ". Your first visit."}</Masthead>
        <nav aria-label="Bulletin" className="flex flex-wrap gap-2">
          {tab("board", "Board", () => show(null))}
          {tab("me", "Your page", () => show(profile.handle))}
          {tab("write", "New post", () => setWriting(true))}
        </nav>
        {place === "write" ? (
          <Compose profile={profile} now={now} alone={alone} onWrite={write} onCancel={() => setWriting(false)} onPosted={() => show(null)} />
        ) : who ? (
          <Profile key={who} handle={who} now={now} alone={alone} onDelete={remove} onPin={pin} onSave={save} onSaved={(next) => next.handle !== who && show(next.handle)} />
        ) : (
          <Board alone={alone} lastVisit={lastVisit} now={now} onPerson={show} onWrite={() => setWriting(true)} onDelete={remove} onPin={pin} />
        )}
        {alone ? <p className="border-t border-[var(--st-line)] pt-3 text-sm leading-snug text-[var(--st-ink-soft)]">You’re here without an account, so your posts stay on this device and only you can see them.</p> : null}
      </div>
    );
  }

  return (
    <ProgramWindow title="Bulletin" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[40rem]">{inside}</div>
    </ProgramWindow>
  );
}
