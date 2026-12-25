import { useCallback, useEffect, useRef, useState } from "react";
import { withPlace } from "@/lib/signal-log";
import { createPlayer } from "@/lib/signal-player";
import { LENGTH } from "@/lib/signal-room-script";

const TICK = 200; // ms
const SAVE_EVERY = 5; // seconds of tape

/**
 * The tape the three channels share. Changing channel keeps the time, stopping keeps
 * the place, and it winds to any moment already reached on any channel. A line is
 * revealed as its moment passes on the channel that is on.
 */
export function useBroadcast({ log, update, reveal, onEnd, onMissing }) {
  const [moved, setMoved] = useState(null); // null until played or wound: the saved place
  const latest = useRef({});
  latest.current = { log, onEnd, onMissing };
  const player = useRef(null);
  const timer = useRef(null);
  const place = useRef(null); // exact, where `moved` is whole seconds
  const furthest = useRef(0);

  const where = useCallback(() => place.current ?? latest.current.log.at, []);
  const save = useCallback(() => update((saved) => withPlace(saved, where())), [update, where]);
  const move = useCallback((at) => {
    place.current = at;
    furthest.current = Math.max(furthest.current, at);
    setMoved(Math.floor(at));
  }, []);

  const halt = useCallback(() => {
    if (timer.current === null) return;
    clearInterval(timer.current);
    timer.current = null;
    move(player.current.position());
    player.current.stop();
    save();
  }, [move, save]);

  const play = useCallback((route) => {
    halt();
    player.current ??= createPlayer(LENGTH);
    const from = where() >= LENGTH ? 0 : where();
    let before = from;
    let saved = from;
    if (route.line) reveal(route.line);
    move(from);
    player.current.start(route, from, () => latest.current.onMissing());
    timer.current = setInterval(() => {
      const now = player.current.position();
      route.cues.filter((cue) => cue.at >= before && cue.at < now).forEach(reveal);
      before = now;
      move(now);
      if (now >= LENGTH) {
        halt();
        latest.current.onEnd();
      } else if (now - saved >= SAVE_EVERY) {
        saved = now;
        save();
      }
    }, TICK);
  }, [halt, move, reveal, save, where]);

  useEffect(() => () => {
    halt();
    player.current?.close();
    player.current = null;
  }, [halt]);

  return {
    position: moved ?? log.at,
    reach: Math.floor(Math.max(log.reach, furthest.current)),
    play,
    halt,
    /** Winds the tape while it is stopped. Never past what has been reached, unless `anywhere`. */
    wind: (at, anywhere = false) => {
      move(Math.max(0, Math.min(at, anywhere ? LENGTH : Math.max(latest.current.log.reach, furthest.current))));
      save();
    },
    level: () => player.current?.level() ?? 0,
  };
}
