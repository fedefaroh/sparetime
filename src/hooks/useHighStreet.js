import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LEANINGS, PLACES, ROUND, answerOffer, chooseJob, chooseSell, chooseStop, chooseWay, doUp, isLast, jobs, makeOffer, mine, next, offerHere, openShop, playOut, priceOf, ride, roll, walk, ways } from "@/lib/high-street-rules";
import { answered, anyoneLeft, arrival, askOwner, cap, clockWords, dayName, doing, done, ending, falling, indexOf, isSolo, jobActs, meaning, newsLine, ratesNews, riding, standing, tooDear, turnTitle, walking } from "@/lib/high-street-talk";
import { KEEPERS } from "@/lib/high-street-words";
import { WIDE, spot } from "@/lib/high-street-draw";
import { highStreetSound } from "@/lib/game-sounds";

const TAG = 1900; // how long money stays up over the street
export const TAKES = { open: 1100, paint: 1700 }; // a shop opening, and one being done up

/** Everything the picture shows that isn't in the rules: who's between places, the bus, money in the air, and a shop as it changes. */
export const createScene = (g) => ({ g, far: g?.seats.map((seat) => seat.at) ?? [], moving: null, bus: null, ways: [], hot: null, looking: null, shut: null, leaving: null, change: null, tags: [], town: null, follow() {} });

/**
 * Plays one street, `g`, from wherever it was left. The rules change `g` first, `onKeep` saves it, and then it's shown,
 * so leaving at any moment loses nothing and gains nothing. Gives back what to put under the picture (`view`), the
 * `scene` for the picture, and the things that can be pressed.
 */
export function useHighStreet(g, { still, onKeep, onOver }) {
  const scene = useMemo(() => createScene(g), [g]);
  const [view, setView] = useState({ title: "" });
  const [fast, setFast] = useState(false);
  const latest = useRef({});
  const answer = useRef(null); // what's waiting for something to be pressed
  const hurry = useRef(false);
  useEffect(() => {
    latest.current = { still, onKeep, onOver };
  });

  const setHurry = useCallback((on) => {
    hurry.current = on;
    setFast(on);
  }, []);
  const press = useCallback((value) => {
    const waiting = answer.current;
    if (!waiting) return;
    answer.current = null;
    waiting.done(value);
  }, []);
  /** A place pressed in the picture, when it's one of the choices. */
  const pressPlace = useCallback((at) => {
    const act = answer.current?.acts.find((one) => one.at === at);
    if (act) press(act.value);
  }, [press]);

  useEffect(() => {
    let live = true;
    const timers = new Set();
    const frames = { now: null };
    const after = (ms, then) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        then();
      }, ms);
      timers.add(timer);
    };
    // Once the street's been left, whatever was being waited for never comes, and nothing more happens.
    const wait = (ms) => new Promise((ok) => after(ms * (hurry.current ? 0.12 : 1), ok));
    const show = (what) => setView({ ...what, id: {} });
    const ask = (what, acts) => new Promise((ok) => {
      answer.current = { acts, done: ok };
      show({ ...what, acts });
    });
    const keep = () => latest.current.onKeep(g);
    const seat = () => g.seats[g.turn];
    const calm = () => latest.current.still;

    function tag(at, words) {
      const { x, y } = spot(at);
      const one = { x: Math.max(40, Math.min(WIDE - 40, x)), y: y - 74, words, born: performance.now() };
      scene.tags = [...scene.tags, one];
      after(TAG, () => {
        scene.tags = scene.tags.filter((other) => other !== one);
        if (calm()) setView((now) => ({ ...now }));
      });
    }
    async function stroll(steps) {
      const i = g.turn;
      const from = scene.far[i];
      if (!calm()) {
        scene.moving = i;
        await new Promise((ok) => {
          let walked = 0;
          let before = performance.now();
          const step = (now) => {
            const was = Math.floor(walked);
            walked = Math.min(steps, walked + (Math.max(0, now - before) / 1000) * (hurry.current ? 22 : 3.4));
            before = now;
            scene.far[i] = from + walked;
            scene.follow(Math.floor(scene.far[i]) % ROUND, false);
            if (Math.floor(walked) > was && !hurry.current) highStreetSound((from + Math.floor(walked)) % ROUND === 0 ? "clock" : "step");
            if (walked < steps) frames.now = requestAnimationFrame(step);
            else ok();
          };
          frames.now = requestAnimationFrame(step);
        });
        scene.moving = null;
      } else if (from + steps >= ROUND) highStreetSound("clock");
      scene.far[i] = (from + steps) % ROUND;
      scene.follow(Math.floor(scene.far[i]), !calm());
    }
    async function takeBus(at) {
      const i = g.turn;
      if (!calm() && !hurry.current) {
        const keepAt = scene.far[i];
        highStreetSound("bus");
        scene.far[i] = NaN; // aboard
        for (let x = WIDE + 30; x > spot(at).x; x -= 9) {
          scene.bus = x;
          scene.follow(at, false);
          await wait(22);
        }
        scene.far[i] = keepAt;
      }
      scene.far[i] = at;
      scene.follow(at, !calm());
      for (let x = scene.bus; x !== null; x = x > -50 ? x - 9 : null) {
        scene.bus = x;
        await wait(18);
      }
      scene.bus = null;
    }
    /** A shop opening or being done up, in front of everybody. */
    async function transform(kind, at) {
      scene.follow(at, !calm());
      highStreetSound(kind === "paint" && (calm() || hurry.current) ? "dab" : kind);
      if (calm() || !scene.town || hurry.current) return wait(500);
      scene.change = { kind, at, old: scene.town, from: performance.now() };
      await wait(TAKES[kind]);
      scene.change = null;
      return undefined;
    }

    /** A shop somebody already has: the offer, the answer, and the shutters going up again under new cloth. */
    async function deal(sale, head) {
      const { at } = seat();
      let sold = g.stage === "done"; // they'd said no once today already
      if (!sold) {
        const { acts, ...asked } = askOwner(g);
        const over = { ...head, inside: at, ...asked, say: asked.what };
        if (g.seats[sale.owner].person) sold = await ask({ ...over, theirs: false }, acts);
        else {
          show(over);
          await wait(1500);
          sold = chooseSell(g);
        }
        answerOffer(g, sold);
        keep();
      }
      const words = answered(g, sale, sold);
      show({ ...head, inside: at, ...words, say: `${words.what} ${words.keeper} says: ${words.says}` });
      if (!sold) return wait(2600);
      tag(at, `£${sale.price}`);
      await transform("open", at);
      await wait(1700);
      const { keeper } = PLACES[at];
      if (words.says !== KEEPERS[keeper].sold) {
        show({ ...head, inside: at, keeper, says: KEEPERS[keeper].sold, what: words.what });
        await wait(1900);
      }
      return undefined;
    }

    async function turn() {
      const me = seat().person;
      const lean = LEANINGS[seat().name];
      const title = turnTitle(g);
      const head = { title, theirs: !me };
      if (me) setHurry(false);
      scene.follow(seat().at, !calm());

      if (g.stage === "roll") {
        if (me) await ask({ ...head, what: standing(g), say: `${clockWords(g)}. ${newsLine(g)} ${title}.` }, [{ label: "Roll the dice", value: true }]);
        else {
          show(head);
          await wait(450);
        }
        roll(g);
        keep();
        show({ ...head, dice: g.dice, tumble: !calm() && !hurry.current });
        await wait(620);
      }

      if (g.stage === "walk") {
        const open = ways(g);
        let steps;
        if (me) {
          scene.ways = open;
          steps = await ask({ ...head, dice: g.dice, places: true }, open.map((way) => ({ label: cap(PLACES[way.to].name), small: meaning(g, way), num: way.steps, value: way.steps, at: way.to })));
          scene.ways = [];
          scene.hot = null;
        } else {
          await wait(250);
          ({ steps } = chooseWay(g, lean));
        }
        show({ ...head, dice: g.dice, what: walking(g, steps) });
        await stroll(steps);
        walk(g, steps);
        keep();
        const { passed = 0, rates = 0 } = g.out;
        if (passed) tag(0, `${passed < rates ? "-" : "+"}£${Math.abs(passed - rates)}`);
        if (passed || g.out.stall || g.out.paid) highStreetSound(g.out.paid || passed < rates ? "pay" : "coin");
      }

      if (g.stage === "bus") {
        const here = { ...head, inside: seat().at, ...arrival(g) };
        let id;
        if (me) {
          id = await ask(here, PLACES.map((place, at) => ({ place, at })).filter(({ place }) => place.shop).map(({ place, at }) => ({ label: cap(place.name), small: meaning(g, { to: at }).split(".")[0], value: place.id, at })));
          scene.hot = null;
        } else {
          show(here);
          await wait(900);
          ({ id } = chooseStop(g, lean));
        }
        show({ ...head, what: riding(g, id) });
        await takeBus(indexOf(id));
        ride(g, id);
        keep();
        if (g.out.paid) highStreetSound("pay");
      }

      let sale = null;
      if (g.stage === "job") {
        const { at } = seat();
        if (g.out.paid) tag(at, `£${g.out.paid}`);
        if (g.out.stall) tag(at, `+£${g.out.stall}`);
        const here = arrival(g);
        const scenery = { ...head, inside: at, ...here };
        let job;
        if (me) {
          const what = [here.what, tooDear(g)].filter(Boolean).join(" ");
          job = await ask({ ...scenery, what, say: `${what} ${here.keeper ? `${here.keeper} says: ` : ""}${here.says}` }, jobActs(g));
          scene.hot = null;
        } else {
          show({ ...scenery, say: here.what });
          await wait(here.what ? 1700 : 900);
          job = chooseJob(g, lean);
        }
        if (job?.offer) {
          sale = offerHere(g);
          makeOffer(g);
          keep();
        } else if (job?.open || job?.up) {
          const id = job.open ?? job.up;
          const cost = job.open ? priceOf(g, id) : jobs(g).up.find((one) => one.id === id).cost;
          const shop = { ...head, inside: indexOf(id), keeper: PLACES[indexOf(id)].keeper };
          const before = doing(g, job);
          if (job.open) openShop(g);
          else doUp(g, id);
          keep();
          show({ ...shop, says: before });
          await transform(job.open ? "open" : "paint", indexOf(id));
          const what = done(g, job, cost);
          show({ ...shop, says: KEEPERS[shop.keeper][job.open ? "opened" : "done"], what, say: what });
          await wait(me ? 2100 : 1700);
        }
      }
      if (g.stage === "offer") sale = offerHere(g); // asked just now, or before the street was left
      if (sale) await deal(sale, head);
    }

    /** Nobody at the table is still in, so the neighbours can be watched, or left to it. */
    async function leaveThemToIt(head) {
      if (await ask(head, [{ label: "Watch the rest", value: true }, { label: "Skip to the end", value: false }])) return;
      playOut(g);
      keep();
    }
    /** Somebody's out: down come their shutters, one after another, and then the shops are to let. */
    async function fall({ seat, shops }) {
      const { heading, at, keeper, says, what } = falling(g, g.fell);
      const head = { title: heading, inside: at, keeper, says, what, say: `${heading}. ${what} ${says}` };
      show(head);
      if (shops.length) {
        scene.leaving = Object.fromEntries(shops.map(({ id, ...shop }) => [id, shop]));
        scene.shut = new Set();
        await wait(500);
        for (const { id } of shops) {
          scene.shut = new Set([...scene.shut, id]);
          scene.follow(indexOf(id), !calm());
          highStreetSound("shut");
          show({ ...head, say: undefined });
          await wait(calm() ? 60 : 340);
        }
        await wait(900);
        scene.leaving = null;
        scene.shut = null;
      }
      if (g.over || !g.seats[seat].person) {
        show({ ...head, say: undefined });
        await wait(2400);
      } else if (anyoneLeft(g)) await ask(head, [{ label: "Carry on", value: true }]);
      else await leaveThemToIt(head);
    }

    async function close() {
      const { heading, said, winners, table } = ending(g);
      latest.current.onOver(g);
      scene.tags = [];
      scene.shut = new Set();
      setHurry(false);
      show({ radio: true, says: isLast(g) ? `${dayName(g.hour)} night, and there’s only one of you left. Lights out, everybody else.` : "Nine o’clock. Shutters down, everybody, and bring your tills.", closing: true });
      await wait(1200);
      for (const [at, { id, shop }] of PLACES.entries()) {
        if (!shop || g.shops[id].owner === null) continue;
        scene.shut = new Set([...scene.shut, id]);
        scene.follow(at, !calm());
        highStreetSound("shut");
        await wait(calm() ? 60 : 240);
      }
      // The best street stays lit. The last one standing has one light left on, in the best shop they have.
      const [light] = isLast(g) ? mine(g, winners[0]).sort((a, b) => g.shops[b].level - g.shops[a].level) : [];
      scene.shut = new Set([...scene.shut].filter((id) => (isLast(g) ? id !== light : !winners.includes(g.shops[id].owner))));
      highStreetSound("end");
      show({ title: heading, said, table, winners, ended: true, say: heading });
    }

    async function play() {
      await wait(0);
      if (!g.over && !anyoneLeft(g)) await leaveThemToIt({ title: isSolo(g) ? "You’re out" : "You’re all out", what: "The neighbours are still at it." });
      while (!g.over) {
        await turn();
        const { hour } = g;
        next(g);
        keep();
        if (g.fell) await fall(g.fell);
        if (!g.over && g.hour !== hour) {
          const says = [`${clockWords(g)}.`, ratesNews(g), newsLine(g)].filter(Boolean).join(" ");
          show({ radio: true, says, say: says });
          await wait(2200);
        }
      }
      await close();
    }
    play().catch((error) => {
      if (live) setTimeout(() => { throw error; }); // never swallowed
    });
    return () => {
      live = false;
      answer.current = null;
      timers.forEach(clearTimeout);
      cancelAnimationFrame(frames.now);
    };
  }, [g, scene, setHurry]);

  return { view, scene, fast, press, pressPlace, hurry: () => setHurry(true) };
}
