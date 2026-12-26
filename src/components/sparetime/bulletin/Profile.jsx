import { useState } from "react";
import Care from "@/components/sparetime/bulletin/Care";
import EditProfile from "@/components/sparetime/bulletin/EditProfile";
import FollowButton from "@/components/sparetime/bulletin/FollowButton";
import PageHead from "@/components/sparetime/bulletin/PageHead";
import Post from "@/components/sparetime/bulletin/Post";
import Posts from "@/components/sparetime/bulletin/Posts";
import Wallpaper from "@/components/sparetime/bulletin/Wallpaper";
import { useBulletinProfile } from "@/hooks/useBulletin";

/** One person's page: who they are, who they know, the pin they keep at the top, and everything they have put up. */
export default function Profile({ joinedAt, handle, now, alone, follows, onFollow, onList, onPocketed, onSave, onSaved, ...actions }) {
  const query = useBulletinProfile(joinedAt, handle);
  const [editing, setEditing] = useState(false);
  const [more, setMore] = useState(false);
  const first = query.data?.pages[0];
  if (first && !first.profile) return <p className="py-8 text-center text-[15px]">Nobody here goes by @{handle}.</p>;
  if (editing) {
    return <EditProfile profile={first.profile} alone={alone} onSave={onSave} onCancel={() => setEditing(false)} onSaved={(profile) => { setEditing(false); onSaved(profile); }} />;
  }
  const mine = first?.mine;
  const papered = first && first.profile.wallpaper !== "none";
  const empty = <p className="py-8 text-center"><span className="st-datestamp">{mine ? "You haven’t pinned anything up yet." : "Nothing pinned up yet."}</span></p>;
  return (
    <Wallpaper id={first?.profile.wallpaper ?? "none"} className={`space-y-6 ${papered ? "st-papered" : ""}`}>
      {first ? (
        <PageHead profile={first.profile} counts={first.counts} onList={onList}>
          {mine
            ? <><button type="button" onClick={() => setEditing(true)} className="st-hand st-button">Change your page</button><button type="button" onClick={onPocketed} className="st-hand st-button">Your pocket{actions.pocket.size ? ` ${actions.pocket.size}` : ""}</button></>
            : <><FollowButton person={first.profile} following={follows.has(handle)} onFollow={onFollow} /><button type="button" aria-expanded={more} aria-label={`More about ${first.profile.name || first.profile.handle}`} onClick={() => setMore(!more)} className="st-hand st-button">More</button></>}
        </PageHead>
      ) : null}
      {more ? <Care kind="page" id={handle} person={first.profile} care={actions.care} onClose={() => setMore(false)} /> : null}
      {first?.pinned ? (
        <section aria-labelledby="kept-title" className="space-y-3">
          <h3 id="kept-title" className="text-center"><span className="st-datestamp">Kept at the top</span></h3>
          <Post post={first.pinned} now={now} kept dated {...actions} />
        </section>
      ) : null}
      <Posts query={query} now={now} empty={empty} keptId={first?.pinned?.id} {...actions} />
    </Wallpaper>
  );
}
