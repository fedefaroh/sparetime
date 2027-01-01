// What each engine in Night Drive sounds like, worked out from how it's built: which cylinders fire when, and what the
// exhaust does to each pulse on its way out. Nothing is recorded. An engine is a few short loops at different speeds, pulling
// and not, and night-drive-sound.js goes from one to the next as the revs do. No React.
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));

/** The revs each loop is made at, as the car counts them: close together low down, where an ear hears the steps. */
export const BANDS = Object.freeze([0.14, 0.2, 0.28, 0.4, 0.56, 0.76, 1]);

const even = (count, strong = []) => Array.from({ length: count }, (_, i) => [i / count, strong[i] ?? 1]);
// `fires`: when in two turns of the engine each cylinder fires, and how strongly it's heard. `idle` and `top`: turns a minute.
// `pipe`: seconds for a pulse to go down the exhaust and back, and `keeps` how much of it comes back. `hard`: how sharp a pulse
// is. `rough`: how unlike each other they are. `body`: what the car itself hums at. `clatter`: a diesel's knock. `tick`: its valves. `pops`: see popsWhenLetGo.
const ENGINES = Object.freeze({
  wren: { fires: even(4, [1, 0.78, 0.94, 0.84]), idle: 880, top: 6300, pipe: 0.0074, keeps: 0.5, hard: 0.9, rough: 0.07, body: [172, 410], tick: 0.05 },
  alderman: { fires: even(8, [1, 0.62, 1, 0.9, 0.58, 1, 0.66, 0.86]), idle: 620, top: 4700, pipe: 0.0128, keeps: 0.56, hard: 0.55, rough: 0.05, body: [88, 205], tick: 0.02 },
  magpie: { fires: even(6, [1, 0.8, 0.96, 0.84, 1, 0.76]), idle: 960, top: 7400, pipe: 0.0056, keeps: 0.62, hard: 1.25, rough: 0.05, body: [215, 620], tick: 0.04, pops: true },
  parcel: { fires: even(4, [1, 0.8, 0.94, 0.86]), idle: 720, top: 4500, pipe: 0.0104, keeps: 0.42, hard: 0.6, rough: 0.13, body: [124, 290], tick: 0.12 },
  // Its pipes aren't all one length, so the pulses come in twos: that's the burble.
  badger: { fires: [[0, 1], [0.27, 0.66], [0.5, 1], [0.79, 0.6]], idle: 900, top: 6500, pipe: 0.0086, keeps: 0.6, hard: 1.15, rough: 0.1, body: [132, 360], tick: 0.05, pops: true },
  cab: { fires: even(4, [1, 0.92, 1, 0.88]), idle: 760, top: 4300, pipe: 0.0112, keeps: 0.4, hard: 0.7, rough: 0.09, body: [112, 260], tick: 0.03, clatter: 1 },
  // And the ones in the Garage.
  small: { fires: even(3, [1, 0.88, 0.95]), idle: 950, top: 6600, pipe: 0.0066, keeps: 0.46, hard: 0.95, rough: 0.1, body: [190, 470], tick: 0.07 },
  middling: { fires: even(4, [1, 0.8, 0.95, 0.86]), idle: 860, top: 6200, pipe: 0.008, keeps: 0.5, hard: 0.9, rough: 0.07, body: [155, 380], tick: 0.04 },
  big: { fires: even(6, [1, 0.78, 0.94, 0.86, 0.98, 0.8]), idle: 760, top: 6000, pipe: 0.0092, keeps: 0.56, hard: 0.9, rough: 0.05, body: [120, 310], tick: 0.03 },
  enormous: { fires: even(8, [1, 0.5, 1, 0.94, 0.46, 1, 0.54, 0.9]), idle: 660, top: 5600, pipe: 0.0116, keeps: 0.66, hard: 1.1, rough: 0.07, body: [82, 190], tick: 0.02, pops: true },
  diesel: { fires: even(6, [1, 0.94, 0.9, 1, 0.92, 0.96]), idle: 680, top: 4100, pipe: 0.012, keeps: 0.42, hard: 0.7, rough: 0.07, body: [98, 230], tick: 0.03, clatter: 1 },
  electric: { electric: true, idle: 0, top: 9000 },
});
/** Which of them a car has: its own, or the one it was built with in the Garage. */
export const engineOf = (car) => (Object.hasOwn(ENGINES, car.plan?.engine ?? car.id) ? car.plan?.engine ?? car.id : "middling");
export const isElectric = (id) => Boolean(ENGINES[id].electric);
/** Whether what's left in its exhaust goes off when you let go of it high up. */
export const popsWhenLetGo = (id) => Boolean(ENGINES[id].pops);
/** Turns a minute at these revs. */
export const turnsAt = (id, revs) => Math.max(40, ENGINES[id].idle + ((revs - 0.14) / 0.86) * (ENGINES[id].top - ENGINES[id].idle));

/** The same run of chances every time, so a car always sounds like itself. */
export function chances(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Something that rings at `pitch`. Asked for one sample at a time. */
function rings(pitch, sharp, rate) {
  const w = (2 * Math.PI * pitch) / rate;
  const alpha = Math.sin(w) / (2 * sharp);
  const [b, a1, a2, whole] = [alpha, -2 * Math.cos(w), 1 - alpha, 1 + alpha];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return (x) => {
    const y = (b * x - b * x2 - a1 * y1 - a2 * y2) / whole;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    return y;
  };
}

/** As loud to an ear as the others, whatever's in it: what's too low for a small speaker hardly counts. */
export function evened(data, rate, goal = 0.14) {
  let [sum, all, low] = [0, 0, 0];
  for (const x of data) sum += x;
  const middle = sum / data.length;
  const slow = 1 - Math.exp((-2 * Math.PI * 190) / rate);
  for (const x of data) {
    low += (x - middle - low) * slow;
    all += (x - middle - low) ** 2;
  }
  const by = goal / Math.max(1e-6, Math.sqrt(all / data.length));
  for (let i = 0; i < data.length; i += 1) data[i] = (data[i] - middle) * by;
  return data;
}

// An electric motor: a few clean notes that climb with the wheels, and a little air.
function hum(turns, pulling, rate) {
  const length = Math.round((Math.round(turns / 60) / (turns / 60)) * rate);
  const data = new Float32Array(length);
  const around = Math.round(turns / 60); // whole turns, so the end meets the beginning
  const parts = pulling ? [[6, 1], [12, 0.34], [18, 0.16], [3, 0.3], [25, 0.05]] : [[6, 0.9], [12, 0.12], [3, 0.3]];
  for (let i = 0; i < length; i += 1) for (const [times, loud] of parts) data[i] += Math.sin((2 * Math.PI * times * around * i) / length + times) * loud * 0.17;
  return data;
}

/**
 * One loop of an engine turning `turns` times a minute, pulling or only being turned. It always starts as the first cylinder fires
 * and holds a whole number of goes round, so any two loops of an engine played at one speed stay in step.
 */
export function engineLoop(id, turns, pulling, rate) {
  const engine = ENGINES[id];
  if (engine.electric) return hum(turns, pulling, rate);
  const once = (120 / turns) * rate; // samples in one go round all the cylinders
  const goes = Math.max(6, Math.round((0.85 * rate) / once));
  const length = Math.round(goes * once);
  const every = length / goes;
  const chance = chances(Math.round(turns) * 2 + (pulling ? 1 : 0));
  const [pulses, air, knocks] = [new Float32Array(length), new Float32Array(length), new Float32Array(length)];
  const { rough, hard, clatter = 0, tick } = engine;
  // A pulse is as long as an exhaust valve's first rush, and never quicker than gas can move.
  const steep = pulling ? 0.3 / (0.5 + hard) : 0.7;
  const width = Math.max(0.0002 * rate, (every / 30) * (pulling ? 1 / (0.6 + hard * 0.4) : 1.7));
  for (let go = 0; go < goes; go += 1) {
    for (const [when, strong] of engine.fires) {
      const uneven = pulling ? rough : rough * 2.6;
      const loud = strong * (1 - uneven / 2 + (chance() - 0.5) * 2 * uneven) * (pulling ? 1 : 0.5);
      const at = (go + when + (chance() - 0.5) * 0.008 * (1 + rough * 4)) * every;
      const long = Math.ceil(width * 8);
      for (let i = 0; i < long; i += 1) {
        const into = Math.ceil(at) + i;
        const t = (into - at) / width;
        const push = Math.min(1, t / steep) * Math.exp(-t) * loud; // it bursts out, and then it only empties
        const place = ((into % length) + length) % length;
        pulses[place] += push;
        air[place] += push * (chance() * 2 - 1);
      }
      if (clatter) {
        const knock = Math.round(0.0034 * rate);
        const from = Math.round(at + every * 0.03);
        for (let i = 0; i < knock; i += 1) knocks[(from + i + length) % length] += (chance() * 2 - 1) * Math.exp((-5 * i) / knock) * (0.7 + chance() * 0.6) * (pulling ? 1 : 0.55);
      }
    }
    // Two valves to a cylinder, each with its own small tap.
    const valves = engine.fires.length * 2;
    for (let n = 0; n < valves; n += 1) {
      const from = Math.round((go + (n + 0.4) / valves) * every);
      const tap = Math.round(0.0016 * rate);
      for (let i = 0; i < tap; i += 1) knocks[(from + i) % length] += (chance() * 2 - 1) * Math.exp((-5 * i) / tap) * tick * (n % 3 ? 1.6 : 3);
    }
  }
  // Down the pipe and back, twice round the loop, so what's still ringing at the end is there at the beginning too.
  const data = new Float32Array(length);
  const delay = Math.round(engine.pipe * rate);
  const line = new Float32Array(delay);
  const [low, high] = engine.body.map((pitch, i) => rings(pitch, i ? 1.6 : 1.9, rate));
  const [gulp, clack] = [rings(pulling ? 760 : 420, 0.8, rate), rings(2300, 1.1, rate)];
  const closes = 1 - Math.exp((-2 * Math.PI * (pulling ? 4200 + hard * 2600 : 1900)) / rate);
  const soft = 1 - Math.exp((-2 * Math.PI * 1900) / rate);
  const sinks = 1 - Math.exp((-2 * Math.PI * 62) / rate); // below this there's only weight, and no speaker to hear it on
  const bursts = rate / (2 * Math.PI * (pulling ? 260 : 420));
  let [held, back, out, slow, was] = [0, 0, 0, 0, 0];
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < length; i += 1) {
      const spot = (pass * length + i) % delay;
      held += (line[spot] - held) * soft; // the far end sends back the low part, upside down
      back = pulses[i] + air[i] * 0.34 - held * engine.keeps;
      line[spot] = back;
      const gas = Math.tanh(back * (pulling ? 1.1 + hard * 0.7 : 0.8));
      out += (gas - out) * closes;
      slow += (out - slow) * sinks;
      const whole = out - slow;
      const burst = (whole - was) * bursts; // what carries from the end of a pipe is how suddenly the gas comes, not how much
      was = whole;
      const sound = whole * 0.3 + burst + low(whole) * 0.8 + high(whole) * 0.9 + gulp(air[i]) * (pulling ? 0.9 : 0.25) + clack(knocks[i]) * (clatter ? 0.75 : 0.9);
      if (pass) data[i] = sound;
    }
  }
  return evened(data, rate);
}

/** How much of each loop is heard at these revs: never more than two at once. */
export function bandsAt(revs) {
  const at = clamp(revs, BANDS[0], BANDS.at(-1));
  const over = Math.max(1, BANDS.findIndex((band) => band >= at));
  const share = (at - BANDS[over - 1]) / (BANDS[over] - BANDS[over - 1]);
  return BANDS.map((_, i) => (i === over ? share : i === over - 1 ? 1 - share : 0));
}
