// What Night Drive sounds like: the engine, the road, the brakes, the weather and whatever you hit, all worked out from
// what the car is really doing. Everything goes out through one gate, so when the drive stops, all of it does. No React.
import { made } from "./game-beds.js";
import { outFor, wakeSound } from "./system-sounds.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;

// How each thing you can be driving on sounds: the hiss of the tyres and its pitch, how much stones crackle under them, and how much joints thump.
const UNDER = Object.freeze({
  road: { hiss: 0.06, pitch: 1700, grit: 0, thump: 0 },
  puddle: { hiss: 0.05, pitch: 1300, grit: 0, thump: 0 },
  pavement: { hiss: 0.06, pitch: 1450, grit: 0, thump: 0.7 },
  grass: { hiss: 0.3, pitch: 560, grit: 0.36, thump: 0.3 },
  gravel: { hiss: 0.08, pitch: 900, grit: 0.6, thump: 0 },
  dirt: { hiss: 0.24, pitch: 560, grit: 0.4, thump: 0.3 },
  cobbles: { hiss: 0.14, pitch: 640, grit: 0, thump: 1.5 },
});

/**
 * How loud and how high everything is at this moment. `drive` is the car as it's going, `input` the hands and feet,
 * and `air` the weather: { rain, wet, snow }. From behind the car you hear more of the road, and inside more of the engine and the roof.
 */
export function soundOf(drive, { gas = 0, brake = 0, hand = false }, { rain = 0, wet = 0, snow = 0 }, inside, { voice, loud }) {
  const pace = Math.abs(drive.ahead);
  const speed = clamp(pace / 42);
  const rolling = clamp(pace / 6);
  const under = UNDER[drive.surface] ?? UNDER.road;
  const paved = drive.surface === "road" || drive.surface === "pavement" || drive.surface === "puddle";
  const buried = clamp(snow); // snow takes the hiss out of a road, and creaks
  const load = drive.shifting > 0 ? 0.1 : gas; // it lets go for a moment as it changes gear
  const seat = inside ? 0.7 : 1;
  const loose = paved ? clamp(wet + buried) : 1; // tyres only sing on a dry road
  const stopping = clamp(brake + (hand ? 0.6 : 0)) * clamp(pace / 3);
  // Tyres speak up a moment before they let go, and when the engine's too much for them.
  const warns = drive.ride ? clamp(Math.max(drive.ride.near ** 2 * 0.3, drive.ride.spin * 0.45)) : 0;
  const slide = Math.max(drive.slide * clamp(pace / 5), warns * clamp(pace / 2));
  const flares = 1 + (drive.ride?.spin ?? 0) * 0.14;
  return {
    engine: { level: (0.03 + load * 0.026 + drive.revs * 0.008) * (inside ? 1.15 : 1) * loud, pitch: (34 + drive.revs * 118 * flares) * voice, open: 460 + drive.revs * 620 + load * (520 + drive.revs * 1300) },
    breath: { level: load * drive.revs * 0.02 * (inside ? 1.1 : 0.8) * loud, pitch: (420 + drive.revs * 900) * voice },
    hiss: { level: speed * under.hiss * seat * (1 - buried * 0.35), pitch: mix(under.pitch * (0.8 + speed * 0.4), 620, buried) },
    grit: { level: rolling * mix(0.4, 1, speed) * (under.grit + (paved ? buried * 0.2 : 0)) * seat, pitch: paved ? 700 : 1500, rate: clamp(pace / 14, 0.15, 2.6) },
    thump: { level: rolling * mix(0.5, 1, speed) * under.thump, rate: clamp(pace / 12, 0.15, 3) },
    water: { level: seat * speed * (paved ? clamp(wet, 0, 1.4) * 0.036 + (drive.surface === "puddle" ? 0.13 : 0) : 0), pitch: 3600 },
    wind: { level: speed ** 2 * (inside ? 0.03 : 0.05), pitch: 260 + speed * 420 },
    brakes: { level: stopping * mix(0.1, 0.26, speed), pitch: 620 + speed * 520 },
    // The last few yards before it stops, brakes sing a little. In the wet they don't.
    squeal: { level: brake * clamp(pace / 0.8) * clamp((5.5 - pace) / 3) * (1 - clamp(wet)) * (1 - buried) * 0.006, pitch: 1500 + pace * 70 },
    slide: { level: slide * mix(0.3, 0.1, loose), pitch: mix(820 + speed * 300, 520, loose) * (warns > drive.slide ? 0.8 : 1), sharp: mix(7, 0.7, loose) },
    scrape: { level: (drive.rubbing ? clamp(pace / 14) : 0) * 0.24, pitch: drive.rubbing === "rail" ? 2300 : 640, sharp: drive.rubbing === "rail" ? 4 : 1 },
    rain: { level: Math.min(1.9, rain) * (inside ? 0.017 : 0.028), pitch: inside ? 1500 : 2800 },
    roof: { level: Math.min(2, rain) * (inside ? 0.26 : 0.05), pitch: inside ? 780 : 2100, rate: 0.8 + Math.min(2.3, rain) * 0.35 },
  };
}

// What you've hit, as a dull part and a ringing part. A lamp breaking is on top of this.
const KNOCKS = Object.freeze({
  rail: { dull: 300, thud: 82, rings: [523, 811, 1290], long: 0.5 },
  stone: { dull: 190, thud: 58, rings: [], long: 0 },
  post: { dull: 900, thud: 150, rings: [], long: 0 },
  thing: { dull: 240, thud: 66, rings: [410], long: 0.16 },
  car: { dull: 420, thud: 72, rings: [350, 610], long: 0.2 },
});
/** Which of them it was, as hard as it was, from 0 to 1: { dull, thud, rings, ... } with how loud each is. */
export function knockOf(hit, hard) {
  const { dull, thud, rings, long } = KNOCKS[hit] ?? KNOCKS.stone;
  const share = clamp(hard);
  return { dull: { pitch: dull, level: 0.07 + share * 0.45, length: 0.08 + share * 0.22 }, thud: { pitch: thud, level: 0.03 + share * 0.15, length: 0.12 + share * 0.2 }, rings: rings.map((pitch, i) => ({ pitch, level: (0.006 + share * 0.02) / (i + 1), length: long * (0.5 + share) })) };
}

const noise = (audio) => made(audio, "drive-air", 3, (data) => {
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
});
/** So many small knocks a second, no two alike, each dying away in `long` seconds. `even` is how regular they are. */
const knocks = (audio, name, { each, long, even }) => made(audio, name, 3, (data, rate) => {
  const count = Math.round(each * 3);
  for (let n = 0; n < count; n += 1) {
    const at = Math.floor((((n + (Math.random() - 0.5) * (1 - even) * 6) / count + 1) % 1) * data.length);
    const loud = 0.35 + Math.random() * 0.65;
    const length = Math.round(long * rate);
    // Round the end and back to the start, so there's no join to hear.
    for (let i = 0; i < length; i += 1) data[(at + i) % data.length] += (Math.random() * 2 - 1) * loud * (1 - i / length) ** 3;
  }
});

/** One thing that goes on sounding. Asked sixty times a second, it passes on only what's changed enough to hear. */
function layer(audio, out, sources, { type = "bandpass", pitch = 800, sharp = 0.7 } = {}) {
  const [filter, volume] = [audio.createBiquadFilter(), audio.createGain()];
  filter.type = type;
  filter.frequency.value = pitch;
  filter.Q.value = sharp;
  volume.gain.value = 0;
  for (const source of sources) source.connect(filter);
  filter.connect(volume).connect(out);
  const now = new Map();
  const move = (param, to, smooth) => {
    const was = now.get(param) ?? param.value;
    if (to === undefined || Math.abs(to - was) <= Math.abs(was) * 0.015) return;
    now.set(param, to);
    param.setTargetAtTime(to, audio.currentTime, smooth);
  };
  return { filter, volume, move, set: ({ level, pitch: high, sharp: tight, smooth = 0.09 }) => {
    move(volume.gain, level, smooth);
    move(filter.frequency, high, smooth);
    move(filter.Q, tight, smooth);
  } };
}

const SILENT = Object.freeze({ set() {}, start() {}, knock() {}, glass() {}, thunder() {}, handbrake() {}, stop() {} });

/** Everything to be heard on one drive, going out to `out`. `stop` ends all of it, whatever was still to come. */
export function makeDriveSound(audio, out) {
  const gate = audio.createGain();
  gate.gain.value = 1;
  gate.connect(out);
  const running = [];
  const loop = (buffer) => {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.start(audio.currentTime, Math.random() * buffer.duration);
    running.push(source);
    return source;
  };
  const tone = (type, pitch) => {
    const source = audio.createOscillator();
    source.type = type;
    source.frequency.value = pitch;
    source.start();
    running.push(source);
    return source;
  };
  const through = (source, level) => {
    const part = audio.createGain();
    part.gain.value = level;
    source.connect(part);
    return part;
  };
  const air = () => loop(noise(audio));

  // Two rough tones and a round one under them. The lower ones beat against it, which is what makes it an engine and not a note.
  const firing = [[tone("sawtooth", 50), 0.62, 1], [tone("sawtooth", 25), 0.34, 0.5], [tone("triangle", 25), 0.6, 0.5], [tone("sawtooth", 75), 0.16, 1.503], [tone("sawtooth", 200), 0.2, 4.01]];
  const engine = layer(audio, gate, firing.map(([source, level]) => through(source, level)), { type: "lowpass", pitch: 260, sharp: 0.9 });
  const [grit, thump, drops] = [
    loop(knocks(audio, "drive-grit", { each: 90, long: 0.012, even: 0.1 })), loop(knocks(audio, "drive-stones", { each: 13, long: 0.05, even: 0.7 })), loop(knocks(audio, "drive-drops", { each: 46, long: 0.02, even: 0 })),
  ];
  const singing = [tone("sine", 1500), tone("sine", 1530)];
  const layers = {
    breath: layer(audio, gate, [air()], { sharp: 1.4 }), hiss: layer(audio, gate, [air()], { sharp: 0.5 }), grit: layer(audio, gate, [grit], { pitch: 1500, sharp: 0.6 }),
    thump: layer(audio, gate, [thump], { type: "lowpass", pitch: 760, sharp: 0.8 }), water: layer(audio, gate, [air()], { pitch: 3600, sharp: 0.4 }), wind: layer(audio, gate, [air()], { pitch: 300, sharp: 0.6 }),
    brakes: layer(audio, gate, [air()], { sharp: 2.4 }), squeal: layer(audio, gate, singing, { type: "lowpass", pitch: 5000 }), slide: layer(audio, gate, [air()], { sharp: 5 }), scrape: layer(audio, gate, [air()], { sharp: 3 }),
    rain: layer(audio, gate, [air()], { pitch: 2600, sharp: 0.4 }), roof: layer(audio, gate, [drops], { sharp: 0.9 }),
  };

  /** A short rush of noise, and a note that dies away: what everything that happens once is made of. */
  const rush = ({ after = 0, length, pitch, sharp = 0.8, level }) => {
    const [source, filter, volume, from] = [audio.createBufferSource(), audio.createBiquadFilter(), audio.createGain(), audio.currentTime + after];
    source.buffer = noise(audio);
    filter.type = "bandpass";
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    volume.gain.setValueAtTime(0, from);
    volume.gain.linearRampToValueAtTime(level, from + 0.004);
    volume.gain.exponentialRampToValueAtTime(0.0001, from + length);
    source.connect(filter).connect(volume).connect(gate);
    source.start(from, Math.random() * 2);
    source.stop(from + length);
  };
  const ring = ({ after = 0, length, pitch, to = pitch, level }) => {
    const [source, volume, from] = [audio.createOscillator(), audio.createGain(), audio.currentTime + after];
    source.frequency.setValueAtTime(pitch, from);
    source.frequency.exponentialRampToValueAtTime(to, from + length);
    volume.gain.setValueAtTime(0, from);
    volume.gain.linearRampToValueAtTime(level, from + 0.004);
    volume.gain.exponentialRampToValueAtTime(0.0001, from + length);
    source.connect(volume).connect(gate);
    source.start(from);
    source.stop(from + length);
  };

  return {
    set({ engine: { level, pitch, open }, ...rest }) {
      engine.set({ level, pitch: open });
      for (const [source, , times] of firing) engine.move(source.frequency, pitch * times, 0.045);
      for (const [name, each] of Object.entries(rest)) layers[name].set(each);
      for (const [source, name] of [[grit, "grit"], [thump, "thump"], [drops, "roof"]]) layers[name].move(source.playbackRate, rest[name].rate, 0.1);
      singing.forEach((source, i) => layers.squeal.move(source.frequency, rest.squeal.pitch * (1 + i * 0.02), 0.05));
    },
    /** The key: it turns over three times, and catches. */
    start() {
      [0, 0.13, 0.26].forEach((after) => rush({ after, length: 0.11, pitch: 210, sharp: 1.4, level: 0.13 }));
      ring({ after: 0.36, length: 0.5, pitch: 58, to: 44, level: 0.05 });
    },
    knock(hit, hard) {
      const { dull, thud, rings } = knockOf(hit, hard);
      rush({ ...dull, sharp: 0.8 });
      ring({ ...thud, to: thud.pitch * 0.6 });
      rings.forEach(ring);
    },
    glass() {
      [0.04, 0.09, 0.17].forEach((after, i) => rush({ after, length: 0.06, pitch: 4200 + i * 900, sharp: 6, level: 0.11 - i * 0.025 }));
    },
    /** `away` is from 0, overhead, to 1. */
    thunder(away) {
      rush({ after: 0.5 + away * 1.6, length: 1.6, pitch: 110, sharp: 0.6, level: 0.34 - away * 0.16 });
      rush({ after: 0.9 + away * 1.6, length: 2.2, pitch: 70, sharp: 0.7, level: 0.26 - away * 0.1 });
    },
    handbrake() {
      [0, 0.035, 0.07].forEach((after) => rush({ after, length: 0.022, pitch: 1900, sharp: 3, level: 0.07 }));
    },
    stop() {
      const now = audio.currentTime;
      gate.gain.setTargetAtTime(0, now, 0.03);
      for (const source of running) source.stop(now + 0.25);
      setTimeout(() => gate.disconnect(), 300); // and nothing that was still to come is heard
    },
  };
}

/** The sound of a drive, or silence when games are turned off in Settings. */
export function driveSound() {
  const audio = wakeSound("games");
  return audio ? makeDriveSound(audio, outFor(audio, "games")) : SILENT;
}
