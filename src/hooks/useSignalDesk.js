import { useCallback, useEffect, useRef, useState } from "react";
import { SOURCES, acquirePlayback, releasePlayback } from "@/lib/playback";
import { routeFor } from "@/lib/signal-room-script";

const NO_OUTPUT = "No output is switched on. Turn on the Desk speaker or Headphones.";

/**
 * The receiver. One audio element and one run token: every new action stops
 * whatever is running first, so two recordings can never play together. Holds
 * the shared playback slot for the whole excerpt and gives it back when it
 * stops, finishes, or the window closes.
 */
export function useSignalDesk() {
  const [settings, setSettings] = useState({ channel: 1, speaker: true, headphones: false });
  const [playing, setPlaying] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [reached, setReached] = useState(false);
  const [notice, setNotice] = useState("");

  const audioRef = useRef(null);
  const tokenRef = useRef(0);
  const cancelRef = useRef(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const halt = useCallback(() => {
    tokenRef.current += 1;
    cancelRef.current?.();
    cancelRef.current = null;
    audioRef.current?.pause();
  }, []);

  const playFile = (src) =>
    new Promise((resolve) => {
      if (!audioRef.current) audioRef.current = new Audio();
      const audio = audioRef.current;
      cancelRef.current = () => resolve("cancel");
      audio.onended = () => resolve("ended");
      audio.onerror = () => resolve("error");
      audio.src = src;
      audio.play().catch((err) => {
        if (err?.name !== "AbortError") resolve("error");
      });
    });

  const wait = (ms) =>
    new Promise((resolve) => {
      const timer = setTimeout(() => resolve("ended"), ms);
      cancelRef.current = () => {
        clearTimeout(timer);
        resolve("cancel");
      };
    });

  const begin = useCallback(
    async (next) => {
      halt();
      const mine = tokenRef.current;
      const route = routeFor(next);
      setNotice("");
      if (route.kind === "none") {
        setPlaying(false);
        releasePlayback(SOURCES.signalRoom);
        setNotice(NO_OUTPUT);
        return;
      }
      acquirePlayback(SOURCES.signalRoom);
      setPlaying(true);
      if (route.kind === "transmission") setReached(true);

      let result = "ended";
      for (const step of route.steps) {
        if (mine !== tokenRef.current) return;
        if (step.line) setRevealed((r) => ({ ...r, [step.line.id]: true }));
        result = step.src ? await playFile(step.src) : await wait(step.silence);
        if (mine !== tokenRef.current) return;
        if (result === "error") break;
      }
      setPlaying(false);
      releasePlayback(SOURCES.signalRoom);
      if (result === "error") setNotice("This recording could not be loaded.");
    },
    [halt],
  );

  // Leaving the window: stop, free the audio element and the shared slot.
  useEffect(
    () => () => {
      halt();
      const audio = audioRef.current;
      if (audio) {
        audio.onended = null;
        audio.onerror = null;
        audio.removeAttribute("src");
      }
      releasePlayback(SOURCES.signalRoom);
    },
    [halt],
  );

  // Changing a setting while playing retunes straight away.
  const change = (patch) => {
    const next = { ...settingsRef.current, ...patch };
    setSettings(next);
    if (playing) begin(next);
    else setNotice("");
  };

  return {
    ...settings,
    playing,
    revealed,
    reached,
    notice,
    setChannel: (channel) => change({ channel }),
    toggleSpeaker: () => change({ speaker: !settingsRef.current.speaker }),
    toggleHeadphones: () => change({ headphones: !settingsRef.current.headphones }),
    togglePlay: () => {
      if (playing) {
        halt();
        setPlaying(false);
        releasePlayback(SOURCES.signalRoom);
      } else {
        begin(settingsRef.current);
      }
    },
    replayTransmission: () => {
      const next = { channel: 3, speaker: false, headphones: true };
      setSettings(next);
      begin(next);
    },
  };
}