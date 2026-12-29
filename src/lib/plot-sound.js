// What Plot sounds like: a spade, blocks set down, your own feet, and rain. Settings says whether it's heard, and how loud. No React.
import { MATS, matOf } from "./plot-land.js";
import { outFor, wakeSound } from "./system-sounds.js";

const KIND = { earth: [420, 0.9, 0.09], stone: [1500, 2.2, 0.07], wood: [620, 5, 0.07], leaves: [3200, 0.7, 0.1], glass: [3600, 9, 0.12] }; // how high, how sharp, how long
let made = null; // { audio, hiss, out, rain }

function tools() {
  const audio = wakeSound("games");
  if (!audio) return null;
  if (made?.audio !== audio) {
    const hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    made = { audio, hiss, out: null, rain: null };
  }
  if (!made.out) {
    made.out = audio.createGain();
    made.out.connect(outFor(audio, "games"));
  }
  return made;
}
function brush({ audio, hiss, out }, pitch, sharp, long, level) {
  const now = audio.currentTime;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const volume = audio.createGain();
  source.buffer = hiss;
  filter.type = "bandpass";
  filter.frequency.value = pitch * (0.92 + Math.random() * 0.16);
  filter.Q.value = sharp;
  volume.gain.setValueAtTime(level * (0.7 + sharp * 0.3), now);
  volume.gain.exponentialRampToValueAtTime(0.0008, now + long);
  source.connect(filter).connect(volume).connect(out);
  source.start(now, Math.random() * 0.7, long + 0.02);
}
const SOUNDS = {
  step: (kit, e, [pitch, sharp]) => brush(kit, e.wet ? 900 : pitch * 0.75, sharp * 0.6, 0.06, 0.05),
  chip: (kit, e, [pitch, sharp]) => brush(kit, pitch, sharp, 0.05, 0.09),
  dug: (kit, e, [pitch, sharp, long]) => brush(kit, pitch * 0.7, sharp, long * 1.7, 0.2),
  laid(kit, e, [pitch, sharp, long]) {
    brush(kit, pitch * 0.55, sharp, long, 0.22);
    brush(kit, 150, 1.4, 0.07, 0.25);
  },
  found: (kit) => brush(kit, 2100, 14, 0.4, 0.05),
  door: (kit) => brush(kit, 300, 4, 0.12, 0.2),
  splash: (kit) => brush(kit, 800, 0.6, 0.3, 0.1),
  fell: (kit) => brush(kit, 1900, 0.6, 0.13, 0.08),
  land: (kit, e) => brush(kit, 200, 1, 0.09, 0.12 * e.hard + 0.04),
};
export function plotSound(e) {
  if (!SOUNDS[e.type]) return;
  const kit = tools();
  if (kit) SOUNDS[e.type](kit, e, KIND[(e.c !== undefined && MATS[matOf(e.c)]?.sound) || "earth"]);
}

/** Rain, as long as it's raining, and duller with a roof over you. */
export function plotRain(much, under) {
  if (much <= 0.02 && !made?.rain) return;
  const kit = tools();
  if (!kit) return;
  const { audio } = kit;
  const now = audio.currentTime;
  if (!kit.rain) {
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const volume = audio.createGain();
    source.buffer = kit.hiss;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = under ? 700 : 2600;
    filter.Q.value = 0.2;
    volume.gain.value = 0;
    source.connect(filter).connect(volume).connect(kit.out);
    source.start();
    kit.rain = { source, filter, volume };
  }
  kit.rain.volume.gain.setTargetAtTime(much * (under ? 0.022 : 0.034), now, 0.4);
  kit.rain.filter.frequency.setTargetAtTime(under ? 700 : 2600, now, 0.3);
}
/** Stops the rain and anything still going, as when the plot's stopped. */
export function quietPlot() {
  if (!made?.out) return;
  const { audio, out, rain } = made;
  out.gain.setTargetAtTime(0, audio.currentTime, 0.03);
  rain?.source.stop(audio.currentTime + 0.2);
  Object.assign(made, { out: null, rain: null });
}
