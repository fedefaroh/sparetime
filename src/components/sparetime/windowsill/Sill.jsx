import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import Thing from "@/components/sparetime/windowsill/Thing";
import { postSound, sillSound } from "@/lib/game-sounds";
import { TOOLS } from "@/lib/sill-room";
import { drawDrop } from "@/lib/sill-things";
import { createWindow, isDusk } from "@/lib/sill-window";
import { canWater, empty, facesOf, give, giftFor, move, pick, sow, turn, water } from "@/lib/windowsill";
import { weatherOn } from "@/lib/windowsill-draw";
import { PLANTS, plantOf, stageOf } from "@/lib/windowsill-plants";

const FAR = 7; // how far, in CSS pixels, a press moves before something's being carried
const NAMES = { water: "Water", pick: "Pick", turn: "Turn", give: "Give", dig: "Dig up", seeds: "Seeds", book: "Book" };
const WEATHER = { clear: "clear", cloud: "cloudy", rain: "raining" };
const about = (days) => (days < 0.6 ? "less than a day" : days < 1.5 ? "about a day" : `about ${Math.round(days)} days`);
const low = (kind) => plantOf(kind).name.toLowerCase();
const listed = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const seconds = () => performance.now() / 1000;

/** How a plant is doing, in words. */
function standing({ full, dry, water: left, toGo }) {
  if (full) return dry ? "Full grown, and it’ll stay that way. It doesn’t mind being dry." : "Full grown, and it’ll stay that way.";
  if (dry) return `Dry, so it’s waiting where it is, for as long as you like. With water, ${about(toGo)} to go.`;
  return `Growing, with ${about(toGo)} to go. The water will last ${about(left)}.`;
}
/** Which pot is under the pointer, going by how far along the sill it is. */
const potUnder = ({ clientX, clientY }, root) => { const at = [...root.querySelectorAll("[data-pot]")].findIndex((one) => { const box = one.getBoundingClientRect(); return clientX >= box.left && clientX < box.right && clientY >= box.top && clientY < box.bottom; }); return at < 0 ? null : at; };

/**
 * The window, the five pots, and the shelf. A tool does its work on the pot that's chosen when it's pressed, or on any pot it's
 * carried to. A packet of seeds is the same, and a pot can be carried along the sill to change places with another.
 */
export default function Sill({ plan, place, part, sill, views, now, news, still, at, chosen, onAt, onChoose, onKeep, onPage }) {
  const { scene, scale, pots, tools, packs } = plan;
  const [said, setSaid] = useState(() => (news.length ? `While you were away, the ${listed(news.map(({ kind }) => low(kind)))} came on.` : null));
  const [packet, setPacket] = useState(null);
  const [asking, setAsking] = useState("give"); // what the question's about, when there is one
  const [carried, setCarried] = useState(null); // { id, packet }
  const [over, setOver] = useState(null);
  const [opened, setOpened] = useState(false);
  const [lampSet, setLampSet] = useState(null); // the lamp, once it's been touched
  const [redraw, setRedraw] = useState(0); // with nothing moving, a pot being carried is drawn again as it goes
  const rootRef = useRef(null), dragged = useRef(false), live = useRef(null), was = useRef("tools"), brushed = useRef(null);
  const date = useMemo(() => new Date(now), [now]), lampOn = lampSet ?? isDusk(date), faces = facesOf(sill);
  const glass = useMemo(() => createWindow(plan), [plan]);
  const paint = useCallback((target, time) => glass.paint(target, time / 1000, { views, faces: facesOf(sill), date, part, lampOn, opened, still, given: sill.given.map(({ to }) => to), redraw }), [glass, views, sill, date, part, lampOn, opened, still, redraw]);

  const view = views[chosen], pot = sill.pots[chosen], plant = pot && plantOf(pot.kind), gift = pot && giftFor(sill, pot.kind);
  const thirsty = sill.pots.flatMap((one, index) => (one && !views[index].full && canWater(one, now) ? [index] : []));
  const rest = thirsty.length > 0 && !thirsty.includes(chosen); // nothing to do for this one, but there is for others

  // What's opened has the focus, and when it's shut the pot has it back.
  useEffect(() => {
    if (was.current === at) return;
    was.current = at;
    const to = at === "seeds" ? "[data-packet]" : at === "ask" ? "[data-keep]" : `[data-pot="${chosen}"]`;
    rootRef.current.querySelector(to)?.focus({ preventScroll: true });
  }, [at, chosen]);

  const choose = (index) => { onChoose(index); setSaid(null); };
  const act = (index, change, seen, words, bare = false) => { glass.show(index, seen, seconds(), bare ? { bare: true } : null); onKeep(change); sillSound(seen === "gone" ? "sow" : seen); setSaid(words); };
  const pour = (index, carrying = false) => {
    const others = thirsty.filter((one) => one !== index).length;
    act(index, (from, time) => water(from, index, time), "water", others ? `Watered. ${others === 1 ? "One more" : `${others} more`} could do with some.` : "Watered.", carrying);
  };
  const plantIn = (index, kind) => { setPacket(null); onAt("tools"); onChoose(index); act(index, (from, time) => sow(from, index, kind, time), "sow", "Sown, and watered in."); };
  const openTin = () => {
    const free = sill.pots[chosen] ? sill.pots.findIndex((one) => !one) : chosen;
    if (free < 0) { setSaid("Every pot has something in it. Give one away, or dig one up, to make room."); return; }
    onChoose(free); setSaid(null); setPacket(null); postSound(false); onAt("seeds");
  };
  /** Why a tool has nothing to do for a pot, or null if it has. */
  const why = (tool, index) => {
    if (tool === "seeds" || tool === "book") return null;
    const one = sill.pots[index]; if (!one) return "There’s nothing in that pot yet. Try the seed tin.";
    const { full } = views[index], name = low(one.kind);
    if (tool === "water") return full ? `The ${name} is full grown. It doesn’t need any more.` : canWater(one, now) ? null : `The ${name} is damp enough.`;
    if (tool === "pick" || tool === "give") return full ? null : `The ${name} isn’t full grown yet.`;
    return null;
  };
  const use = (tool, index, carrying = false) => {
    if (tool === "seeds") { openTin(); return; }
    if (tool === "book") { onPage(sill.pots[index]?.kind ?? null); sillSound("turn"); onAt("book"); return; }
    if (tool === "water" && rest && !carrying) { thirsty.forEach((one) => glass.show(one, "water", seconds(), null)); onKeep((from, time) => thirsty.reduce((all, one) => water(all, one, time), from)); sillSound("water"); setSaid("All watered."); return; }
    if (index !== chosen) onChoose(index);
    const no = why(tool, index); if (no) { setSaid(no); return; }
    if (tool === "water") pour(index, carrying);
    else if (tool === "pick") act(index, (from, time) => pick(from, index, time), "pick", `${plantOf(sill.pots[index].kind).picked} It’s in the book.`);
    else if (tool === "turn") act(index, (from, time) => turn(from, index, time), "turn", "Turned round. It’ll lean back to the light, a day at a time.");
    else { setAsking(tool); setSaid(null); postSound(false); onAt("ask"); }
  };
  const answer = () => {
    onAt("tools");
    if (asking === "give") act(chosen, (from, time) => give(from, chosen, time), "gone", `${gift.words} There’s a light on at ${gift.house} tonight.`);
    else act(chosen, (from) => empty(from, chosen), "gone", `The ${low(pot.kind)} is out, and the pot’s ready.`);
  };
  const swap = (from, to) => { onKeep((all) => move(all, from, to)); onChoose(to); setSaid(null); sillSound("turn"); };
  const pressPot = (index) => { if (dragged.current) return; if (index !== chosen) choose(index); else if (!sill.pots[index]) { if (at !== "seeds") openTin(); } else glass.push(index, 7); };
  const pressPacket = (kind) => { if (dragged.current) return; if (packet === kind) plantIn(chosen, kind); else { setPacket(kind); postSound(false); } };
  useEffect(() => { live.current = { use, why, plantIn, swap, sill, nudge: () => still && setRedraw((n) => n + 1) }; });

  /** Something picked up and carried until it's let go: a tool, a packet, or `pot`, one of the pots. */
  const carry = (event, id, kind) => {
    if (event.button !== 0) return;
    const [x0, y0, pointer] = [event.clientX, event.clientY, event.pointerId], root = rootRef.current, done = new Set(); let away = false; dragged.current = false;
    const follow = (e) => {
      if (e.pointerId !== pointer || (!away && Math.hypot(e.clientX - x0, e.clientY - y0) < FAR)) return;
      e.preventDefault(); const box = root.getBoundingClientRect(), [x, y] = [e.clientX - box.left, e.clientY - box.top], on = potUnder(e, root);
      if (!away) { away = true; dragged.current = true; if (kind === "pot") { onChoose(id); setSaid(null); } else setCarried({ id, packet: kind === "packet" }); }
      if (kind === "pot") { glass.hold(id, Math.max(scene.x + 14, Math.min(scene.x + scene.w - 14, x / scale))); live.current.nudge(); }
      const flying = root.querySelector(".st-sill-carried"); if (flying) flying.style.translate = `${x}px ${y}px`;
      setOver(on); if (id === "water" && on !== null && !done.has(on) && !live.current.why("water", on)) { done.add(on); live.current.use("water", on, true); }
    };
    const drop = (e) => {
      if (e.pointerId !== pointer) return;
      window.removeEventListener("pointermove", follow); window.removeEventListener("pointerup", drop); window.removeEventListener("pointercancel", drop);
      if (!away) return;
      setCarried(null); setOver(null); setTimeout(() => { dragged.current = false; }, 0);
      const on = e.type === "pointerup" ? potUnder(e, root) : null; if (kind === "pot") { glass.hold(null); live.current.nudge(); if (on !== null && on !== id) live.current.swap(id, on); return; }
      if (on === null) return;
      if (kind === "packet") { if (live.current.sill.pots[on]) setSaid("There’s something in that pot already."); else live.current.plantIn(on, id); } else if (!done.size) live.current.use(id, on, true);
    };
    window.addEventListener("pointermove", follow, { passive: false }); window.addEventListener("pointerup", drop); window.addEventListener("pointercancel", drop);
  };
  /** A mouse going through the leaves moves them. */
  const brush = (event) => {
    if (event.pointerType !== "mouse" || still || event.buttons) return;
    const last = brushed.current, on = potUnder(event, rootRef.current); brushed.current = { x: event.clientX, on };
    if (last && on !== null && views[on]) { const box = rootRef.current.getBoundingClientRect(), y = (event.clientY - box.top) / scale, from = (event.clientX - box.left) / scale; if (Math.abs(from - pots[on].cx) < 16 * plan.k && y < scene.y + glass.soil) glass.push(on, Math.max(-3, Math.min(3, (event.clientX - last.x) * 0.12))); }
  };
  const keys = (event, index) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (!step) return;
    event.preventDefault(); const to = (index + step + pots.length) % pots.length; if (event.shiftKey) swap(index, to); else choose(to); rootRef.current.querySelector(`[data-pot="${to}"]`).focus({ preventScroll: true });
  };

  const seed = packet && plantOf(packet), title = at === "seeds" ? seed?.name ?? "The seed tin" : plant?.name ?? "An empty pot";
  const words = at === "seeds" ? (seed ? `${seed.line} ${seed.days} days, with water.` : "Choose a packet for the empty pot. It’s watered in for you.")
    : at === "ask" ? (asking === "give" ? `${gift?.who}, at ${gift?.house}, would have it. It goes to live there, and the pot’s free again.` : `Dig up the ${pot ? low(pot.kind) : "plant"}? It can’t be put back.`)
      : said ?? (pot ? null : "Open the seed tin and choose something to grow.");
  const toolArt = tools[TOOLS.indexOf(asking)].art, carriedBox = carried && (carried.packet ? packs[0].art : tools[TOOLS.indexOf(carried.id)].art), drop = plan.wide ? { w: 7, h: 9 } : plan.shape === "low" && plan.w > 400 ? { w: 5, h: 7 } : { w: 4, h: 6 };

  return (
    <div ref={rootRef} onPointerDownCapture={() => { dragged.current = false; }}>
      <div role="img" aria-label={`A window over the valley. It’s ${WEATHER[weatherOn(date)]} out.`} style={place(scene)}><Picture box={scene} scale={scale} paint={paint} idle={24} still={still} /></div>
      <div role="group" aria-label="The pots" onPointerMove={brush}>
        {pots.map((box, index) => {
          const one = views[index], kind = one && plantOf(one.kind);
          return (
            <button key={index} type="button" data-pot={index} aria-pressed={chosen === index} data-over={over === index || undefined} onClick={() => pressPot(index)} onKeyDown={(event) => keys(event, index)} onPointerDown={(event) => carry(event, index, "pot")} className="st-hand st-sill-pot" style={place(box)}>
              <b style={{ ...place({ x: box.plate.x - box.x, y: box.plate.y - box.y, w: box.plate.w, h: box.plate.h }) }}>{thirsty.includes(index) && plan.w >= 180 ? <Drawn {...drop} scale={scale} draw={drawDrop} /> : null}<span>{kind?.name ?? "Empty"}</span></b>
              <span className="sr-only">{one ? `. ${stageOf(kind, one.along)}${one.dry && !one.full ? " Dry." : ""}` : `, pot ${faces[index] + 1}`}</span>
            </button>
          );
        })}
      </div>
      <button type="button" aria-pressed={lampOn} aria-label="The lamp" onClick={() => { postSound(false); setLampSet(!lampOn); }} className="st-hand st-sill-spot" style={place(plan.lamp)} />
      <button type="button" aria-pressed={opened} aria-label="Open the window" onClick={() => { sillSound("turn"); setOpened(!opened); }} className="st-hand st-sill-spot" style={place(plan.handle)}><i aria-hidden="true" /></button>
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => glass.shoo(seconds())} className="st-hand" style={place({ x: plan.perch.x - 14, y: scene.y + plan.perch.y - 20, w: 28, h: 22 })} />
      <div className="st-sill-says" style={place(at === "tools" || at === "ask" ? plan.says : plan.read)}>
        <p><Cut>{title}</Cut></p>
        {at === "tools" && pot && !said ? <p>{stageOf(plant, view.along)}</p> : null}
        <p role="status">{words ?? standing(view)}</p>
      </div>
      {at === "tools" ? (
        <div role="group" aria-label="The shelf">
          {TOOLS.map((id, i) => {
            const all = id === "water" && rest, off = !all && why(id, chosen) !== null, ready = (id === "water" && (all || !off)) || (id === "pick" && !off) || (id === "seeds" && !pot);
            return (
              <button key={id} type="button" data-ready={ready || undefined} data-off={off || undefined} data-away={carried?.id === id || undefined} aria-disabled={off || undefined} aria-label={all ? "Water the rest" : id === "pick" && plant ? plant.pick : id === "book" ? "The book" : id === "seeds" ? "The seed tin" : plant ? `${{ water: "Water", turn: "Turn", give: "Give away", dig: "Dig up" }[id]} the ${low(pot.kind)}` : NAMES[id]} onClick={() => { if (!dragged.current) use(id, chosen); }} onPointerDown={id === "seeds" || id === "book" ? undefined : (event) => carry(event, id, "tool")} className="st-hand st-sill-thing" style={place(tools[i])}>
                <Thing id={id} box={tools[i].art} scale={scale} /><b style={{ height: tools[i].tag.h * scale }}>{all ? "Water rest" : NAMES[id]}</b>
              </button>
            );
          })}
        </div>
      ) : at === "seeds" ? (
        <>
          <div role="group" aria-label="Packets of seeds">
            {PLANTS.map(({ id, name }, i) => (
              <button key={id} type="button" data-packet="" aria-pressed={packet === id} data-ready={packet === id || undefined} data-away={carried?.id === id || undefined} onClick={() => pressPacket(id)} onPointerDown={(event) => carry(event, id, "packet")} className="st-hand st-sill-thing" style={place(packs[i])}>
                <Thing id={id} box={packs[i].art} scale={scale} packet up={packet === id} /><b style={{ height: packs[i].tag.h * scale }}>{name}</b>
              </button>
            ))}
          </div>
          <div className="st-bench-keys" data-fill style={place(plan.keys)}>
            <button type="button" onClick={() => onAt("tools")} className="st-hand st-button">Shut the tin</button>
            <button type="button" data-ready={seed ? "" : undefined} aria-disabled={!seed || undefined} onClick={() => seed && plantIn(chosen, packet)} className="st-hand st-button">Sow it</button>
          </div>
        </>
      ) : (
        <div role="group" aria-label={asking === "give" ? "Give it away?" : "Dig it up?"}>
          <div className="st-sill-asked" style={place(plan.ask.home)}><Thing id={asking} box={toolArt} scale={scale} /></div>
          <div className="st-bench-keys" data-fill style={place(plan.ask.yes)}><button type="button" onClick={answer} className="st-hand st-button">{asking === "give" ? "Give it" : "Dig it up"}</button></div>
          <div className="st-bench-keys" data-fill style={place(plan.ask.no)}><button type="button" data-keep="" data-ready="" onClick={() => onAt("tools")} className="st-hand st-button">Keep it</button></div>
        </div>
      )}
      {carried ? <div className="st-sill-carried" data-tip={(carried.id === "water" && over !== null) || undefined} aria-hidden="true"><Thing id={carried.id} box={carriedBox} scale={scale} packet={carried.packet} up /></div> : null}
      <p className="sr-only">Left and right go from pot to pot. With Shift, they move the pot along.</p>
    </div>
  );
}
