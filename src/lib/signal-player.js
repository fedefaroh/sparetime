// Plays Signal Room's tapes, one at a time. The window holds the shared playback slot.
import { startTape } from "./signal-tapes.js";

const AHEAD = 2; // seconds
const PUMP = 400; // ms
const LOUDNESS = 1.4;

export function createSignalPlayer({ onEnd }) {
  let ctx = null;
  let nodes = null;
  let run = null;

  const setup = () => {
    // On an iPhone this lets the desk sound with the ringer switched off, like other players.
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const main = ctx.createGain();
    const limit = ctx.createDynamicsCompressor();
    const meter = ctx.createAnalyser();
    limit.threshold.value = -8;
    limit.ratio.value = 12;
    meter.fftSize = 512;
    main.gain.value = LOUDNESS;
    main.connect(limit).connect(meter).connect(ctx.destination);
    nodes = { main, meter };
    ctx.addEventListener("statechange", () => run && ctx.state !== "running" && ctx.state !== "suspended" && finish());
  };
  const halt = () => {
    if (!run) return;
    const { bus, tape, timer } = run;
    run = null;
    clearInterval(timer);
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    tape.end(ctx.currentTime + 0.4);
    setTimeout(() => bus.disconnect(), 500);
  };
  const finish = () => {
    halt();
    onEnd();
  };

  return {
    /** Call from a press. Resolves true once sound is really running. */
    async play(id, mix) {
      if (!ctx) setup();
      halt();
      const bus = ctx.createGain();
      bus.connect(nodes.main);
      const mine = { bus, tape: startTape(ctx, bus, id, ctx.currentTime + 0.15, mix) };
      run = mine;
      const pump = () => {
        if (ctx.currentTime >= mine.tape.ends) finish();
        else mine.tape.pump(ctx.currentTime + AHEAD, ctx.currentTime);
      };
      pump();
      mine.timer = setInterval(pump, PUMP);
      // A browser that won't allow sound yet leaves this waiting, so don't wait for long.
      await Promise.race([ctx.resume(), new Promise((resolve) => setTimeout(resolve, 900))]).catch(() => {});
      return mine !== run || ctx.state === "running";
    },
    stop: halt,
    setMix: (mix) => run?.tape.setMix(mix, ctx.currentTime),
    /** How loud it is now, from 0 to 1, for the needle. */
    level() {
      if (!run) return 0;
      const data = new Float32Array(nodes.meter.fftSize);
      nodes.meter.getFloatTimeDomainData(data);
      return Math.min(1, Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length) * 7);
    },
    close() {
      halt();
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}
