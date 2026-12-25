// Plays a channel live from any second of the broadcast. Sounds are set up a moment
// ahead on the audio clock, so nothing has to be made or downloaded as one long file.
import { KINDS } from "./signal-sounds.js";

const AHEAD = 2.5; // seconds; a page in the background may only wake once a second
const PUMP = 400; // ms
const CLIP_GAIN = 0.7; // brings the recordings nearer the made sounds

/** Everything a channel plays, in order: { at, dur, kind, ... } with times in broadcast seconds. */
export function schedule({ cues, beds }, length) {
  const items = [];
  for (const { kind, from, to, gain } of beds) {
    if (kind === "ticks") for (let at = from; at < to; at++) items.push({ kind: "click", at, dur: 0, gain });
    else items.push({ kind, at: from, dur: to - from, gain, joins: true });
  }
  for (const cue of cues) for (const { after = 0, ...sound } of cue.sounds) items.push({ dur: 0, ...sound, at: cue.at + after, joins: sound.kind === "clip" });
  return items.filter((item) => item.at < length).sort((a, b) => a.at - b.at);
}

export function createPlayer(length) {
  let ctx = null;
  let meter = null;
  let run = null;
  const clips = new Map(); // src -> promise of its sound

  const load = (src) => {
    if (!clips.has(src)) {
      const sound = fetch(src).then((response) => {
        if (!response.ok) throw new Error("Recording not found");
        return response.arrayBuffer();
      }).then((bytes) => ctx.decodeAudioData(bytes));
      sound.catch(() => clips.delete(src)); // try again next time
      clips.set(src, sound);
    }
    return clips.get(src);
  };

  const position = () => (run ? Math.min(length, Math.max(run.from, ctx.currentTime - run.zero)) : 0);

  const begin = (mine, item) => {
    const now = Math.max(item.at, position());
    if (item.kind !== "clip") {
      KINDS[item.kind](ctx, mine.out, mine.zero + now, { ...item, dur: item.at + item.dur - now });
      return;
    }
    load(item.src).then((buffer) => {
      if (mine !== run) return;
      const at = Math.max(item.at, position());
      if (at - item.at >= buffer.duration) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const volume = ctx.createGain();
      volume.gain.value = CLIP_GAIN;
      source.connect(volume).connect(mine.out);
      source.start(mine.zero + at, at - item.at);
    }, () => mine === run && mine.onMissing());
  };

  const pump = () => {
    const until = position() + AHEAD;
    while (run.next < run.items.length && run.items[run.next].at <= until) begin(run, run.items[run.next++]);
  };

  const stop = () => {
    if (!run) return;
    clearInterval(run.timer);
    run.out.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    const { out } = run;
    setTimeout(() => out.disconnect(), 150);
    run = null;
  };

  return {
    /** Call from a press: browsers only let sound start from one. */
    start(route, from, onMissing) {
      stop();
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        meter = ctx.createAnalyser();
        meter.fftSize = 512;
        meter.connect(ctx.destination);
      }
      ctx.resume();
      const out = ctx.createGain();
      out.connect(meter);
      const items = schedule(route, length).filter((item) => item.at >= from || (item.joins && item.at + item.dur > from));
      run = { out, items, next: 0, from, zero: ctx.currentTime + 0.05 - from, onMissing };
      items.filter((item) => item.kind === "clip").forEach((item) => load(item.src).catch(() => {}));
      pump();
      run.timer = setInterval(pump, PUMP);
    },
    stop,
    position,
    /** How loud it is now, from 0 to 1, for the needle. */
    level() {
      if (!run) return 0;
      const data = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(data);
      const power = Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length);
      return Math.min(1, Math.sqrt(power) * 1.8);
    },
    close() {
      stop();
      ctx?.close();
      ctx = null;
      clips.clear();
    },
  };
}
