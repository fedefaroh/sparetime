// Puts the residents (bulletin-residents.js) in among whatever board is being read, online or
// kept in this browser. They live here, in front of the records: the server only knows their
// handles. No React.
import { matches, wordsOf } from "./bulletin.js";
import { RESIDENTS, findResident, isOn, residentPins, residentProfile } from "./bulletin-residents.js";

const newest = (a, b) => b.postedAt - a.postedAt;
const HOUR = 3_600_000;

/**
 * `source` with the residents in it, for a reader who came at `joinedAt`. `clock` gives the time.
 * A resident follows a reader back some hours after being followed, and only the reader sees it.
 */
export function withResidents(source, joinedAt, clock = Date.now) {
  const pins = () => residentPins(joinedAt, clock());
  const counted = async (list) => {
    const counts = list.length ? await source.counts(list.map(({ id }) => id)) : {};
    return list.map(({ said, ...pin }) => ({ ...pin, answers: said.length + (counts[pin.id] ?? 0) }));
  };
  /** Adds the residents' pins that fall inside a page. */
  const among = async (page, before, chosen) => {
    const mine = pins().filter((pin) => chosen(pin) && (!before || pin.postedAt < before) && (page.next === null || pin.postedAt >= page.next));
    return { ...page, posts: [...page.posts, ...(await counted(mine))].sort(newest) };
  };
  const fansOf = (follows) => follows.filter(({ handle, since }) => findResident(handle) && since + findResident(handle).back * HOUR <= clock()).map(({ handle }) => handle);
  const show = (handle) => residentProfile(handle, clock());

  return {
    ...source,
    async board(before, following) {
      const [page, follows] = await Promise.all([source.board(before, following), following ? source.follows() : []]);
      const chosen = new Set(follows.map(({ handle }) => handle));
      return among(page, before, ({ author }) => !following || chosen.has(author.handle));
    },
    async profile(handle, before) {
      const resident = findResident(handle);
      if (!resident) {
        const page = await source.profile(handle, before);
        if (!page.mine) return page;
        return { ...page, counts: { ...page.counts, followers: page.counts.followers + fansOf(await source.follows()).length } };
      }
      const own = pins().filter(({ author }) => author.handle === handle);
      const { followers } = await source.connections(handle);
      const near = RESIDENTS.filter(({ follows }) => follows.includes(handle)).length;
      return { profile: show(handle), mine: false, pinned: null, counts: { pins: own.length, following: resident.follows.length, followers: near + followers.length }, posts: await counted(own), next: null };
    },
    async connections(handle, mine = false) {
      const { following, followers } = await source.connections(handle);
      const resident = findResident(handle);
      const near = resident ? RESIDENTS.filter(({ follows }) => follows.includes(handle)).map((one) => one.handle) : mine ? fansOf(await source.follows()) : [];
      return {
        following: resident ? resident.follows.map(show) : following.map((person) => show(person.handle) ?? person),
        followers: [...near.map(show), ...followers],
      };
    },
    async people() {
      return { residents: RESIDENTS.map((resident) => ({ ...show(resident.handle), on: isOn(resident, clock()) })), others: await source.people() };
    },
    async find(raw) {
      const words = wordsOf(raw);
      if (!words.length) return [];
      const [found, near] = await Promise.all([source.find(raw), counted(pins().filter((pin) => matches(pin, words)))]);
      return [...found, ...near].sort(newest);
    },
    async pin(id) {
      const { pin, answers } = await source.pin(id);
      const near = pins().find((one) => one.id === id);
      if (!near) return { pin, answers };
      const all = [...near.said, ...answers].sort((a, b) => a.postedAt - b.postedAt);
      const { said, ...rest } = near;
      return { pin: { ...rest, answers: all.length }, answers: all };
    },
  };
}
