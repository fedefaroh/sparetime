import { useEffect, useMemo, useState } from "react";
import ClockDock from "@/components/sparetime/ClockDock";
import RadioDock from "@/components/sparetime/RadioDock";
import Desk from "@/components/sparetime/notes/Desk";
import FoundPages from "@/components/sparetime/notes/FoundPages";
import JournalMaker from "@/components/sparetime/notes/JournalMaker";
import NotesRecovery from "@/components/sparetime/notes/NotesRecovery";
import OpenJournal from "@/components/sparetime/notes/OpenJournal";
import RecentlyDeleted from "@/components/sparetime/notes/RecentlyDeleted";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { findPages, journalOf } from "@/lib/journals";
import { drawDesk, planDesk } from "@/lib/notes-desk";
import { exportNote, exportPages } from "@/lib/notes-export";
import { changeJournal, createJournal, createNote, deleteNote, dropBlank, isActive, loadNotes, moveNote, purgeNote, removeJournal, restoreNote, selectNote, updateNote, useNotesStore } from "@/lib/notes-store";
import { HOUR } from "@/lib/wood";

const NOT_SAVED = "That couldn’t be saved on this device, so nothing was changed.";
const DESK = { at: "desk" };
const LOOSE = "Loose pages";

/**
 * Notes: a desk with journals on it. A person makes their own, choosing the cover, what's set into it, its paper and its
 * name; pages that aren't in one are loose. Everything written goes straight to the store, so closing never loses any of it.
 */
export default function NotesProgram() {
  const store = useNotesStore();
  const close = useCloseProgram();
  const openFrom = useOpenFrom("notes");
  const [view, setView] = useState(DESK); // { at: desk | open | make | basket, journal, page, fresh }
  const [typed, setTyped] = useState("");
  const [notice, setNotice] = useState(null); // { text, undo? }

  useEffect(() => {
    loadNotes();
  }, []);

  const { journals } = store;
  const notes = useMemo(() => store.notes.filter(isActive).sort((a, b) => b.updatedAt - a.updatedAt), [store.notes]);
  const deleted = useMemo(() => store.notes.filter((note) => !isActive(note)).sort((a, b) => b.deletedAt - a.deletedAt), [store.notes]);
  const isIn = (id) => (note) => journalOf(note, journals) === id;
  const last = notes.find(({ id }) => id === store.selectedId);
  const found = useMemo(() => (typed.trim() ? findPages(store.notes, typed) : null), [store.notes, typed]);

  const journal = journals.find(({ id }) => id === view.journal) ?? null;
  const pages = view.at === "open" ? notes.filter(isIn(journal?.id ?? null)) : [];
  const current = pages.find(({ id }) => id === store.selectedId) ?? null;
  const name = journal?.name ?? LOOSE;

  /** Goes somewhere else. A page that was started and never written on isn't kept. */
  const go = (next, says = null) => {
    if (view.fresh) dropBlank(view.fresh);
    setNotice(says);
    setTyped("");
    setView(next);
  };
  const open = (id) => {
    const inside = notes.filter(isIn(id));
    go({ at: "open", journal: id });
    if (inside.length && !inside.some((note) => note.id === store.selectedId)) selectNote(inside[0].id);
  };
  const openPage = (id, where = view.journal) => {
    go({ at: "open", journal: where, page: true });
    selectNote(id);
  };
  const done = (ok, next, says) => (ok ? go(next, says) : setNotice({ text: NOT_SAVED }));

  const actions = {
    add: () => {
      go({ at: "open", journal: view.journal, page: true });
      const fresh = createNote(journal?.id ?? null);
      setView({ at: "open", journal: journal?.id ?? null, page: true, fresh });
    },
    open: (id) => openPage(id),
    change: () => go({ at: "make", journal: journal.id }),
    exportAll: () => exportPages(name, pages),
    export: () => exportNote(current),
    write: (words) => updateNote(current.id, words),
    move: (to) => (moveNote(current.id, to) ? setView({ at: "open", journal: to, page: true }) : setNotice({ text: NOT_SAVED })),
    remove: () => {
      const { id } = current;
      if (view.fresh === id && !`${current.title}${current.body}`.trim()) return go({ at: "open", journal: view.journal });
      return done(deleteNote(id), { at: "open", journal: view.journal }, { text: "It’s in Recently Deleted.", undo: () => { restoreNote(id); openPage(id); } });
    },
  };
  const make = (look) => {
    const id = journal ? (changeJournal(journal.id, look) ? journal.id : null) : createJournal(look);
    done(id, { at: "open", journal: id });
  };
  const takeApart = (withPages) => done(removeJournal(journal.id, withPages), DESK);
  const restore = (note) => done(restoreNote(note.id), { at: "open", journal: journalOf(note, journals), page: true });

  /** What the way back does before it leaves. */
  const step = (plan) => {
    if (found) return () => setTyped("");
    if (view.at === "open" && view.page && !plan.two) return () => go({ at: "open", journal: view.journal });
    if (view.at === "make" && journal) return () => go({ at: "open", journal: journal.id });
    return view.at === "desk" ? null : () => go(DESK);
  };
  const leave = () => {
    if (view.fresh) dropBlank(view.fresh);
    close();
  };

  const finder = (className) => (
    <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Find" aria-label="Find a page" autoComplete="off" className={`${className} cursor-text`} />
  );
  const docks = <><RadioDock /><ClockDock onOpen={() => openFrom("clock", { focus: null }, { view: "timers" })} rest={null} /></>;
  const heading = found ? "Notes, found" : view.at === "open" ? `Notes, ${name}` : view.at === "make" ? (journal ? `Notes, change ${name}` : "Notes, a new journal") : "Notes";

  return (
    <Room programId="notes" title="Notes" heading={heading} planOf={planDesk} draw={drawDesk} foot={false} shrinks onStep={step} onClose={leave}>
      {({ plan, place, part }) => {
        const paper = HOUR[part].paper;
        const ready = store.phase === "ready";
        const onDesk = !ready || found || view.at === "desk" || view.at === "basket";
        return (
          <div style={{ "--paper": `rgb(${paper} ${paper} ${paper})` }}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}>{docks}</div> : null}
            {ready && plan.find ? <div style={place(plan.find)}>{finder("st-find st-notes-finder")}</div> : null}
            {onDesk ? (
              <div className="st-notes-desk" style={place(plan.area)}>
                {store.phase === "unreadable" ? <NotesRecovery raw={store.raw} /> : null}
                {ready && !plan.find && view.at === "desk" ? <div className="st-notes-desk-find">{plan.docks ? null : docks}{notes.length ? finder("st-inlay") : null}</div> : null}
                {!ready ? null : found ? (
                  <FoundPages pages={found} nameOf={(note) => journals.find(({ id }) => id === note.journal)?.name ?? LOOSE} onOpen={(note) => openPage(note.id, journalOf(note, journals))} />
                ) : view.at === "basket" ? (
                  <RecentlyDeleted notes={deleted} onRestore={restore} onPurge={(id) => purgeNote(id) || setNotice({ text: NOT_SAVED })} />
                ) : (
                  <Desk plan={plan} journals={journals} pagesIn={(id) => notes.filter(isIn(id)).length} lastId={last ? journalOf(last, journals) : null} thrown={deleted.length} onMake={() => go({ at: "make" })} onOpen={open} onBasket={() => go({ at: "basket" })} />
                )}
              </div>
            ) : view.at === "make" ? (
              <JournalMaker key={view.journal ?? "new"} plan={plan} place={place} journal={journal} pages={journal ? notes.filter(isIn(journal.id)).length : 0} onDone={make} onRemove={takeApart} />
            ) : (
              <OpenJournal key={view.journal ?? "loose"} plan={plan} place={place} paper={paper} journal={journal} journals={journals} name={name} pages={pages} current={current} onePage={Boolean(view.page && current)} fresh={Boolean(view.fresh) && view.fresh === current?.id} saveStatus={store.saveStatus} actions={actions} />
            )}
            {notice ? (
              <div role="status" className="st-notes-slip" style={place({ x: Math.max(6, Math.round(plan.w / 2) - 90), y: plan.h - 38, w: Math.min(180, plan.w - 12), h: 28 })}>
                <span>{notice.text}</span>
                {notice.undo ? <button type="button" onClick={notice.undo} className="st-hand st-notes-ink">Put it back</button> : <button type="button" onClick={() => setNotice(null)} className="st-hand st-notes-ink">All right</button>}
              </div>
            ) : null}
          </div>
        );
      }}
    </Room>
  );
}
