import { useState } from "react";
import Care from "@/components/sparetime/bulletin/Care";
import EditProfile from "@/components/sparetime/bulletin/EditProfile";
import FollowButton from "@/components/sparetime/bulletin/FollowButton";
import Hung from "@/components/sparetime/bulletin/Hung";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import PageWall from "@/components/sparetime/bulletin/PageWall";
import Paper from "@/components/sparetime/bulletin/Paper";
import Post from "@/components/sparetime/bulletin/Post";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import Wallpaper from "@/components/sparetime/bulletin/Wallpaper";
import { useBulletinProfile } from "@/hooks/useBulletin";

/** One person's page: a wall of their own, the pin they keep at the top, and everything they have put up. */
export default function Profile({ joinedAt, handle, now, alone, follows, onFollow, onList, onChanging, onSave, onSaved, ...actions }) {
  const query = useBulletinProfile(joinedAt, handle);
  const [editing, setEditing] = useState(false);
  const [more, setMore] = useState(false);
  if (query.isPending) return <Strip role="status">One moment…</Strip>;
  if (query.isError && !query.data) return <Leaf className="st-big-leaf"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></Leaf>;
  const [first] = query.data.pages;
  if (!first.profile) return <Strip>Nobody here goes by @{handle}.</Strip>;
  const { profile, mine, pinned } = first;
  if (editing) return <EditProfile profile={profile} alone={alone} now={now} onChanging={onChanging} onSave={onSave} onCancel={() => setEditing(false)} onSaved={(saved) => { setEditing(false); onSaved(saved); }} />;
  const posts = query.data.pages.flatMap((page) => page.posts).filter(({ id }) => id !== pinned?.id); // already at the top
  return (
    <Wallpaper id={profile.wallpaper} className="st-wall st-fill">
      <PageWall profile={profile} counts={first.counts} onList={onList}>
        {mine
          ? <button type="button" onClick={() => setEditing(true)} className="st-hand st-button">Change your page</button>
          : <><FollowButton person={profile} following={follows.has(handle)} onFollow={onFollow} /><button type="button" aria-expanded={more} aria-label={`More about ${profile.name || profile.handle}`} onClick={() => setMore(!more)} className="st-hand st-button">More</button></>}
      </PageWall>
      {more ? <Leaf of="care" className="st-big-leaf"><Care kind="page" id={handle} person={profile} care={actions.care} onClose={() => setMore(false)} /></Leaf> : null}
      <section aria-label={mine ? "Your pins" : "Their pins"} className="st-wall-pins">
        {pinned ? <div className="st-wall-kept"><Strip as="h3">Kept at the top</Strip><Post post={pinned} now={now} kept dated {...actions} /></div> : null}
        {posts.length ? <Hung>{posts.map((post) => <Paper key={post.id} post={post} now={now} onOpen={actions.onOpen} />)}</Hung> : pinned ? null : <Strip>{mine ? "You haven’t pinned anything up yet." : "Nothing pinned up yet."}</Strip>}
        {query.hasNextPage ? <button type="button" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()} className="st-hand st-button">{query.isFetchingNextPage ? "Reading…" : "Older pins"}</button> : null}
        {query.isFetchNextPageError ? <Strip role="alert">Those didn’t load. Try again.</Strip> : null}
      </section>
    </Wallpaper>
  );
}
