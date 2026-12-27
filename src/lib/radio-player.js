// Radio's own sound: one station at a time, made a few seconds ahead on the audio clock,
// with soft static between stations. The coordinator in playback.js decides when it plays.
import { makeKit } from "./radio-kit.js";
import { startStation } from "./radio-sounds.js";
import { setRadioOn } from "./system-sounds.js";

const AHEAD = 4; // seconds; a page in the background may only wake once a second
const PUMP = 500; // ms
const COME_IN = 1.4;
const GO_OUT = 0.35;
const STATIC = 0.09;
const loudness = (volume) => 1.6 * volume ** 2; // even steps to the ear
export const SLEEP_FADE = 40; // seconds the sleep timer takes to fade

export function createRadioPlayer({ onMoment, onInterrupted }) {
  let ctx = null;
  let nodes = null;
  let run = null;
  let hush = null; // the static while the radio is on
  let resting = null;
  let volume = 1;

  const setup = () => {
    // On an iPhone this lets Radio sound with the ringer switched off, like other players.
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const main = ctx.createGain();
    const night = ctx.createGain();
    const limit = ctx.createDynamicsCompressor();
    const meter = ctx.createAnalyser();
    limit.threshold.value = -8;
    limit.ratio.value = 12;
    meter.fftSize = 512;
    main.gain.value = loudness(volume);
    main.connect(night).connect(limit).connect(meter).connect(ctx.destination);
    nodes = { main, night, meter };
    ctx.addEventListener("statechange", () => run && ctx.state !== "running" && ctx.state !== "suspended" && onInterrupted());
  };
  const glide = (param, value, seconds) => {
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(value, ctx.currentTime, seconds / 3);
  };

  const endRun = () => {
    if (!run) return;
    const { station, bus, timer, waits } = run;
    clearInterval(timer);
    waits.forEach(clearTimeout);
    glide(bus.gain, 0, GO_OUT);
    station.end(ctx.currentTime + GO_OUT * 2);
    setTimeout(() => bus.disconnect(), GO_OUT * 2000 + 100);
    run = null;
    onMoment(null);
  };

  const pump = (mine) => {
    for (const { at, line } of mine.station.pump(ctx.currentTime + AHEAD, ctx.currentTime)) {
      mine.waits.push(setTimeout(() => mine === run && onMoment(line), Math.max(0, (at - ctx.currentTime) * 1000)));
    }
  };

  return {
    /** Call from a press the first time. Resolves true once sound is really running. */
    async play(id) {
      if (!ctx) setup();
      clearTimeout(resting);
      const tuning = Boolean(run);
      endRun();
      const bus = ctx.createGain();
      bus.gain.value = 0;
      bus.connect(nodes.main);
      const mine = { bus, waits: [], station: startStation(ctx, bus, id, ctx.currentTime + 0.1) };
      run = mine;
      setRadioOn(true);
      glide(bus.gain, 1, COME_IN);
      if (!hush) {
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(nodes.main);
        const kit = makeKit(ctx, gain);
        kit.bed({ color: "white", through: [["bandpass", 2400, 0.4]], gain: 1, sway: [0.3, 1.7] });
        hush = { gain, kit };
      }
      glide(hush.gain.gain, tuning ? STATIC : 0, 0.1);
      if (tuning) hush.gain.gain.setTargetAtTime(0, ctx.currentTime + 0.35, 0.3);
      glide(nodes.night.gain, 1, 0.3);
      pump(mine);
      mine.timer = setInterval(() => pump(mine), PUMP);
      // A browser that won't allow sound yet leaves this waiting, so don't wait for long.
      await Promise.race([ctx.resume(), new Promise((resolve) => setTimeout(resolve, 900))]).catch(() => {});
      return ctx.state === "running";
    },
    pause() {
      if (!run) return;
      endRun();
      setRadioOn(false);
      const { gain, kit } = hush;
      hush = null;
      glide(gain.gain, 0, 0.1);
      kit.end(ctx.currentTime + 0.3);
      resting = setTimeout(() => ctx.suspend().catch(() => {}), 1200);
    },
    /** The dial is between stations: static, and the last station faintly under it. */
    between(on) {
      if (!run) return;
      glide(hush.gain.gain, on ? STATIC : 0, on ? 0.15 : 0.6);
      glide(run.bus.gain, on ? 0.08 : 1, on ? 0.15 : 0.6);
    },
    setVolume(next) {
      volume = next;
      if (ctx) glide(nodes.main.gain, loudness(volume), 0.1);
    },
    /** Starts, or calls off, the long fade of the sleep timer. */
    fade(on) {
      if (!ctx) return;
      if (on) {
        nodes.night.gain.cancelScheduledValues(ctx.currentTime);
        nodes.night.gain.setValueAtTime(1, ctx.currentTime);
        nodes.night.gain.linearRampToValueAtTime(0, ctx.currentTime + SLEEP_FADE);
      } else glide(nodes.night.gain, 1, 0.5);
    },
    /** How loud it is now, from 0 to 1, for the picture. */
    level() {
      if (!run) return 0;
      const data = new Float32Array(nodes.meter.fftSize);
      nodes.meter.getFloatTimeDomainData(data);
      return Math.min(1, Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length) * 9);
    },
  };
}
