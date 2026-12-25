import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SOURCES, acquirePlayback, releasePlayback } from "@/lib/playback";
import { buildChannelThreeMix } from "@/lib/line-mix";
import { useSignalLog } from "@/hooks/useSignalLog";
import { withAnswer, withHeard, withLine, withoutCase } from "@/lib/signal-log";
import { routeFor } from "@/lib/signal-room-script";
import { makeSound } from "@/lib/signal-sounds";

const NO_OUTPUT = "No output is switched on. Turn on the Desk speaker or Headphones.";

/**
 * The receiver. One audio element and one run token: every new action stops
 * whatever is running first, so two recordings can never play together. Holds
 * the shared playback slot for the whole excerpt and gives it back when it
 * stops, finishes, or the window closes. Also plays the investigation's
 * recordings (`playClip`) through the same element. What has been heard and
 * answered is kept in the saved log.
 */
export function useSignalDesk() {
  const [settings, setSettings] = useState({ channel: 1, speaker: true, headphones: false });
  const [playing, setPlaying] = useState(false);
  const [clip, setClip] = useState(null); // investigation recording now playing
  const [sounding, setSounding] = useState(false); // false during a silence, so the meter can drop
  const [shown, setShown] = useState({}); // lines revealed since the window opened
  const { log, update } = useSignalLog();
  const [notice, setNotice] = useState("");

  const audioRef = useRef(null);
  const tokenRef = useRef(0);
  const cancelRef = useRef(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const revealed = useMemo(() => ({ ...shown, ...Object.fromEntries(log.lines.map((id) => [id, true])) }), [shown, log.lines]);
  const heard = useMemo(() => Object.fromEntries(log.heard.map((id) => [id, true])), [log.heard]);
  const reveal = useCallback((line) => {
    setShown((r) => (r[line.id] ? r : { ...r, [line.id]: true }));
    update((saved) => withLine(saved, line.id));
  }, [update]);

  const halt = useCallback(() => {
    tokenRef.current += 1;
    cancelRef.current?.();
    cancelRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.ontimeupdate = null;
      audio.onplaying = null;
      audio.pause();
    }
  }, []);

  const playFile = useCallback(async (step, mine) => {
    let src;
    try {
      if (step.sound) src = await makeSound(step.sound);
      else src = step.mix ? await buildChannelThreeMix(step.mix.voice, step.mix.piano) : step.src;
    } catch {
      return "error";
    }
    const done = () => step.sound && URL.revokeObjectURL(src);
    if (mine !== tokenRef.current) {
      done();
      return "cancel";
    }
    return new Promise((resolve) => {
      if (!audioRef.current) audioRef.current = new Audio();
      const audio = audioRef.current;
      const cues = (step.cues ?? []).map((cue) => ({ ...cue, done: false }));
      const fire = (all) =>
        cues.forEach((cue) => {
          if (cue.done || !(all || audio.currentTime * 1000 >= cue.at)) return;
          cue.done = true;
          reveal(cue.line);
        });
      cancelRef.current = () => resolve("cancel");
      audio.onplaying = () => fire(false);
      audio.ontimeupdate = () => fire(false);
      audio.onended = () => {
        fire(true);
        resolve("ended");
      };
      audio.onerror = () => resolve("error");
      audio.src = src;
      audio.play().catch((err) => {
        if (err?.name !== "AbortError") resolve("error");
      });
    }).finally(done);
  }, [reveal]);

  const wait = (ms) =>
    new Promise((resolve) => {
      const timer = setTimeout(() => resolve("ended"), ms);
      cancelRef.current = () => {
        clearTimeout(timer);
        resolve("cancel");
      };
    });

  const run = useCallback(
    async (steps, clipId) => {
      halt();
      const mine = tokenRef.current;
      setNotice("");
      setClip(clipId);
      acquirePlayback(SOURCES.signalRoom);
      setPlaying(true);

      let result = "ended";
      for (const step of steps) {
        if (mine !== tokenRef.current) return;
        if (step.line) reveal(step.line);
        setSounding(!step.silence);
        result = step.silence ? await wait(step.silence) : await playFile(step, mine);
        if (mine !== tokenRef.current) return;
        if (result === "error") break;
      }
      setPlaying(false);
      setClip(null);
      releasePlayback(SOURCES.signalRoom);
      if (result === "error") setNotice("This recording could not be loaded.");
      else if (clipId) update((saved) => withHeard(saved, clipId));
    },
    [halt, playFile, reveal, update],
  );

  const begin = useCallback(
    (next) => {
      const route = routeFor(next);
      if (route.kind === "none") {
        halt();
        setPlaying(false);
        setClip(null);
        releasePlayback(SOURCES.signalRoom);
        setNotice(NO_OUTPUT);
        return;
      }
      return run(route.steps, null);
    },
    [halt, run],
  );

  const stop = useCallback(() => {
    halt();
    setPlaying(false);
    setClip(null);
    releasePlayback(SOURCES.signalRoom);
  }, [halt]);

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
    settingsRef.current = next; // two presses before the next render both count
    setSettings(next);
    if (playing && !clip) begin(next);
    else if (!playing) setNotice("");
  };

  return {
    ...settings,
    playing,
    sounding: playing && sounding,
    clip,
    heard,
    revealed,
    reached: Boolean(revealed["three-2"]),
    answers: log.answers,
    notice,
    stop,
    setChannel: (channel) => change({ channel }),
    toggleSpeaker: () => change({ speaker: !settingsRef.current.speaker }),
    toggleHeadphones: () => change({ headphones: !settingsRef.current.headphones }),
    togglePlay: () => (playing ? stop() : begin(settingsRef.current)),
    replayTransmission: () => {
      const next = { channel: 3, speaker: false, headphones: true };
      setSettings(next);
      begin(next);
    },
    playClip: (id, steps) => {
      if (playing && clip === id) return stop();
      run(steps, id);
    },
    markRead: (id) => update((saved) => withHeard(saved, id)),
    saveAnswer: (page, id, proof) => update((saved) => withAnswer(saved, page, id, proof)),
    resetInvestigation: () => {
      stop();
      update(withoutCase);
      setShown({});
    },
  };
}