// Sounds that keep going under a game: moving air, a wing held fluttering, rain, and insects at
// night. Each starts silent, is turned up and down with `set`, and fades away with `stop`.
// No React.
import { outFor, wakeSound } from "./system-sounds.js";

const NOTHING = Object.freeze({ set() {}, stop() {} });
const buffers = new WeakMap();

/** A sound worked out once for each audio context, then looped. */
function made(audio, name, seconds, fill) {
  if (!buffers.has(audio)) buffers.set(audio, {});
  const kept = buffers.get(audio);
  if (!kept[name]) {
    kept[name] = audio.createBuffer(1, Math.round(audio.sampleRate * seconds), audio.sampleRate);
    fill(kept[name].getChannelData(0), audio.sampleRate);
  }
  return kept[name];
}

function loop(audio, buffer, filter) {
  const source = audio.createBufferSource();
  const volume = audio.createGain();
  const now = { level: 0, pitch: filter?.frequency.value };
  source.buffer = buffer;
  source.loop = true;
  volume.gain.value = 0;
  if (filter) source.connect(filter).connect(volume);
  else source.connect(volume);
  volume.connect(outFor(audio, "games"));
  source.start(audio.currentTime);
  // Called up to 60 times a second, so only a change worth hearing is passed on.
  const move = (param, name, to, smooth) => {
    if (to === undefined || Math.abs(to - now[name]) <= Math.abs(now[name]) * 0.02) return;
    now[name] = to;
    param.setTargetAtTime(to, audio.currentTime, smooth);
  };
  return {
    volume,
    set({ level, pitch, smooth = 0.12 }) {
      move(volume.gain, "level", level, smooth);
      if (filter) move(filter.frequency, "pitch", pitch, smooth);
    },
    stop() {
      volume.gain.setTargetAtTime(0, audio.currentTime, 0.06);
      source.stop(audio.currentTime + 0.5);
    },
  };
}

/** Moving air. `flutter` beats it that many times a second, like small wings. */
export function airBed({ pitch, sharp = 0.8, flutter = 0 }) {
  const audio = wakeSound("games");
  if (!audio) return NOTHING;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  filter.Q.value = sharp;
  const noise = made(audio, flutter ? `wing${flutter}` : "air", 3, (data, rate) => {
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (flutter ? Math.sin((Math.PI * i * flutter) / rate) ** 4 : 1);
  });
  return loop(audio, noise, filter);
}

/** Two crickets a little apart in pitch and time, with room between their chirps. */
export function cricketBed() {
  const audio = wakeSound("games");
  if (!audio) return NOTHING;
  return loop(audio, made(audio, "crickets", 9, (data, rate) => {
    const chirp = (at, pitch, loud) => {
      for (let pulse = 0; pulse < 3; pulse += 1) {
        const start = Math.round((at + pulse * 0.055) * rate);
        const length = Math.round(0.034 * rate);
        for (let i = 0; i < length; i += 1) data[start + i] += Math.sin((2 * Math.PI * pitch * i) / rate) * Math.sin((Math.PI * i) / length) ** 2 * loud;
      }
    };
    [0.4, 1.5, 2.7, 5.1, 6.2, 7.4].forEach((at) => chirp(at, 3900, 1));
    [2.1, 3.4, 4.5, 8.1].forEach((at) => chirp(at, 3350, 0.6));
  }));
}

/** A small engine: two low tones a little rough, that rise together. `pitch` is in turns a second. */
export function engineBed() {
  const audio = wakeSound("games");
  if (!audio) return NOTHING;
  const [firing, body, filter, volume] = [audio.createOscillator(), audio.createOscillator(), audio.createBiquadFilter(), audio.createGain()];
  firing.type = "sawtooth";
  body.type = "triangle";
  filter.type = "lowpass";
  filter.frequency.value = 220;
  volume.gain.value = 0;
  for (const tone of [firing, body]) tone.connect(filter);
  filter.connect(volume).connect(outFor(audio, "games"));
  for (const tone of [firing, body]) tone.start();
  return {
    set({ level, pitch, open }) {
      const now = audio.currentTime;
      firing.frequency.setTargetAtTime(pitch, now, 0.04);
      body.frequency.setTargetAtTime(pitch / 2, now, 0.04);
      filter.frequency.setTargetAtTime(open, now, 0.08);
      volume.gain.setTargetAtTime(level, now, 0.08);
    },
    stop() {
      volume.gain.setTargetAtTime(0, audio.currentTime, 0.06);
      for (const tone of [firing, body]) tone.stop(audio.currentTime + 0.5);
    },
  };
}
