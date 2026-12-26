import { useState } from "react";
import EditProfile from "@/components/sparetime/bulletin/EditProfile";
import PageHead from "@/components/sparetime/bulletin/PageHead";
import Post from "@/components/sparetime/bulletin/Post";
import Posts from "@/components/sparetime/bulletin/Posts";
import { useBulletinProfile } from "@/hooks/useBulletin";

/** One person's page: who they are, the post they keep at the top, and everything they have posted. */
export default function Profile({ handle, now, alone, onSave, onSaved, onDelete, onPin }) {
  const query = useBulletinProfile(handle);
  const [editing, setEditing] = useState(false);
  const first = query.data?.pages[0];
  if (first && !first.profile) return <p className="py-8 text-center text-[15px]">Nobody here goes by @{handle}.</p>;
  if (editing) {
    return <EditProfile profile={first.profile} alone={alone} onSave={onSave} onCancel={() => setEditing(false)} onSaved={(profile) => { setEditing(false); onSaved(profile); }} />;
  }
  const mine = first?.mine;
  const empty = <p className="py-8 text-center text-[15px] text-[var(--st-ink-soft)]">{mine ? "You haven’t posted yet." : "No posts yet."}</p>;
  return (
    <div className="space-y-6">
      {first ? (
        <PageHead profile={first.profile}>
          {mine ? <button type="button" onClick={() => setEditing(true)} className="st-hand st-button">Change your page</button> : null}
        </PageHead>
      ) : null}
      {first?.pinned ? (
        <section aria-labelledby="pinned-title" className="space-y-3">
          <h3 id="pinned-title" className="text-center text-[15px] font-semibold">Pinned to this page</h3>
          <Post post={first.pinned} now={now} pinned dated onDelete={onDelete} onPin={onPin} />
        </section>
      ) : null}
      <Posts query={query} now={now} empty={empty} pinnedId={first?.pinned?.id} onDelete={onDelete} onPin={onPin} />
    </div>
  );
}
