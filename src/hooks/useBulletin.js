import { useCallback, useMemo } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { deleteBulletinPost, getBoard, getBulletinProfile, getMyBulletin, logOnToBulletin, pinBulletinPost, saveBulletinProfile, writeBulletinPost } from "@/lib/bulletin-fns";
import { guestBulletin } from "@/lib/bulletin-guest";

// The online board, shaped like guestBulletin so the screens don't need to know which it is.
const online = {
  me: async () => (await getMyBulletin()).profile,
  arrive: () => logOnToBulletin(),
  board: (before) => getBoard({ data: { before } }),
  profile: (handle, before) => getBulletinProfile({ data: { handle, before } }),
  save: ({ name, about, away, picture, signature, station, wallpaper }) => saveBulletinProfile({ data: { name, about, away, picture, signature, station, wallpaper } }),
  pin: (id) => pinBulletinPost({ data: { id } }),
  write: (draft) => writeBulletinPost({ data: draft }),
  remove: (id) => deleteBulletinPost({ data: { id } }),
};

// Nothing refreshes behind the reader's back: the board changes when they ask it to.
const CALM = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, networkMode: "always" };
const nextPage = (last) => last.next ?? undefined;

/** The account's own board when signed in, else the one kept in this browser. */
function useSource() {
  const { user } = useAuth();
  return { account: user?.id ?? "guest", source: user ? online : guestBulletin };
}

/** Who is here and since when, and everything they can do. `ready` waits until the account is known. */
export function useBulletin(ready) {
  const { account, source } = useSource();
  const client = useQueryClient();
  const key = useCallback((...part) => ["bulletin", account, ...part], [account]);
  const me = useQuery({ ...CALM, queryKey: key("me"), queryFn: source.me, enabled: ready });
  // A visit lasts until this page closes, so opening the window again doesn't move the line.
  const visit = useQuery({ ...CALM, gcTime: Infinity, queryKey: key("visit"), queryFn: source.arrive, enabled: ready && Boolean(me.data) });
  const actions = useMemo(() => {
    const refresh = () => Promise.all(["board", "profile"].map((part) => client.invalidateQueries({ queryKey: key(part) })));
    const setMe = (profile) => client.setQueryData(key("me"), profile);
    return {
      setMe,
      async write(draft) {
        const result = await source.write(draft);
        if (result.post) refresh();
        return result;
      },
      async save(details) {
        const result = await source.save(details);
        if (result.profile) {
          setMe(result.profile);
          refresh();
        }
        return result;
      },
      async pin(id) {
        await source.pin(id);
        await refresh();
      },
      async remove(id) {
        await source.remove(id);
        await refresh();
      },
    };
  }, [client, key, source]);
  return { alone: account === "guest", me, visit, ...actions };
}

export function useBoard() {
  const { account, source } = useSource();
  return useInfiniteQuery({ ...CALM, queryKey: ["bulletin", account, "board"], queryFn: ({ pageParam }) => source.board(pageParam), initialPageParam: undefined, getNextPageParam: nextPage });
}

export function useBulletinProfile(handle) {
  const { account, source } = useSource();
  return useInfiniteQuery({ ...CALM, queryKey: ["bulletin", account, "profile", handle], queryFn: ({ pageParam }) => source.profile(handle, pageParam), initialPageParam: undefined, getNextPageParam: nextPage });
}
