import { useEffect, useRef } from "react";
import { chooseMove, computerToMove } from "@/lib/chess-computer";
import { outcome } from "@/lib/chess-logic";

const PAUSE = 500; // ms: long enough to see your own move land before the answer

/**
 * Plays the computer's turns. Each turn gets its own worker, which is stopped if
 * the game changes or Chess closes first, so a late answer is never played.
 */
export function useChessComputer(game, paused, onMove) {
  const latest = useRef(onMove);
  useEffect(() => {
    latest.current = onMove;
  });
  const thinking = !paused && computerToMove(game) && !outcome(game);

  useEffect(() => {
    if (!thinking) return;
    const { positions, opponent } = game;
    const started = performance.now();
    let timer = null;
    let worker = null;
    const answer = (move) => {
      timer = setTimeout(() => latest.current(move), Math.max(0, PAUSE - (performance.now() - started)));
    };
    // Without workers the page thinks for itself, a moment later so it can draw first.
    const thinkHere = () => {
      worker?.terminate();
      worker = null;
      timer = setTimeout(() => answer(chooseMove(positions, opponent.level)), 50);
    };
    try {
      worker = new Worker(new URL("../lib/chess-worker.js", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }) => answer(data);
      worker.onerror = thinkHere;
      worker.postMessage({ positions, level: opponent.level });
    } catch {
      thinkHere();
    }
    return () => {
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [game, thinking]);

  return thinking;
}
