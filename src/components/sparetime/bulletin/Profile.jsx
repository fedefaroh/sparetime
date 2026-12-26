import { useState } from "react";
import EditProfile from "@/components/sparetime/bulletin/EditProfile";
import FollowButton from "@/components/sparetime/bulletin/FollowButton";
import PageHead from "@/components/sparetime/bulletin/PageHead";
import Post from "@/components/sparetime/bulletin/Post";
import Posts from "@/components/sparetime/bulletin/Posts";
import { useBulletinProfile } from "@/hooks/useBulletin";

/** One person's page: who they are, who they know, the pin they keep at the top, and everything they have put up. */
export default function Profile({ joinedAt, handle, now, alone, follows, onFollow, onList, onSave, onSaved, ...actions }) {
  const query = useBulletinProfile(joinedAt, handle);
  const [editing, setEditing] = useState(false);
  const first = query.data?.pages[0];
  if (first && !first.profile) return <p className="py-8 text-center text-[15px]">Nobody here goes by @{handle}.</p>;
  if (editing) {
    return <EditProfile profile={first.profile} alone={alone} onSave={onSave} onCancel={() => setEditing(false)} onSaved={(profile) => { setEditing(false); onSaved(profile); }} />;
  }
  const mine = first?.mine;
  const empty = <p className="py-8 text-center text-[15px] text-[var(--st-ink-soft)]">{mine ? "You haven’t pinned anything up yet." : "Nothing pinned up yet."}</p>;
  return (
    <div className="space-y-6">
      {first ? (
        <PageHead profile={first.profile} counts={first.counts} onList={onList}>
          {mine
            ? <button type="button" onClick={() => setEditing(true)} className="st-hand st-button">Change your page</button>
            : <FollowButton person={first.profile} following={follows.has(handle)} onFollow={onFollow} />}
        </PageHead>
      ) : null}
      {first?.pinned ? (
        <section aria-labelledby="kept-title" className="space-y-3">
          <h3 id="kept-title" className="text-center text-[15px] font-semibold">Kept at the top</h3>
          <Post post={first.pinned} now={now} kept dated {...actions} />
        </section>
      ) : null}
      <Posts query={query} now={now} empty={empty} keptId={first?.pinned?.id} {...actions} />
    </div>
  );
}
