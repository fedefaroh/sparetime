import { useCallback, useMemo } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import * as fns from "@/lib/bulletin-fns";
import { guestBulletin } from "@/lib/bulletin-guest";
import { withResidents } from "@/lib/bulletin-world";

// The online board, shaped like guestBulletin so the screens don't need to know which it is.
const online = {
  me: async () => (await fns.getMyBulletin()).profile,
  arrive: () => fns.logOnToBulletin(),
  board: (before, following = false) => fns.getBoard({ data: { before, following } }),
  profile: (handle, before) => fns.getBulletinProfile({ data: { handle, before } }),
  save: ({ name, about, away, picture, signature, station, wallpaper, frame, plate, light, hold, keeps, facts }) => fns.saveBulletinProfile({ data: { name, about, away, picture, signature, station, wallpaper, frame, plate, light, hold, keeps, facts } }),
  follows: () => fns.getFollows(),
  follow: (handle, on) => fns.followOnBulletin({ data: { handle, on } }),
  connections: (handle) => fns.getConnections({ data: { handle } }),
  people: () => fns.getBulletinPeople(),
  find: (words) => fns.findOnBulletin({ data: { words } }),
  blocks: () => fns.getBlocks(),
  block: (handle, on) => fns.blockOnBulletin({ data: { handle, on } }),
  report: ({ kind, id, reason, note }) => fns.reportOnBulletin({ data: { kind, id, reason, note } }),
  settle: ({ kind, id, down }) => fns.settleOnBulletin({ data: { kind, id, down } }),
  pause: (handle, days) => fns.pauseOnBulletin({ data: { handle, days } }),
  pocket: () => fns.getPocket(),
  putInPocket: (id, on) => fns.putInPocket({ data: { id, on } }),
  pin: (id) => fns.getBulletinPin({ data: { id } }),
  counts: (ids) => fns.getAnswerCounts({ data: { ids } }),
  answer: (id, text) => fns.answerOnBulletin({ data: { id, text } }),
  removeAnswer: (id) => fns.deleteBulletinAnswer({ data: { id } }),
  write: (draft) => fns.writeBulletinPost({ data: draft }),
  keep: (id) => fns.pinBulletinPost({ data: { id } }),
  remove: (id) => fns.deleteBulletinPost({ data: { id } }),
};

// Nothing refreshes behind the reader's back: the board changes when they ask it to.
const CALM = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, networkMode: "always" };
const nextPage = (last) => last.next ?? undefined;

/** Which records: the account's own online when signed in, else the ones kept in this browser. */
function useAccount() {
  const { user } = useAuth();
  return { account: user?.id ?? "guest", source: user ? online : guestBulletin };
}

/** Who is here and since when, and everything they can do. `ready` waits until the account is known. */
export function useBulletin(ready) {
  const { account, source } = useAccount();
  const client = useQueryClient();
  const key = useCallback((...part) => ["bulletin", account, ...part], [account]);
  const me = useQuery({ ...CALM, queryKey: key("me"), queryFn: source.me, enabled: ready });
  // A visit lasts until this page closes, so opening the window again doesn't move the line.
  const visit = useQuery({ ...CALM, gcTime: Infinity, queryKey: key("visit"), queryFn: source.arrive, enabled: ready && Boolean(me.data) });
  const follows = useQuery({ ...CALM, queryKey: key("follows"), queryFn: source.follows, enabled: ready && Boolean(visit.data) });
  const pocket = useQuery({ ...CALM, queryKey: key("pocket"), queryFn: async () => (await source.pocket()).ids, enabled: ready && Boolean(visit.data) });
  const blocks = useQuery({ ...CALM, queryKey: key("blocks"), queryFn: source.blocks, enabled: ready && Boolean(visit.data) });
  const actions = useMemo(() => {
    const refresh = () => client.invalidateQueries({ queryKey: key("read") });
    const setMe = (profile) => client.setQueryData(key("me"), profile);
    const then = (act, worked) => async (...given) => {
      const result = await act(...given);
      if (worked(result)) await refresh();
      return result;
    };
    return {
      setMe,
      write: then(source.write, ({ post }) => post),
      keep: then(source.keep, () => true),
      remove: then(source.remove, () => true),
      answer: then(source.answer, ({ answer }) => answer),
      removeAnswer: then(source.removeAnswer, () => true),
      async follow(handle, on) {
        const result = await source.follow(handle, on);
        if (!result.problem) {
          await client.invalidateQueries({ queryKey: key("follows") });
          refresh();
        }
        return result;
      },
      async block(handle, on) {
        const result = await source.block(handle, on);
        if (!result.problem) {
          await Promise.all(["blocks", "follows"].map((part) => client.refetchQueries({ queryKey: key(part) })));
          await refresh();
        }
        return result;
      },
      report: source.report,
      settle: then(source.settle ?? (() => {}), () => true),
      pause: then(source.pause ?? (() => {}), () => true),
      async putInPocket(id, on) {
        const result = await source.putInPocket(id, on);
        if (result.problem) throw new Error(result.problem);
        await client.invalidateQueries({ queryKey: key("pocket") });
        client.invalidateQueries({ queryKey: key("read", "pocket") });
      },
      async save(details) {
        const result = await source.save(details);
        if (result.profile) {
          setMe(result.profile);
          refresh();
        }
        return result;
      },
    };
  }, [client, key, source]);
  return { alone: account === "guest", me, visit, follows: useMemo(() => new Set(follows.data?.map(({ handle }) => handle)), [follows.data]), pocket: useMemo(() => new Set(pocket.data), [pocket.data]), blocks: blocks.data ?? [], ...actions };
}

/** Reading the world as it is for someone who came at `joinedAt`. Everything read is kept until something changes it. */
function useWorld(joinedAt) {
  const { account, source } = useAccount();
  const client = useQueryClient();
  const world = useMemo(() => withResidents(source, joinedAt, Date.now, () => client.ensureQueryData({ ...CALM, queryKey: ["bulletin", account, "blocks"], queryFn: source.blocks })), [source, joinedAt, client, account]);
  return { world, key: (...part) => ["bulletin", account, "read", ...part] };
}
export function useBoard(joinedAt, following) {
  const { world, key } = useWorld(joinedAt);
  return useInfiniteQuery({ ...CALM, queryKey: key("board", following), queryFn: ({ pageParam }) => world.board(pageParam, following), initialPageParam: undefined, getNextPageParam: nextPage });
}
export function useBulletinProfile(joinedAt, handle) {
  const { world, key } = useWorld(joinedAt);
  return useInfiniteQuery({ ...CALM, queryKey: key("profile", handle), queryFn: ({ pageParam }) => world.profile(handle, pageParam), initialPageParam: undefined, getNextPageParam: nextPage });
}
export function useConnections(joinedAt, handle, mine) {
  const { world, key } = useWorld(joinedAt);
  return useQuery({ ...CALM, queryKey: key("connections", handle), queryFn: () => world.connections(handle, mine) });
}
export function usePeople(joinedAt) {
  const { world, key } = useWorld(joinedAt);
  return useQuery({ ...CALM, staleTime: 60_000, queryKey: key("people"), queryFn: world.people });
}
export function useFind(joinedAt, words) {
  const { world, key } = useWorld(joinedAt);
  return useQuery({ ...CALM, queryKey: key("find", words), queryFn: () => world.find(words) });
}
/** The owner's desk. The server refuses anyone else. */
export function useDesk() {
  const { account } = useAccount();
  return useQuery({ ...CALM, queryKey: ["bulletin", account, "read", "desk"], queryFn: () => fns.getDesk() });
}
export function usePocket(joinedAt) {
  const { world, key } = useWorld(joinedAt);
  return useQuery({ ...CALM, queryKey: key("pocket"), queryFn: world.pocket });
}
export function usePin(joinedAt, id) {
  const { world, key } = useWorld(joinedAt);
  return useQuery({ ...CALM, queryKey: key("pin", id), queryFn: () => world.pin(id) });
}
