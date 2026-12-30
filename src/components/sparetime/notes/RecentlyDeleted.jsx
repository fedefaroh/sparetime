import { useState } from "react";
import { pageName } from "@/lib/journals";

const day = (at) => new Date(at).toLocaleDateString("en-US", { month: "long", day: "numeric" });

/** What's in the basket. A page goes back where it was; only here can one be deleted for good, and it asks. */
export default function RecentlyDeleted({ notes, onRestore, onPurge }) {
  const [asking, setAsking] = useState(null);
  return (
    <section aria-label="Recently Deleted" className="st-notes-sheet">
      <h2>Recently Deleted</h2>
      {notes.length ? (
        <ul>
          {notes.map((note) => (
            <li key={note.id} className="border-t-2 border-[#0f0f0f2e] py-2">
              <p className="font-bold [overflow-wrap:anywhere]">{pageName(note)}</p>
              <p className="st-fine">Deleted {day(note.deletedAt)}</p>
              {asking === note.id ? (
                <div role="alertdialog" aria-label="Delete for good" className="st-notes-inks">
                  <p className="w-full pt-2">Delete it for good? It can’t be brought back.</p>
                  <button type="button" autoFocus onClick={() => setAsking(null)} className="st-hand st-notes-ink">Keep it</button>
                  <button type="button" onClick={() => onPurge(note.id)} className="st-hand st-notes-ink">Delete for good</button>
                </div>
              ) : (
                <div className="st-notes-inks">
                  <button type="button" onClick={() => onRestore(note)} className="st-hand st-notes-ink">Put it back</button>
                  <button type="button" onClick={() => setAsking(note.id)} className="st-hand st-notes-ink">Delete for good</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : <p>There’s nothing in here.</p>}
    </section>
  );
}
