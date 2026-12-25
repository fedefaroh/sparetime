import { useCallback, useEffect, useRef, useState } from "react";
import { SOURCES, acquirePlayback, releasePlayback } from "@/lib/playback";
import { createSignalPlayer } from "@/lib/signal-player";

/**
 * The tape machine: one recording at a time. It holds the shared playback slot while a tape
 * runs, so Radio waits, and gives it back when the tape stops, ends, or the window closes.
 */
export function useSignalDesk() {
  const [tape, setTape] = useState(null); // the id of the tape now running
  const [problem, setProblem] = useState("");
  const player = useRef(null);

  const rest = useCallback(() => {
    setTape(null);
    releasePlayback(SOURCES.signalRoom);
  }, []);
  const stop = useCallback(() => {
    player.current?.stop();
    rest();
  }, [rest]);

  const play = async (id, mix) => {
    setProblem("");
    setTape(id);
    acquirePlayback(SOURCES.signalRoom);
    let running = false;
    try {
      player.current ??= createSignalPlayer({ onEnd: rest });
      running = await player.current.play(id, mix);
    } catch {
      // No sound in this browser: said below.
    }
    if (running || !player.current) return;
    stop();
    setProblem("This browser didn’t start the sound. Press Play again, or turn on Describe the sounds.");
  };

  useEffect(
    () => () => {
      player.current?.close();
      player.current = null;
      releasePlayback(SOURCES.signalRoom);
    },
    [],
  );

  return {
    tape,
    problem,
    play,
    stop,
    toggle: (id, mix) => (tape === id ? stop() : play(id, mix)),
    setMix: (mix) => player.current?.setMix(mix),
    level: () => player.current?.level() ?? 0,
  };
}
