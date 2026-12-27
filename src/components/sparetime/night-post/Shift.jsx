import { useEffect, useRef, useState } from "react";
import Envelope from "@/components/sparetime/night-post/Envelope";
import { dawnSound, postSound, stampSound } from "@/lib/game-sounds";
import { NIGHTS } from "@/lib/night-post-letters";
import { hintFor, holesOf } from "@/lib/night-post";
import { aboutHole, holeOf } from "@/lib/night-post-people";
import { isSorted, keepNight, newNight, nightOf, putLetter, sendRound } from "@/lib/night-post-saved";

const SIDES = [["front", "Front"], ["back", "Back"], ["lamp", "By the lamp"]];
const RULES = ["Each letter is for one of the houses here. No house gets more than one in a night, and some get none.", "Read what’s left of the address. A smudge hides about as many letters as it’s wide.", "Then turn the letter over, or hold it against the lamp to see the shape of what’s inside. Compare that with what’s written under each house.", "If a letter could go to two houses, sort the others first.", "Press a house to put the letter there, and press it again to take the letter back. When they’re all in, send the round. Anything in the wrong hole comes back to your desk."];

/** One night: the letter in hand, the others waiting, and the pigeonholes. Saved after every move. */
export default function Shift({ night, post, onKeep, onOpen, onBack }) {
  const saved = nightOf(post, night.id);
  const { placed, back, sent } = saved;
  const holes = holesOf(night);
  const waiting = (from) => night.letters.map((_, index) => index).filter((index) => from[index] === undefined);
  const [hand, setHand] = useState(() => waiting(placed)[0] ?? null);
  const [side, setSide] = useState("front");
  const [said, setSaid] = useState(null);
  const headRef = useRef(null);
  const sorted = isSorted(night, saved);
  const wasSorted = useRef(sorted);
  const left = waiting(placed).length;

  useEffect(() => {
    if (sorted && !wasSorted.current) headRef.current?.focus();
    wasSorted.current = sorted;
  }, [sorted]);

  const keep = (next) => onKeep(keepNight(post, night.id, next));
  const pick = (letter, look = "front") => {
    setHand(letter);
    setSide(look);
  };
  const press = (id) => {
    const inside = Object.keys(placed).find((letter) => placed[letter] === id);
    setSaid(null);
    if (inside !== undefined) {
      if (sent.includes(Number(inside))) return;
      postSound(false);
      keep(putLetter(saved, inside, null));
      pick(Number(inside));
      return;
    }
    if (hand === null) return;
    postSound(true);
    const next = putLetter(saved, hand, id);
    keep(next);
    const rest = waiting(next.placed);
    pick(rest.find((letter) => letter > hand) ?? rest[0] ?? null);
  };
  const send = () => {
    if (left) return;
    const { wrong, night: next } = sendRound(night, saved);
    stampSound();
    if (!wrong.length) dawnSound();
    keep(next);
    pick(wrong[0] ?? null);
    setSaid(wrong.length === 1 ? `Letter ${wrong[0] + 1} came back. The others were right.` : `${wrong.length} letters came back. ${wrong.length === night.letters.length ? "Look at them again." : "The others were right."}`);
  };
  const hint = () => {
    const help = hintFor(night, placed);
    if (!help) return;
    setSaid(help.words);
    if (placed[help.letter] === undefined) pick(help.letter);
  };
  const again = () => {
    keep({ ...newNight(), done: true });
    setSaid(null);
    pick(0);
  };

  const head = (
    <div className="space-y-1">
      <button type="button" onClick={onBack} className="st-hand st-button st-button-quiet -ml-2.5">← The sorting room</button>
      <h3 ref={headRef} tabIndex={-1} className="font-display text-[1.375rem] leading-tight outline-none">{sorted ? `Night ${night.id}, by morning` : `Night ${night.id}: ${night.title}`}</h3>
    </div>
  );

  if (sorted) {
    const next = NIGHTS[NIGHTS.indexOf(night) + 1];
    return (
      <div className="mx-auto max-w-[42rem] space-y-5">
        {head}
        <p className="st-hand-ink text-[18px] leading-snug">{night.dawn}</p>
        <ul className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
          {night.letters.map(({ to, after }) => (
            <li key={to} className="space-y-1 py-3">
              <p className="font-semibold">{`${holeOf(to).who}, ${holeOf(to).name}`}</p>
              <p className="text-[15px] leading-relaxed">{after}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          {next ? <button type="button" onClick={() => onOpen(next.id)} className="st-hand st-button st-button-primary">{nightOf(post, next.id).done ? `Read night ${next.id}` : `Go to night ${next.id}`}</button> : null}
          <button type="button" onClick={onBack} className={`st-hand st-button ${next ? "" : "st-button-primary"}`}>Back to the sorting room</button>
          <button type="button" onClick={again} className="st-hand st-button st-button-quiet ml-auto">Sort it again</button>
        </div>
      </div>
    );
  }

  const letter = hand === null ? null : night.letters[hand];
  return (
    <div className="space-y-4">
      {head}
      <p className="st-hand-ink max-w-[46rem] text-[17px] leading-snug">{night.note}</p>
      <div className={`st-post-desk ${holes.length > 6 ? "is-wide" : ""}`}>
        <div className="st-post-now space-y-2">
          <div role="group" aria-label="Letters on the desk" className="flex min-h-[var(--st-touch)] items-center gap-1.5">
            {waiting(placed).map((index) => (
              <button key={index} type="button" aria-pressed={index === hand} aria-label={`Letter ${index + 1}`} onClick={() => { postSound(false); pick(index); }} className={`st-hand st-post-tab st-post-number ${index === hand ? "st-on" : ""}`}>{index + 1}</button>
            ))}
            {left ? null : <button type="button" onClick={send} className="st-hand st-button st-button-primary">Send the round</button>}
          </div>
          {letter ? (
            <>
              <Envelope letter={letter} number={hand + 1} side={side} />
              <div role="group" aria-label={`Ways to look at letter ${hand + 1}`} className="flex gap-1.5">
                {SIDES.map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={side === id} onClick={() => { if (side !== id) postSound(false); setSide(id); }} className={`st-hand st-post-tab flex-1 text-[15px] ${side === id ? "st-on" : ""}`}>{label}</button>
                ))}
              </div>
            </>
          ) : null}
          <div className="flex min-h-[var(--st-touch)] items-center justify-between gap-3">
            <p role="status" className="min-w-0 flex-1 text-[15px] leading-snug">{said ?? (left ? `${left} ${left === 1 ? "letter" : "letters"} on the desk.` : "Every letter has a house. Send the round when you’re happy with it.")}</p>
            {left ? <button type="button" onClick={hint} className="st-hand st-button flex-none">Hint</button> : null}
          </div>
        </div>
        <ul aria-label="Pigeonholes" className="st-holes">
          {holes.map((hole) => {
            const inside = Object.keys(placed).find((index) => placed[index] === hole.id);
            const delivered = inside !== undefined && sent.includes(Number(inside));
            const not = hand !== null && back[hand]?.includes(hole.id);
            return (
              <li key={hole.id}>
                <button type="button" aria-disabled={delivered || undefined} onClick={() => press(hole.id)} className={`st-hole ${delivered ? "cursor-default" : "st-hand"}`}>
                  <span className="min-w-0">
                    <span className="block font-semibold">{hole.name}</span>
                    <span className="block text-[15px]">{hole.who}</span>
                    <span className="block text-sm text-[var(--st-ink-soft)]">{aboutHole(hole, Number(night.id))}</span>
                    {not && inside === undefined ? <span className="block text-sm font-semibold">{`Letter ${hand + 1} came back from here.`}</span> : null}
                    {delivered ? <span className="block text-sm font-semibold">Delivered.</span> : null}
                  </span>
                  <span className="st-hole-box">{inside !== undefined ? <span className="st-hole-letter"><span className="sr-only">Holds letter </span>{Number(inside) + 1}</span> : null}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <details className="text-[15px]">
        <summary className="st-hand flex min-h-[var(--st-touch)] w-fit cursor-pointer items-center font-semibold underline underline-offset-4">How it’s done</summary>
        <div className="max-w-[46rem] space-y-2 pb-2">{RULES.map((text) => <p key={text}>{text}</p>)}</div>
      </details>
    </div>
  );
}
