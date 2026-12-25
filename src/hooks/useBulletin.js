import { useCallback } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { deleteBulletinPost, getBoard, getBulletinProfile, getMyBulletin, logOnToBulletin } from "@/lib/bulletin-fns";

// Nothing refreshes behind the reader's back: the board changes when they ask it to.
const CALM = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false };
const nextPage = (last) => last.next ?? undefined;

/** Who this account is on Bulletin, whether it has logged on since the page opened, and the ways to change that. */
export function useBulletin() {
  const { user } = useAuth();
  const client = useQueryClient();
  const account = user?.id ?? null;
  const me = useQuery({ ...CALM, queryKey: ["bulletin", account, "me"], queryFn: async () => (await getMyBulletin()).profile, enabled: Boolean(account) });
  const visit = useQuery({ ...CALM, queryKey: ["bulletin", account, "visit"], queryFn: () => null, enabled: false, gcTime: Infinity });

  const setMe = useCallback((profile) => client.setQueryData(["bulletin", account, "me"], profile), [client, account]);
  const refresh = useCallback(
    () => Promise.all(["board", "profile"].map((part) => client.invalidateQueries({ queryKey: ["bulletin", account, part] }))),
    [client, account],
  );
  return {
    me,
    visit: visit.data ?? null,
    setMe,
    refresh,
    /** Asks the server; `enter` then shows the board. */
    logOn: useCallback(() => logOnToBulletin(), []),
    enter: useCallback((result) => client.setQueryData(["bulletin", account, "visit"], result), [client, account]),
    logOff: useCallback(() => {
      client.setQueryData(["bulletin", account, "visit"], null);
      for (const part of ["board", "profile"]) client.removeQueries({ queryKey: ["bulletin", account, part] });
    }, [client, account]),
    deletePost: useCallback(async (id) => {
      await deleteBulletinPost({ data: { id } });
      await refresh();
    }, [refresh]),
  };
}

export function useBoard() {
  const { user } = useAuth();
  return useInfiniteQuery({ ...CALM, queryKey: ["bulletin", user?.id, "board"], queryFn: ({ pageParam }) => getBoard({ data: { before: pageParam } }), initialPageParam: undefined, getNextPageParam: nextPage });
}

export function useBulletinProfile(handle) {
  const { user } = useAuth();
  return useInfiniteQuery({ ...CALM, queryKey: ["bulletin", user?.id, "profile", handle], queryFn: ({ pageParam }) => getBulletinProfile({ data: { handle, before: pageParam } }), initialPageParam: undefined, getNextPageParam: nextPage });
}
