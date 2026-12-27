// Things being made in Just Drive, before they're saved: cars in the Garage, roads in the Road Maker. Each has its own
// draft, with what was changed and in what order, and it waits for you even after Sparetime is closed. No React.
const isId = (id) => Number.isSafeInteger(id) && id > 0;
const isWhen = (at) => Number.isSafeInteger(at) && at > 0;
const looks = ({ name, plan }) => ({ name, plan });

/**
 * How one kind of thing is kept while it's being made. A bench is { on: the one being worked on or null, tab, works: [{ id, name,
 * plan, past, next }] }, and one nobody's touched has no work. `most` is how many there can be, `steps` how many changes each can go
 * back over and `kept` how many of those are saved, `earlier` how many saved versions are kept, and `pack` makes a plan smaller to save.
 */
export function draftsOf({ tabs, most, steps, kept = steps, earlier: mostEarlier, tidyName, parsePlan, samePlan, nameFor, first, pack = (plan) => plan }) {
  const same = (one, other) => one.name === other.name && samePlan(one.plan, other.plan);
  const empty = () => ({ on: null, tab: tabs[0], works: [] });
  const look = (one) => (one?.plan && typeof one.plan === "object" && tidyName(typeof one.name === "string" ? one.name : "") ? [{ name: tidyName(one.name), plan: parsePlan(one.plan) }] : []);
  const readJson = (raw) => {
    try {
      return JSON.parse(raw);
    } catch {
      return null; // unreadable: what's saved is still there
    }
  };
  const packed = (one) => ({ ...one, plan: pack(one.plan) });

  function parse(raw) {
    const saved = readJson(raw);
    if (saved?.version !== 1) return empty();
    const seen = new Set();
    const list = (all) => (Array.isArray(all) ? all : []).flatMap(look).slice(-steps);
    const works = (Array.isArray(saved.works) ? saved.works : []).flatMap((work) => {
      const [now] = look(work);
      if (!now || !isId(work.id) || seen.has(work.id)) return [];
      seen.add(work.id);
      return [{ id: work.id, ...now, past: list(work.past), next: list(work.next) }];
    }).slice(0, most);
    return { on: isId(saved.on) ? saved.on : null, tab: tabs.includes(saved.tab) ? saved.tab : tabs[0], works };
  }
  const isSaved = (work, saved) => saved.some((one) => one.id === work.id && same(one, work));
  const last = (list, id, on) => (id === on || kept === steps ? list.slice(-kept).map(packed) : []);
  /** Only the one being worked on keeps its steps once it's saved; the others keep what isn't saved yet, and their steps too unless they're big. */
  const text = ({ on, tab, works }, saved) => JSON.stringify({
    version: 1, on, tab, works: works.filter((work) => work.id === on || !isSaved(work, saved)).map(({ past, next, ...work }) => ({ ...packed(work), past: last(past, work.id, on), next: last(next, work.id, on) })),
  });
  /** Every one as it is now, saved ones first: [{ id, name, plan, past, next, saved }]. `saved` is false with something unsaved. */
  function all({ works }, saved) {
    const fresh = works.filter(({ id }) => !saved.some((one) => one.id === id));
    return [...saved.map((one) => works.find(({ id }) => id === one.id) ?? { id: one.id, ...looks(one), past: [], next: [] }), ...fresh].map((work) => ({ ...work, saved: isSaved(work, saved) }));
  }
  const put = (bench, { id, name, plan, past, next }) => {
    const work = { id, name, plan, past: past.slice(-steps), next: next.slice(-steps) };
    return { ...bench, on: id, works: bench.works.some((one) => one.id === id) ? bench.works.map((one) => (one.id === id ? work : one)) : [...bench.works, work] };
  };
  return {
    empty, parse, text, isSaved, all, put,
    /** Changes one. `going` is true when it's more of the same change, which is one step however long it goes on. */
    change: (bench, work, now, going = false) => (same(work, now) ? bench : put(bench, { ...work, ...looks(now), past: going && work.past.length && !work.next.length ? work.past : [...work.past, looks(work)], next: [] })),
    undo: (bench, work) => (work.past.length ? put(bench, { ...work, ...work.past.at(-1), past: work.past.slice(0, -1), next: [...work.next, looks(work)] }) : bench),
    redo: (bench, work) => (work.next.length ? put(bench, { ...work, ...work.next.at(-1), past: [...work.past, looks(work)], next: work.next.slice(0, -1) }) : bench),
    /** Every one there is counts, saved or not. */
    isFull: (bench, saved) => all(bench, saved).length >= most,
    /** A new one, like `plan`. It's only a draft until it's saved. */
    start(bench, saved, plan = first, name = null) {
      const now = all(bench, saved);
      if (now.length >= most) return bench;
      return put(bench, { id: Math.max(0, ...now.map(({ id }) => id)) + 1, name: name && !now.some((one) => one.name === name) ? name : nameFor(now), plan: parsePlan(plan), past: [], next: [] });
    },
    /** Saves one as it is now, `at` this moment. How it was saved before is kept with it, to go back to. */
    save(saved, { id, name, plan }, at) {
      const before = saved.find((one) => one.id === id);
      if (!before) return saved.length >= most ? saved : [...saved, { id, name, plan, at }];
      if (same(before, { name, plan })) return saved;
      const change = (part) => saved.map((one) => (one.id === id ? { ...one, ...part } : one));
      if (samePlan(before.plan, plan)) return change({ name });
      const versions = before.earlier ?? [];
      // Cars from before there was a Save button were remembered when they were taken out.
      const since = before.at ?? versions.find((one) => samePlan(one.plan, before.plan))?.at ?? at;
      return change({ name, plan, at, earlier: [...versions.filter((one) => !samePlan(one.plan, before.plan)), { at: since, plan: before.plan }].slice(-mostEarlier) });
    },
    /** Takes one away and leaves the one beside it. `saved` are the saved ones with it still there. */
    clear(bench, saved, id) {
      const place = all(bench, saved).findIndex((one) => one.id === id);
      const next = { ...bench, works: bench.works.filter((work) => work.id !== id) };
      const left = all(next, saved.filter((one) => one.id !== id));
      return { ...next, on: (left[place] ?? left.at(-1))?.id ?? null };
    },
    /** What's been saved: [{ id, name, plan, at, earlier }], `at` being when, with anything damaged put right or left out. */
    parseSaved(raw, under) {
      const saved = readJson(raw);
      const seen = new Set();
      return (saved?.version === 1 && Array.isArray(saved[under]) ? saved[under] : []).flatMap((one) => {
        if (!isId(one?.id) || seen.has(one.id) || !one.plan || typeof one.plan !== "object") return [];
        seen.add(one.id);
        const earlier = (Array.isArray(one.earlier) ? one.earlier : []).filter((each) => each?.plan && typeof each.plan === "object" && isWhen(each.at)).slice(-mostEarlier).map(({ at, plan }) => ({ at, plan: parsePlan(plan) }));
        return [{ id: one.id, name: tidyName(typeof one.name === "string" ? one.name : "") || nameFor([]), plan: parsePlan(one.plan), ...(isWhen(one.at) ? { at: one.at } : {}), ...(earlier.length ? { earlier } : {}) }];
      }).slice(0, most);
    },
    savedText: (saved, under) => JSON.stringify({ version: 1, [under]: saved.map(({ earlier, ...one }) => ({ ...packed(one), ...(earlier ? { earlier: earlier.map(packed) } : {}) })) }),
    /** The versions one could go back to, the latest first: every one that isn't how it is now. */
    earlierOf: (one) => (one.earlier ?? []).filter(({ plan }) => !samePlan(plan, one.plan)).reverse(),
  };
}
