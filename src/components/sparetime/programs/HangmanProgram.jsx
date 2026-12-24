import { useCallback, useEffect, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { HANGMAN_DIFFICULTIES, guess, maskedWord, newRound } from "@/lib/hangman-logic";

const STATS_KEY = "sparetime.hangman.stats";
const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");
const BASE = "st-hand inline-flex min-h-[2.5rem] items-center justify-center border border-[var(--st-border-strong)] px-3 text-sm disabled:cursor-not-allowed disabled:opacity-45";
const OFF = "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]";
const BTN = `${BASE} ${OFF}`;

function readStats() {
  try {
    const value = JSON.parse(readStoredString(STATS_KEY) ?? "{}");
    return { wins: Number(value.wins) || 0, losses: Number(value.losses) || 0, streak: Number(value.streak) || 0, best: Number(value.best) || 0 };
  } catch {
    return { wins: 0, losses: 0, streak: 0, best: 0 };
  }
}

export default function HangmanProgram() {
  const closeProgram = useCloseProgram();
  const [difficulty, setDifficulty] = useState("easy");
  const [round, setRound] = useState(() => newRound("easy"));
  const [stats, setStats] = useState(readStats);

  const start = useCallback((nextDifficulty = difficulty) => {
    setDifficulty(nextDifficulty);
    setRound((current) => newRound(nextDifficulty, Math.random, current.word));
  }, [difficulty]);

  const play = useCallback((letter) => setRound((current) => guess(current, letter)), []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (/^[a-z]$/i.test(event.key)) play(event.key);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [play]);

  useEffect(() => {
    if (round.status === "playing") return;
    setStats((current) => {
      const next = round.status === "won"
        ? { ...current, wins: current.wins + 1, streak: current.streak + 1, best: Math.max(current.best, current.streak + 1) }
        : { ...current, losses: current.losses + 1, streak: 0 };
      writeStoredString(STATS_KEY, JSON.stringify(next));
      return next;
    });
  }, [round.status]);

  const finished = round.status !== "playing";
  const guessed = new Set([...round.guessed, ...round.wrong]);

  return (
    <ProgramWindow title="Hangman" onClose={closeProgram} desktopWidth="48rem">
      <div className="mx-auto w-full max-w-[38rem] space-y-5">
        <header className="space-y-2">
          <p className="font-display text-[1.6rem]">Hangman</p>
          <p className="text-sm text-[var(--st-ink-soft)]">Find the word before the last line is drawn.</p>
        </header>
        <div className="flex flex-wrap gap-2" aria-label="Difficulty">
          {Object.entries(HANGMAN_DIFFICULTIES).map(([id, option]) => (
            <button key={id} type="button" className={`${BASE} ${difficulty === id ? "st-on" : OFF}`} onClick={() => start(id)} aria-pressed={difficulty === id}>{option.label}</button>
          ))}
        </div>
        <section className="space-y-5 rounded-[var(--st-radius-lg)] border border-[var(--st-line)] p-5 text-center" aria-live="polite">
          <p className="text-sm text-[var(--st-ink-soft)]">{round.attempts} attempts remaining</p>
          <p className="font-display text-3xl tracking-[0.22em]" aria-label="Hidden word">{finished && round.status === "lost" ? round.word : maskedWord(round)}</p>
          <p className="min-h-6 text-sm">{round.status === "won" ? "You found it." : round.status === "lost" ? "The word got away." : "Choose a letter."}</p>
          <div className="mx-auto grid max-w-[28rem] grid-cols-7 gap-2">
            {LETTERS.map((letter) => (
              <button key={letter} type="button" className={`${BTN} min-h-[2.25rem] px-1 uppercase`} disabled={finished || guessed.has(letter)} onClick={() => play(letter)} aria-label={`Guess ${letter}`}>{letter}</button>
            ))}
          </div>
          {finished ? <button type="button" className={BTN} onClick={() => start()}>New round</button> : null}
        </section>
        <footer className="flex flex-wrap justify-between gap-2 text-sm text-[var(--st-ink-soft)]">
          <span>Wins {stats.wins} · Losses {stats.losses}</span>
          <span>Streak {stats.streak} · Best {stats.best}</span>
        </footer>
      </div>
    </ProgramWindow>
  );
}
