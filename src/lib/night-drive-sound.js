// What Night Drive sounds like: the engine, the road, the brakes, the weather, where you are and whatever you hit, all worked
// out from what the car is really doing. Everything goes out through one gate, so when the drive stops, all of it does. No React.
import { BANDS, bandsAt, engineLoop, engineOf, isElectric, popsWhenLetGo, turnsAt } from "./night-drive-engine.js";
import { MADE_AT, groundLoop, streetEcho } from "./night-drive-ground.js";
import { outFor, wakeSound } from "./system-sounds.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;

// Which stretch of ground is heard under each thing you can be driving on, how loud, and how bright it is at a fair speed.
const UNDER = Object.freeze({
  road: ["tar", 0.46, 1500], puddle: ["tar", 0.36, 1200], pavement: ["flags", 0.5, 1900],
  grass: ["grass", 0.62, 1700], gravel: ["gravel", 0.66, 4200], dirt: ["grass", 0.5, 900], cobbles: ["cobbles", 0.74, 1500],
});
const GROUND = Object.freeze(["tar", "flags", "grass", "gravel", "cobbles", "snow"]);
const NOWHERE = Object.freeze({ sea: 0, side: 0, high: 0, leaves: 0, close: 0 });

/**
 * How loud and how high everything is at this moment. `drive` is the car as it's going, `input` the hands and feet, and `air` the
 * weather: { rain, wet, snow }. `place` is what's round about, `near` the nearest other car and `slope` how steep it is, from
 * night-drive-heard.js. From behind the car you hear the exhaust and the road, and inside the engine comes through the metal.
 */
export function soundOf(drive, { gas = 0, brake = 0, hand = false }, { rain = 0, wet = 0, snow = 0 }, inside, { loud = 1 }, { place = NOWHERE, near = null, slope = 0 } = {}) {
  const pace = Math.abs(drive.ahead);
  const speed = clamp(pace / 42);
  const rolling = clamp(pace / 5);
  const [ground, heavy, bright] = UNDER[drive.surface] ?? UNDER.road;
  const paved = drive.surface === "road" || drive.surface === "pavement" || drive.surface === "puddle";
  const buried = clamp(snow) * (paved ? 1 : 0.6); // snow hushes a road, and creaks
  const foot = drive.ride ? drive.ride.gas : gas;
  // Uphill it has to work for it, and down the other side it hardly does. It lets go for a moment as it changes gear.
  const load = drive.shifting > 0 ? 0.08 : foot * clamp(0.82 + slope * Math.cos(drive.facing) * 2.2, 0.45);
  const loose = paved ? clamp(wet + buried) : 1; // tyres only sing on a dry road
  const stopping = clamp(brake + (hand ? 0.6 : 0)) * clamp(pace / 3);
  // Tyres speak up a moment before they let go, and when the engine's too much for them.
  const warns = drive.ride ? clamp(Math.max(drive.ride.near ** 2 * 0.3, drive.ride.spin * 0.45)) : 0;
  const slide = Math.max(drive.slide * clamp(pace / 5), warns * clamp(pace / 2));
  const flares = 1 + (drive.ride?.spin ?? 0) * 0.14;
  const wanders = 1 + Math.sin(drive.ticks * 0.071) * Math.sin(drive.ticks * 0.0293) * 0.012 * (1 - speed); // nothing ticks over perfectly evenly
  const revs = drive.revs * flares * wanders;
  const under = rolling * mix(0.3, 1, speed ** 0.7) * heavy * (inside ? 0.62 : 1);
  const hush = 1 - place.leaves * 0.3;
  return {
    engine: { level: (0.21 + load * 0.35 + drive.revs * 0.17) * (inside ? 1.5 : 1) * loud, load, revs, open: (inside ? 520 : 1000) + drive.revs * (inside ? 900 : 2200) + load * (inside ? 1100 : 3600) * clamp(loud, 0.4, 1.5) },
    echo: { level: place.close * (inside ? 0.16 : 0.5) },
    ...Object.fromEntries(GROUND.map((each) => [each, {
      level: each === "snow" ? under * buried * 1.1 : each === ground ? under * (1 - buried * 0.75) : 0,
      pitch: (each === ground ? bright : 1300) * (0.55 + speed * 0.9) * (inside ? 0.7 : 1),
      // Stones go by exactly as fast as they're drawn. Everything else only gets busier.
      rate: each === "cobbles" || each === "flags" ? clamp(pace / MADE_AT, 0.08, 3.4) : clamp((pace / MADE_AT) ** 0.55, 0.3, 1.7),
    }])),
    water: { level: speed * (inside ? 0.6 : 1) * (paved ? clamp(wet, 0, 1.4) * 0.72 + (drive.surface === "puddle" ? 0.9 : 0) : 0), pitch: 2400 + speed * 1800 },
    wind: { level: (speed ** 2 * (inside ? 0.7 : 0.85) + place.high * (inside ? 0.25 : 0.5) * (0.7 + Math.sin(drive.ticks * 0.011) * 0.2 + Math.sin(drive.ticks * 0.0043) * 0.2)) * hush, pitch: 240 + speed * 460 + place.high * 90 },
    brakes: { level: stopping * mix(0.2, 0.7, speed), pitch: 620 + speed * 520 },
    // The last few yards before it stops, brakes sing a little. In the wet they don't.
    squeal: { level: brake * clamp(pace / 0.8) * clamp((5.5 - pace) / 3) * (1 - clamp(wet)) * (1 - buried) * 0.006, pitch: 1500 + pace * 70 },
    slide: { level: slide * (1 - loose) * 0.34, rate: (0.82 + speed * 0.3) * (warns > drive.slide ? 0.86 : 1) },
    scrabble: { level: slide * loose * 0.5, pitch: mix(900, 560, buried) },
    scrape: { level: (drive.rubbing ? clamp(pace / 14) : 0) * 2.6, pitch: drive.rubbing === "rail" ? 2300 : 640, sharp: drive.rubbing === "rail" ? 4 : 1, pan: Math.sign(drive.across) * 0.5 * Math.cos(drive.facing) },
    rain: { level: Math.min(1.9, rain) * (inside ? 0.12 : 0.33) * (1 - place.leaves * 0.25), pitch: inside ? 1300 : 2800 },
    roof: { level: Math.min(2, rain) * (inside ? 0.34 : 0.06), pitch: inside ? 900 : 2100, rate: 0.8 + Math.min(2.3, rain) * 0.2 },
    sea: { level: place.sea * (inside ? 0.3 : 0.62) * (1 - speed * 0.35), pitch: inside ? 700 : 2600, pan: place.side * 0.75 },
    leaves: { level: place.leaves * (inside ? 0.08 : 0.2) * (1 + clamp(rain) * 0.4) * (1 - speed * 0.4), pitch: inside ? 900 : 2600 },
    passing: near
      ? { level: (inside ? 0.55 : 1) / (1 + (near.far / 7) ** 2), pitch: inside ? 700 : 2200, rate: 1 / (1 - near.comes / 343), pan: clamp(near.side * 0.9, -0.9, 0.9) }
      : { level: 0 },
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

const LOOP_RATE = 32_000; // as fine as any of it needs
const SLOW = Object.freeze({ sea: 16_000, leaves: 16_000 }); // long, and with nothing high in them
const loops = new WeakMap();
/** A loop, worked out once for each audio context and kept. */
function kept(audio, name, make, rate = LOOP_RATE) {
  if (!loops.has(audio)) loops.set(audio, new Map());
  const all = loops.get(audio);
  if (!all.has(name)) {
    const data = make(rate);
    const buffer = audio.createBuffer(1, data.length, rate);
    buffer.getChannelData(0).set(data);
    all.set(name, buffer);
  }
  return all.get(name);
}
const ground = (audio, name) => kept(audio, name, (rate) => groundLoop(name, rate), SLOW[name]);
const engineBuffer = (audio, id, band, pulling) => kept(audio, `${id} ${band} ${pulling}`, (rate) => engineLoop(id, turnsAt(id, BANDS[band]), pulling, rate));

/** One thing that goes on sounding. Asked sixty times a second, it passes on only what's changed enough to hear. */
function layer(audio, out, sources, { type = "bandpass", pitch = 800, sharp = 0.7 } = {}) {
  const [filter, volume] = [audio.createBiquadFilter(), audio.createGain()];
  filter.type = type;
  filter.frequency.value = pitch;
  filter.Q.value = sharp;
  volume.gain.value = 0;
  const join = (source) => source.connect(filter);
  sources.forEach(join);
  const aside = audio.createStereoPanner?.(); // which side it's on, where the browser can
  if (aside) filter.connect(volume).connect(aside).connect(out);
  else filter.connect(volume).connect(out);
  const now = new Map();
  const move = (param, to, smooth) => {
    const was = now.get(param) ?? param.value;
    if (to === undefined || Math.abs(to - was) <= Math.abs(was) * 0.015) return;
    now.set(param, to);
    param.setTargetAtTime(to, audio.currentTime, smooth);
  };
  return { filter, volume, move, join: (source) => { sources.push(source); join(source); }, set: ({ level, pitch: high, sharp: tight, rate, pan, smooth = 0.09 }) => {
    move(volume.gain, level, smooth);
    move(filter.frequency, high, smooth);
    move(filter.Q, tight, smooth);
    if (rate !== undefined) for (const source of sources) move(source.playbackRate, rate, 0.05);
    if (aside) move(aside.pan, pan, 0.12);
  } };
}

const SILENT = Object.freeze({ set() {}, start() {}, knock() {}, glass() {}, thunder() {}, handbrake() {}, over() {}, pops() {}, gear() {}, stop() {} });

/** Everything to be heard on one drive, going out to `out`. `stop` ends all of it, whatever was still to come. */
export function makeDriveSound(audio, out, car) {
  const gate = audio.createGain();
  gate.gain.value = 1;
  // Everything at once can be a lot. This only ever holds down the loudest moments.
  const holds = audio.createDynamicsCompressor();
  Object.entries({ threshold: -5, knee: 6, ratio: 7, attack: 0.004, release: 0.16 }).forEach(([name, value]) => { holds[name].value = value; });
  const whole = audio.createGain();
  whole.gain.value = 0.6;
  gate.connect(holds).connect(whole).connect(out);
  let over = false;
  const running = [];
  const loop = (buffer, from = Math.random() * buffer.duration) => {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.start(audio.currentTime, from);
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

  // The engine: every loop runs in step with the others, and what you hear goes from one to the next.
  const id = engineOf(car);
  const engine = layer(audio, gate, [], { type: "lowpass", pitch: 900, sharp: 0.5 });
  const echo = audio.createConvolver();
  const back = layer(audio, gate, [echo], { type: "lowpass", pitch: 2600, sharp: 0.5 });
  const walls = audio.createBuffer(1, Math.round(audio.sampleRate * 0.42), audio.sampleRate);
  walls.getChannelData(0).set(streetEcho(audio.sampleRate).subarray(0, walls.length));
  echo.buffer = walls;
  engine.volume.connect(echo);
  const singing = [tone("sine", 1500), tone("sine", 1530)];
  const layers = {
    echo: back,
    ...Object.fromEntries(GROUND.map((name) => [name, layer(audio, gate, [], { type: "lowpass", pitch: 1200, sharp: 0.4 })])),
    water: layer(audio, gate, [], { pitch: 3000, sharp: 0.4 }), wind: layer(audio, gate, [], { pitch: 300, sharp: 0.6 }),
    brakes: layer(audio, gate, [], { sharp: 2.4 }), squeal: layer(audio, gate, singing, { type: "lowpass", pitch: 5000 }),
    slide: layer(audio, gate, [], { type: "lowpass", pitch: 3800, sharp: 0.4 }), scrabble: layer(audio, gate, [], { sharp: 0.5 }), scrape: layer(audio, gate, [], { sharp: 3 }),
    rain: layer(audio, gate, [], { pitch: 2600, sharp: 0.4 }), roof: layer(audio, gate, [], { sharp: 0.9 }),
    sea: layer(audio, gate, [], { type: "lowpass", pitch: 2600, sharp: 0.3 }), leaves: layer(audio, gate, [], { type: "lowpass", pitch: 2600, sharp: 0.3 }),
    passing: layer(audio, gate, [], { type: "lowpass", pitch: 2200, sharp: 0.4 }),
  };
  let firing = null;
  const wanted = BANDS.flatMap((_, band) => [true, false].map((pulling) => [band, pulling]));
  // Made a piece at a time, so the picture never waits: the engine first, while the key's still turning, and all of it in step.
  const toMake = [
    ...wanted.map(([band, pulling]) => () => engineBuffer(audio, id, band, pulling)),
    () => {
      firing = wanted.map(([band, pulling]) => {
        const volume = audio.createGain();
        volume.gain.value = 0;
        const source = loop(engineBuffer(audio, id, band, pulling), 0);
        source.connect(volume).connect(engine.filter);
        return { source, volume, band, pulling };
      });
    },
    ...[
      ...GROUND.map((name) => [name, name]), ...["water", "wind", "brakes", "scrape", "rain"].map((name) => [name, "air"]),
      ["slide", "squeal"], ["scrabble", "gravel"], ["roof", "drops"], ["passing", "tar"], ["leaves", "leaves"], ["sea", "sea"],
    ].map(([name, sound]) => () => layers[name].join(loop(ground(audio, sound)))),
    () => layers.passing.join(loop(engineBuffer(audio, "middling", 3, true))),
  ];
  const make = () => {
    const until = performance.now() + 4;
    while (!over && toMake.length && performance.now() < until) toMake.shift()();
    if (!over && toMake.length) setTimeout(make, 4);
  };
  make();

  /** A short rush of noise, and a note that dies away: what everything that happens once is made of. */
  const rush = ({ after = 0, length, pitch, sharp = 0.8, level }) => {
    const [source, filter, volume, from] = [audio.createBufferSource(), audio.createBiquadFilter(), audio.createGain(), audio.currentTime + after];
    source.buffer = ground(audio, "air");
    filter.type = "bandpass";
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    volume.gain.setValueAtTime(0, from);
    volume.gain.linearRampToValueAtTime(level * 4, from + 0.004); // the air it's made of is quiet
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
    set({ engine: { level, load, revs, open }, ...rest }) {
      engine.set({ level, pitch: open });
      if (firing) {
        const turns = turnsAt(id, revs);
        const shares = bandsAt(revs);
        for (const { source, volume, band, pulling } of firing) {
          engine.move(source.playbackRate, turns / turnsAt(id, BANDS[band]), 0.03);
          engine.move(volume.gain, shares[band] * (pulling ? load : 1 - load), 0.03);
        }
      }
      for (const [name, { pitch, ...each }] of Object.entries(rest)) {
        layers[name].set(name === "squeal" ? each : { ...each, pitch });
        if (name === "squeal") singing.forEach((source, i) => layers.squeal.move(source.frequency, pitch * (1 + i * 0.02), 0.05));
      }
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
    /** What the wheels have just gone over, from passedOver. */
    over({ what, hard }) {
      if (what === "splash") rush({ length: 0.34, pitch: 1500, sharp: 0.5, level: hard * 0.26 });
      else {
        rush({ length: 0.06, pitch: what === "kerb" ? 300 : 420, sharp: 0.9, level: hard * (what === "kerb" ? 0.25 : 0.2) });
        ring({ length: 0.13, pitch: 78, to: 52, level: hard * 0.14 });
      }
    },
    /** Let go of it high up, and what's left in the exhaust goes off. */
    pops() {
      if (!popsWhenLetGo(id)) return;
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0, after = 0.07; i < count; i += 1, after += 0.05 + Math.random() * 0.13) {
        rush({ after, length: 0.05, pitch: 420 + Math.random() * 260, sharp: 0.7, level: 0.13 * (1 - i * 0.16) });
        ring({ after, length: 0.07, pitch: 120, to: 70, level: 0.07 });
      }
    },
    gear() {
      if (!isElectric(id)) rush({ length: 0.045, pitch: 240, sharp: 1.2, level: 0.07 });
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
      over = true;
      const now = audio.currentTime;
      gate.gain.setTargetAtTime(0, now, 0.03);
      for (const source of running) source.stop(now + 0.25);
      setTimeout(() => gate.disconnect(), 300); // and nothing that was still to come is heard
    },
  };
}

/** The sound of a drive, or silence when games are turned off in Settings. */
export function driveSound(car) {
  const audio = wakeSound("games");
  return audio ? makeDriveSound(audio, outFor(audio, "games"), car) : SILENT;
}
