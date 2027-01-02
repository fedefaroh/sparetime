import GunMark from "@/components/sparetime/blackout/GunMark";
import { useMemo } from "react";
import { usePadInHand } from "@/components/sparetime/game/usePad";
import { LIGHT, actionOf, capOn, headOf } from "@/lib/blackout-words";

/** A key, or a button on a phone or a controller, as it looks under your finger. */
const Cap = ({ children, on }) => <kbd className="st-cap" data-on={on ? "true" : undefined}>{capOn(usePadInHand(), children)}</kbd>;

/** Top left: what there is to do, for as long as it takes to read, or what can't wait. */
export function Job({ line, urgent }) {
  const [head, rest] = headOf(line);
  return <p className="st-blackout-task" data-urgent={urgent ? "true" : undefined}><b>{head}</b>{rest ? <span>{rest}</span> : null}</p>;
}
/** Over your own things, low on the left: what's just happened, the newest at the bottom, so nothing ever moves but to make room. */
function List({ text }) {
  const list = useMemo(() => JSON.parse(text), [text]);
  return (
    <ul className="st-blackout-list">
      {list.map(({ at, by, of, gun, mine, who, text: said }) => (
        <li key={`${at} ${by ?? who ?? ""} ${of ?? said}`} data-mine={mine ? "true" : undefined}>
          {by ? <><b>{by}</b>{gun ? <GunMark kind={gun} /> : <span>quietly got</span>}<b>{of === "you" ? "You" : of}</b></> : <>{who ? <b>{who}</b> : null}<span>{said}</span></>}
        </li>
      ))}
    </ul>
  );
}

/** The one thing you can do right here, written on whatever you'd do it to: `hereRef` is what gets put there. While you're new to it, it's the next thing to learn, low down in the middle. */
export function Here({ line, lesson, hint, hereRef, fillRef }) {
  const { hold, keys, words } = actionOf(line);
  const learning = !line && lesson;
  return (
    <div ref={hereRef} className="st-blackout-here">
      {line ? (
        <p className="st-blackout-act" data-key={keys ? "true" : undefined}>
          {hold ? <span>Hold</span> : null}
          {keys ? <Cap>{keys}</Cap> : null}
          <b>{words}</b>
        </p>
      ) : learning ? (
        <p className="st-blackout-act st-blackout-learn">
          {lesson.map(([keys_, does]) => <span key={does}>{keys_.map((key) => <Cap key={key}>{key}</Cap>)}<b>{does}</b></span>)}
        </p>
      ) : hint ? <p className="st-blackout-act"><b>{hint}</b></p> : null}
      <i ref={fillRef} className="st-blackout-fill" />
    </div>
  );
}

/** Low on the left: you. How easily they can see you, and your torch. */
export function You({ list, light, torch, wanted, about, ours = null, theirs, touching, plain }) {
  return (
    <div className="st-blackout-you">
      <List text={list} />
      {ours === null ? null : [[ours, "You"], [theirs, "Them"]].map(([n, who], k) => <p key={who} className="st-blackout-side"><i data-band={k ? undefined : "true"} /><b>{n}</b><span>{who}</span></p>)}
      {about ? <p className="st-blackout-about">{about.split(", ").map((part) => <b key={part}>{part}</b>)}</p> : null}
      {plain ? null : <p className="st-blackout-light" data-light={light}><span className="st-blackout-bars"><i /><i /><i /></span><span>{LIGHT[light]}</span></p>}
      <p className="st-blackout-torch" data-on={torch ? "true" : undefined} data-wanted={wanted ? "true" : undefined}>{touching ? null : <Cap on={torch || wanted}>F</Cap>}<span>Torch</span></p>
    </div>
  );
}

/** Low on the right: what you're carrying, each with the key that uses it. */
export function Carried({ words, naming, touching }) {
  const { kind, rest, name, bottles, ammo, mag, spare, gun } = words;
  const needs = actionOf(gun);
  return (
    <div className="st-blackout-gun">
      <p className="st-blackout-name" data-on={gun || naming ? "true" : undefined}>{needs.keys && !touching ? <Cap on>{needs.keys}</Cap> : null}<span>{gun ? needs.words : name}</span></p>
      <p className="st-blackout-carried">
        {bottles === null ? null : <span className="st-blackout-slot" data-none={bottles ? undefined : "true"}>{touching ? null : <Cap>G</Cap>}<span className="st-blackout-bottles">{[0, 1, 2].map((i) => <i key={i} data-gone={i < bottles ? undefined : "true"} />)}</span></span>}
        <span className="st-blackout-slot">{touching ? null : <Cap>Q</Cap>}<GunMark kind={rest} /></span>
        <GunMark kind={kind} on />
      </p>
      <p className="st-blackout-rounds" data-low={ammo <= mag * 0.25 ? "true" : undefined}>
        <span style={{ "--all": mag, "--left": ammo }} data-many={mag > 24 ? "true" : undefined} />
        <b>{ammo}</b>
        {spare === null ? null : <small>{spare}</small>}
      </p>
    </div>
  );
}
