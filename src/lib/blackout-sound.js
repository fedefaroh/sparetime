// What Blackout sounds like. Each sound goes with something that has just happened, and comes from
// where it happened, round whatever's in the way and back off whatever's near. What a shot and a room
// are made of is in blackout-shots.js, where you hear things from in blackout-heard.js, and what each
// place does by itself in blackout-air.js. Settings says whether it's heard, and how loud. No React.
import { airOf, runningIn, stirring } from "./blackout-air.js";
import { heardFrom, spaceAt, wayOf } from "./blackout-heard.js";
import { held } from "./blackout-rules.js";
import { ECHOES, SHOTS, TAKES, echoOf, shotOf } from "./blackout-shots.js";
import { isHeard, outFor, wakeSound } from "./system-sounds.js";

const LOUD = 0.34;
const CASES = { rifle: 0.52, smg: 0.5, pistol: 0.52, long: 0.75, shotgun: 0.9 }; // how long before each one's case is on the ground
const WEIGHT = { rifle: 1, smg: 1.12, pistol: 1.3, revolver: 1.18, long: 0.84, shotgun: 0.8, stub: 0.76 }; // how high each one's own workings sound
const MOST = 20; // as many as are placed exactly at once. Past that they're only to one side or the other
let made = null; // { audio, hiss, shots, echoes, out, ... }, and everything after `out` only while it's going

function bufferOf(audio, ears) {
  const buffer = audio.createBuffer(ears.length, ears[0].length, audio.sampleRate);
  ears.forEach((ear, i) => buffer.getChannelData(i).set(ear));
  return buffer;
}
function basics() {
  const audio = wakeSound("games");
  if (!audio) return null;
  if (made?.audio !== audio) {
    const all = new Float32Array(audio.sampleRate * 2);
    for (let i = 0; i < all.length; i += 1) all[i] = Math.random() * 2 - 1;
    made = { audio, hiss: bufferOf(audio, [all]), shots: new Map(), echoes: new Map(), out: null };
  }
  return made;
}
const shotBuffer = (kit, gun, take, quiet) => {
  const key = `${gun} ${take} ${quiet}`;
  if (!kit.shots.has(key)) kit.shots.set(key, bufferOf(kit.audio, [shotOf(gun, take, kit.audio.sampleRate, quiet)]));
  return kit.shots.get(key);
};
const echoBuffer = (kit, kind) => {
  if (!kit.echoes.has(kind)) kit.echoes.set(kind, bufferOf(kit.audio, echoOf(kind, kit.audio.sampleRate)));
  return kit.echoes.get(kind);
};

/** Works out every shot, and what comes back of it in this place, a little at a time while the picture's being got ready. */
export async function readyBlackout(w) {
  const kit = basics();
  if (!kit) return;
  const kinds = new Set();
  for (let x = -30; x <= 30; x += 3) for (let z = -126; z <= 3; z += 3) kinds.add(spaceAt(w.place, x, z).kind);
  const jobs = [...[...kinds].map((kind) => () => echoBuffer(kit, kind)), ...Object.keys(SHOTS).flatMap((gun) => Array.from({ length: TAKES }, (_, take) => () => shotBuffer(kit, gun, take, false)))];
  for (const job of jobs) {
    job();
    await new Promise((next) => { setTimeout(next, 0); });
  }
}

function tools() {
  const kit = basics();
  if (!kit || kit.out) return kit;
  const { audio } = kit;
  const out = audio.createGain();
  const ears = audio.createBiquadFilter(); // yours, for a moment after you're hit
  const hold = audio.createDynamicsCompressor(); // so a whole street shooting is never louder than one of them
  out.gain.value = LOUD;
  ears.type = "lowpass";
  ears.frequency.value = 20_000;
  ears.Q.value = 0.3;
  out.connect(ears).connect(hold).connect(outFor(audio, "games"));
  return Object.assign(kit, { out, ears, rooms: new Map(), spots: [], beds: null, running: new Map(), due: null, foot: 1, take: 0 });
}

/** Stops whatever is still going, as when the night is stopped. */
export function quietBlackout() {
  if (!made?.out) return;
  const { audio, out, ears, rooms, beds, running } = made;
  out.gain.setTargetAtTime(0, audio.currentTime, 0.03);
  const loops = [...(beds?.sources ?? []), ...[...running.values()].flatMap((one) => one.sources)];
  for (const one of loops) one.stop(audio.currentTime + 0.25);
  setTimeout(() => { ears.disconnect(); for (const room of rooms.values()) room.echo.disconnect(); }, 300);
  Object.assign(made, { out: null, beds: null });
}

/** The way into what comes back off a place. */
function roomOf(kit, kind) {
  if (!kit.rooms.has(kind)) {
    const echo = kit.audio.createConvolver(), into = kit.audio.createGain();
    echo.normalize = false;
    echo.buffer = echoBuffer(kit, kind);
    into.gain.value = ECHOES[kind].much;
    into.connect(echo).connect(kit.out);
    kit.rooms.set(kind, { echo, into });
  }
  return kit.rooms.get(kind).into;
}
const turned = (spot, w, now) => {
  const [right, up, back] = wayOf(w, spot.x, spot.y, spot.z);
  if (spot.pan.positionX) [right, up, back].forEach((v, i) => spot.pan[["positionX", "positionY", "positionZ"][i]].setTargetAtTime(v, now, 0.012));
  else if (spot.pan.pan) spot.pan.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, right)), now, 0.012);
};
/**
 * Somewhere a sound comes from, to put it into. It stays where it is while you turn. `fine` is for what you'd turn round for, as shots and feet:
 * it's placed in front, behind, above and below as well as to the side.
 */
function spotAt(kit, w, x, z, y, { fine = false, long = 2.6, wet = 1 } = {}) {
  const { audio } = kit, now = audio.currentTime, from = heardFrom(w, x, y, z), into = audio.createGain(), filter = audio.createBiquadFilter(), send = audio.createGain();
  into.gain.value = from.level;
  filter.type = "lowpass";
  filter.Q.value = 0.2;
  filter.frequency.value = Math.min(audio.sampleRate * 0.45, from.high);
  const exact = fine && kit.spots.filter((one) => one.pan.positionX).length < MOST, pan = exact ? audio.createPanner() : audio.createStereoPanner();
  if (exact) { Object.assign(pan, { panningModel: "HRTF", distanceModel: "linear", rolloffFactor: 0 }); from.way.forEach((v, i) => { pan[["positionX", "positionY", "positionZ"][i]].value = v; }); } else pan.pan.value = Math.max(-0.85, Math.min(0.85, from.way[0]));
  send.gain.value = from.echo * wet;
  into.connect(filter).connect(pan).connect(kit.out);
  filter.connect(send).connect(roomOf(kit, from.kind));
  const spot = { x, y, z, into, filter, pan, until: now + long };
  kit.spots.push(spot);
  return spot;
}

/** The noises a place makes by itself, each with what it's made of. */
const STIRRED = {
  drip: ({ tone }, at, pan) => { tone(at, 0.05, 1500, 2300, 0.07, pan); tone(at + 0.07, 0.04, 1900, 2700, 0.03, pan); },
  sign: ({ tone }, at, pan) => { tone(at, 0.5, 620, 700, 0.012, pan, "triangle"); tone(at + 0.62, 0.45, 690, 590, 0.01, pan, "triangle"); },
  cricket: ({ tone }, at, pan) => { for (let i = 0; i < 9; i += 1) tone(at + Math.floor(i / 3) * 0.34 + (i % 3) * 0.045, 0.03, 4300, 4250, 0.02, pan); },
  owl: ({ tone }, at, pan) => { for (const [when, long] of [[0, 0.42], [0.9, 0.16], [1.12, 0.7]]) tone(at + when, long, 392, 350, 0.07, pan); },
  pipe: ({ tone, noise }, at, pan) => { for (const [when, much] of [[0, 1], [0.21, 0.6], [0.36, 0.35]]) { tone(at + when, 0.2, 236, 228, 0.07 * much, pan, "triangle"); noise(at + when, 0.03, 900, 0.07 * much, pan, "bandpass"); } },
  timber: ({ tone, noise }, at, pan) => { for (let i = 0; i < 7; i += 1) { tone(at + i * 0.05 + i * i * 0.006, 0.045, 190 + i * 9, 160, 0.045, pan, "triangle"); noise(at + i * 0.05 + i * i * 0.006, 0.02, 700, 0.03, pan, "bandpass"); } },
  slump: ({ noise }, at, pan) => { noise(at, 0.5, 900, 0.06, pan); noise(at + 0.4, 0.2, 320, 0.13, pan); },
  sheet: ({ tone, noise }, at, pan) => { tone(at, 0.5, 92, 78, 0.13, pan, "triangle"); noise(at, 0.4, 520, 0.05, pan, "bandpass"); tone(at + 0.3, 0.4, 84, 74, 0.08, pan, "triangle"); },
  rope: ({ tone }, at, pan) => { for (const when of [0, 0.38, 0.55, 1.1]) { tone(at + when, 0.22, 1480, 1470, 0.022, pan); tone(at + when, 0.1, 3350, 3340, 0.01, pan); } },
  cable: ({ tone }, at, pan) => { tone(at, 2.1, 118, 104, 0.1, pan, "triangle"); tone(at + 0.2, 1.7, 237, 212, 0.03, pan); },
};

function makers(kit, w) {
  const { audio, out, hiss } = kit;
  let own = null; // what you do yourself is heard where you are
  const mine = () => {
    if (own) return own;
    own = audio.createGain();
    const send = audio.createGain();
    send.gain.value = 0.85;
    own.connect(out);
    own.connect(send).connect(roomOf(kit, spaceAt(w.place, w.x, w.z, w.y).kind));
    return own;
  };
  const to = (pan) => {
    if (pan.into) return pan.into;
    const place = audio.createStereoPanner();
    place.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    place.connect(mine());
    return place;
  };
  const noise = (at, long, pitch, level, pan = 0, type = "lowpass") => {
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const volume = audio.createGain();
    source.buffer = hiss;
    filter.type = type;
    filter.frequency.setValueAtTime(pitch, at);
    if (type === "lowpass") filter.frequency.exponentialRampToValueAtTime(Math.max(90, pitch * 0.12), at + long);
    volume.gain.setValueAtTime(level, at);
    volume.gain.exponentialRampToValueAtTime(0.0008, at + long);
    source.connect(filter).connect(volume).connect(to(pan));
    source.loop = true;
    source.start(at, Math.random() * 1.9, long + 0.02);
  };
  const tone = (at, long, from, down, level, pan = 0, type = "sine") => {
    const wave = audio.createOscillator();
    const volume = audio.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(down, at + long);
    volume.gain.setValueAtTime(level, at);
    volume.gain.exponentialRampToValueAtTime(0.0008, at + long);
    wave.connect(volume).connect(to(pan));
    wave.start(at);
    wave.stop(at + long + 0.02);
  };
  const click = (at, level = 0.3, pitch = 2400, pan = 0) => {
    noise(at, 0.035, pitch, level, pan, "bandpass");
    tone(at, 0.03, pitch * 0.4, pitch * 0.2, level * 0.4, pan, "square");
  };
  /** A shot, whoever's it is. */
  const bang = (gun, level, pan = 0, quiet = false) => {
    const source = audio.createBufferSource(), volume = audio.createGain();
    kit.take = (kit.take + 1 + Math.floor(Math.random() * (TAKES - 1))) % TAKES; // never the same one twice running
    source.buffer = shotBuffer(kit, gun, kit.take, quiet);
    source.playbackRate.value = 0.97 + Math.random() * 0.06;
    volume.gain.value = level * SHOTS[gun].level * (quiet ? 0.42 : 1);
    source.connect(volume).connect(to(pan));
    source.start();
  };
  /** One foot, on whatever's under it: the heel, and then the rest of it. `much` is how hard, and `quick` is running. */
  const foot = (on, much, pan, quick) => {
    const now = audio.currentTime, each = 0.85 + Math.random() * 0.3, next = quick ? 0.045 : 0.085, level = much * each;
    if (on === "metal") { noise(now, 0.04, 1300, 0.5 * level, pan, "bandpass"); for (const [pitch, loud] of [[386, 0.17], [911, 0.08], [1570, 0.04]]) tone(now, 0.24, pitch * (0.97 + each * 0.03), pitch * 0.985, loud * level, pan, "triangle"); noise(now + next, 0.05, 2100, 0.24 * level, pan, "bandpass"); }
    else if (on === "grass") { noise(now, 0.09, 420, 0.5 * level, pan); noise(now + 0.01, 0.13, 2600 * each, 0.3 * level, pan, "bandpass"); noise(now + next, 0.1, 3600 * each, 0.16 * level, pan, "bandpass"); }
    else if (on === "snow") { noise(now, 0.1, 1050 * each, 1.15 * level, pan, "bandpass"); for (let i = 0; i < 4; i += 1) noise(now + 0.025 + i * 0.018 + Math.random() * 0.008, 0.022, 1700 + Math.random() * 1400, 0.56 * level, pan, "bandpass"); noise(now + next + 0.03, 0.08, 640, 0.85 * level, pan, "bandpass"); } // it gives, and then it packs down
    else if (on === "carpet") { noise(now, 0.075, 620, 1.5 * level, pan); noise(now + next, 0.07, 760, 0.5 * level, pan, "bandpass"); }
    else if (on === "wood") { tone(now, 0.09, 128 * each, 74, 0.62 * level, pan, "triangle"); noise(now, 0.04, 1000, 0.5 * level, pan, "bandpass"); noise(now + next, 0.045, 1500, 0.26 * level, pan, "bandpass"); }
    else { tone(now, 0.045, 118, 66, 0.36 * level, pan); noise(now, 0.045, 1700 * each, 0.62 * level, pan, "bandpass"); noise(now + next, 0.06, 2700 * each, 0.3 * level, pan, "bandpass"); noise(now + next, 0.07, 480, 0.3 * level, pan); }
  };
  return { audio, now: audio.currentTime, noise, tone, click, bang, foot };
}

/** Everything that goes on all the time. Asked with every picture, it starts what should be going and moves it all to where it is from you now. */
export function blackoutAir(w) {
  if (!isHeard("games")) { quietBlackout(); return; }
  const kit = tools();
  if (!kit || kit.audio.state !== "running") return;
  const { audio, hiss, out } = kit, now = audio.currentTime;
  kit.spots = kit.spots.filter((one) => one.until > now);
  for (const one of kit.spots) turned(one, w, now);
  if (!kit.beds) {
    const sources = [], layer = (type, sharp, pan, from) => {
      const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), volume = audio.createGain(), side = audio.createStereoPanner();
      Object.assign(source, { buffer: hiss, loop: true });
      filter.type = type; filter.Q.value = sharp; volume.gain.value = 0; side.pan.value = pan;
      source.connect(filter).connect(volume).connect(side).connect(out);
      source.start(now, from); sources.push(source);
      return { filter, volume };
    };
    kit.beds = { sources, wind: [layer("lowpass", 0.5, -0.6, 0), layer("lowpass", 0.5, 0.6, 1)], leaves: [layer("bandpass", 0.5, -0.5, 0.4), layer("bandpass", 0.5, 0.5, 1.4)], whistle: [layer("bandpass", 22, 0.25, 0.7)] };
  }
  const air = airOf(w);
  if (!(now - (kit.airAt ?? -1) < 0.08)) { // a few times a second's enough for the wind
    kit.airAt = now;
    for (const name of ["wind", "leaves", "whistle"]) for (const { filter, volume } of kit.beds[name]) { filter.frequency.setTargetAtTime(air[name].pitch, now, 0.25); volume.gain.setTargetAtTime(air[name].level, now, 0.25); }
    const going = runningIn(w);
    for (const [id, one] of kit.running) if (!going.some((g) => g.id === id)) { one.volume.gain.setTargetAtTime(0, now, 0.3); one.sources.forEach((source) => source.stop(now + 1.5)); one.spot.until = now + 1.6; kit.running.delete(id); }
    for (const g of going) {
      if (!kit.running.has(g.id)) {
        const spot = spotAt(kit, w, g.x, g.z, g.y, { fine: true, long: 1e9, wet: 0.3 }), volume = audio.createGain(), sources = [1, 2.01, 3].map((k, i) => { const wave = audio.createOscillator(), share = audio.createGain(); wave.type = "triangle"; wave.frequency.value = g.pitch * k; share.gain.value = [0.5, 0.3, 0.16][i]; wave.connect(share).connect(volume); return wave; });
        volume.gain.value = 0;
        let last = volume;
        if (g.chug) { // it's the beat of it you hear first
          const beat = audio.createOscillator(), deep = audio.createGain(), chug = audio.createGain(), puff = audio.createBufferSource(), low = audio.createBiquadFilter(), some = audio.createGain();
          beat.type = "sawtooth"; beat.frequency.value = g.chug; deep.gain.value = 0.45; chug.gain.value = 0.55; beat.connect(deep).connect(chug.gain);
          Object.assign(puff, { buffer: hiss, loop: true }); low.type = "lowpass"; low.frequency.value = 620; some.gain.value = 0.5; puff.connect(low).connect(some).connect(volume);
          volume.connect(chug); last = chug; sources.push(beat, puff);
        }
        last.connect(spot.into); sources.forEach((source) => source.start(now)); kit.running.set(g.id, { spot, volume, sources });
      }
      const one = kit.running.get(g.id), from = heardFrom(w, g.x, g.y, g.z), far = Math.hypot(g.x - w.x, g.z - w.z);
      one.volume.gain.setTargetAtTime((g.level * from.level) / (1 + (far / 5) ** 1.6), now, 0.15); one.spot.filter.frequency.setTargetAtTime(Math.min(audio.sampleRate * 0.45, from.high), now, 0.2);
    }
  }
  if (kit.due === null) kit.due = w.time + 2;
  const stir = stirring(w, kit.due);
  if (stir) {
    const { what, at: [x, y, z], next } = stir, far = Math.hypot(x - w.x, y - w.eye, z - w.z), spot = spotAt(kit, w, x, z, y, { fine: true, long: 3.4, wet: 0.7 });
    spot.into.gain.value *= 1.5 / (1 + far * 0.05);
    STIRRED[what](makers(kit, w), now + 0.02, spot);
    kit.due = next;
  }
}

export function blackoutSound(e, w) {
  const kit = tools();
  if (!kit) return;
  const { now, noise, tone, click, bang, foot } = makers(kit, w);
  const spots = new Map(); // all of one thing comes from one place
  const side = (x, z, y = 1.1, fine = false) => { const key = `${x} ${y} ${z}`; if (!spots.has(key)) spots.set(key, spotAt(kit, w, x, z, y, { fine })); return spots.get(key); };

  // What it landed on, a little after.
  const struck = (m, much) => {
    if (!m.normal || m.glass) return;
    const d = Math.hypot(m.at[0] - w.x, m.at[2] - w.z), level = much / (1 + d * 0.09), pan = side(m.at[0], m.at[2], m.at[1]), at = now + 0.03 + d * 0.0029;
    if (m.stuff === "metal") { tone(at, 0.26, 1900 + Math.random() * 900, 1500, 0.09 * level, pan, "triangle"); noise(at, 0.04, 4200, 0.3 * level, pan, "bandpass"); if (Math.random() < 0.3) tone(at + 0.03, 0.3, 3100, 900, 0.045 * level, pan); }
    else if (m.stuff === "wood" || m.stuff === "bark") { tone(at, 0.07, 340, 150, 0.4 * level, pan, "triangle"); noise(at, 0.06, 1700, 0.34 * level, pan, "bandpass"); }
    else if (m.stuff === "soft" || m.stuff === "earth") noise(at, 0.09, 420, 0.4 * level, pan);
    else if (m.stuff === "pane") { noise(at, 0.07, 5600, 0.26 * level, pan, "bandpass"); tone(at, 0.09, 2900, 2500, 0.05 * level, pan); }
    else { noise(at, 0.08, 2300, 0.34 * level, pan, "bandpass"); noise(at + 0.07, 0.16, 1200, 0.1 * level, pan, "bandpass"); }
  };
  if (e.type === "shot") {
    e.marks.slice(0, 3).forEach((m) => struck(m, e.marks.length > 1 ? 0.6 : 1));
    if (e.gun in CASES) { const at = now + CASES[e.gun] + Math.random() * 0.06; [0, 0.09, 0.15].forEach((more, i) => tone(at + more, 0.05, (e.gun === "shotgun" ? 900 : 3300) + i * 240, e.gun === "shotgun" ? 700 : 3000, 0.03 / (i + 1), 0.35, "triangle")); } // the case, on the ground
    const heavy = WEIGHT[e.gun] ?? 1;
    bang(e.gun, 1.05, 0, e.quiet);
    if (e.gun === "shotgun") { click(now + 0.36, 0.34, 1200); click(now + 0.55, 0.38, 1700); } else if (e.gun === "long") { click(now + 0.3, 0.16, 1500); click(now + 0.46, 0.2, 2100); } else click(now + 0.045, e.quiet ? 0.2 : 0.09, 3000 * heavy);
  } else if (e.type === "theirs") {
    const { x, z, y = 0, gun, quiet } = e.e, kind = gun in SHOTS ? gun : "rifle", far = Math.hypot(x - w.x, z - w.z), pan = side(x, z, y + 1.3, true);
    bang(kind, 0.86 / (1 + far * 0.06), pan, Boolean(quiet));
    struck(e, 0.7);
    if (e.past) { const [right] = wayOf(w, x, y + 1.3, z), by = Math.random() < 0.5 ? -0.5 : 0.5; noise(now + 0.008, 0.028, 6400, 0.5, right * 0.5 + by, "bandpass"); noise(now + 0.02, 0.13, 2300, 0.2, -right * 0.6 + by, "bandpass"); } // it goes by your ear before you've heard where from
  } else if (e.type === "fit") { // on the thread, round, and tight
    for (const [when, level, pitch] of [[0, 0.2, 1300], [0.16, 0.12, 2300], [0.27, 0.12, 2400], [0.38, 0.14, 2500], [0.52, 0.34, 1700]]) click(now + when, level, pitch);
  } else if (e.type === "swap" || e.type === "take") {
    click(now + 0.02, 0.16, 1500);
    click(now + 0.22, 0.26, 2100);
  } else if (e.type === "shell") click(now, 0.32, 1500);
  else if (e.type === "reload") [[0.15, 0.32, 1700], [0.6, 0.42, 1300], [0.83, 0.3, 2600], [0.89, 0.34, 2100]].forEach(([when, level, pitch]) => click(now + e.long * when, level, pitch * (WEIGHT[held(w)?.kind] ?? 1))); // out, in, and pulled back
  else if (e.type === "jump") noise(now, 0.08, 700, 0.12);
  else if (e.type === "land") {
    noise(now, 0.1, 620, 0.12 + e.hard * 0.25);
    tone(now, 0.09, 90, 48, 0.12 + e.hard * 0.3);
  } else if (e.type === "step") {
    if (!e.loud) return;
    kit.foot = -kit.foot;
    foot(spaceAt(w.place, w.x, w.z, w.y).floor, e.loud > 8 ? 0.34 : 0.18, kit.foot * 0.13, e.loud > 8);
  } else if (e.type === "out") { // on your way out of the shed: its latch, its door, and your feet
    if (e.what === "latch") { click(now, 0.3, 1500, 0.1); click(now + 0.06, 0.22, 900, 0.1); }
    else if (e.what === "door") { tone(now, 0.5, 290, 205, 0.035, -0.1, "triangle"); noise(now + 0.05, 0.45, 500, 0.12, 0, "bandpass"); tone(now + 0.62, 0.12, 105, 60, 0.3, -0.3); }
    else { kit.foot = -kit.foot; foot(e.what === "board" ? "wood" : spaceAt(w.place, w.x, w.z, w.y).floor, 0.2, kit.foot * 0.13, false); }
  } else if (e.type === "door") {
    const pan = side(e.x, e.z, 1.1, true);
    const level = 1 / (1 + Math.hypot(e.x - w.x, e.z - w.z) * 0.12);
    if (e.kick) { tone(now, 0.18, 95, 42, 0.95 * level, pan); noise(now, 0.07, 1500, 0.6 * level, pan, "bandpass"); noise(now + 0.03, 0.18, 620, 0.5 * level, pan); tone(now + 0.17, 0.09, 180, 90, 0.5 * level, pan, "triangle"); return; } // the frame going, and then the wall
    click(now, 0.2 * level, 900, pan);
    if (e.loud) tone(now, 0.12, 120, 60, 0.6 * level, pan);
    else tone(now + 0.03, 0.22, 310, 240, 0.035 * level, pan, "triangle");
  } else if (e.type === "rattle") { const pan = side(e.x, e.z); if (e.thump) { const level = 1 / (1 + Math.hypot(e.x - w.x, e.z - w.z) * 0.1); tone(now, 0.13, 88, 48, 0.7 * level, pan); noise(now, 0.06, 700, 0.35 * level, pan); return; } for (const more of [0, 0.09, 0.2]) { click(now + more, 0.2, 1100, pan); tone(now + more, 0.05, 150, 110, 0.14, pan, "triangle"); }
  } else if (e.type === "stack") { const pan = side(e.x, e.z), level = 0.3 / (1 + Math.hypot(e.x - w.x, e.z - w.z) * 0.1); for (const more of [0, 0.13, 0.27]) tone(now + more, 0.06, 95, 50, level, pan);
  } else if (e.type === "throw") noise(now, 0.16, 900, 0.09, e.x === undefined ? 0 : side(e.x, e.z), "bandpass");
  else if (e.type === "horn") {
    const level = 0.11 / (1 + Math.hypot(e.x - w.x, e.z - w.z) * 0.045), pan = side(e.x, e.z);
    for (const pitch of [392, 494]) tone(now, 0.3, pitch, pitch, level, pan, "square");
  } else if (e.type === "branch") {
    const pan = side(e.at[0], e.at[2], e.at[1]), level = 1 / (1 + Math.hypot(e.at[0] - w.x, e.at[2] - w.z) * 0.08);
    if (w.place.id === "orchard") for (let i = 0; i < 2; i += 1) tone(now + 0.55 + i * 0.13, 0.05, 150 - i * 20, 90, 0.2 * level, pan, "triangle"); // an apple or two, on the grass
    else { noise(now + 0.05, 0.5, 900, 0.1 * level, pan); noise(now + 0.45, 0.16, 300, 0.16 * level, pan); } // snow, coming off and landing
    if (e.down) { noise(now, 0.035, 2600, 0.5 * level, pan, "bandpass"); tone(now, 0.06, 520, 190, 0.28 * level, pan, "triangle"); noise(now + 0.07, 0.03, 1900, 0.3 * level, pan, "bandpass"); noise(now + 0.8, 0.22, 520, 0.3 * level, pan); }
  } else if (e.type === "break") {
    const pan = side(e.at[0], e.at[2], e.at[1]), level = 1 / (1 + Math.hypot(e.at[0] - w.x, e.at[2] - w.z) * 0.06), big = e.kind === "window", what = e.kind === "goods" ? w.place.glass[e.i].what : e.kind;
    if (what === "tire") { noise(now, 0.07, 500, 0.9 * level, pan); noise(now + 0.04, 1.5, 3800, 0.22 * level, pan, "bandpass"); noise(now + 0.3, 1.5, 2300, 0.1 * level, pan, "bandpass"); return; }
    if (what === "crate") { noise(now, 0.05, 1500, 0.55 * level, pan, "bandpass"); tone(now, 0.08, 300, 140, 0.35 * level, pan, "triangle"); if (e.down) { noise(now + 0.05, 0.12, 900, 0.45 * level, pan, "bandpass"); for (let i = 0; i < 6; i += 1) tone(now + 0.16 + i * 0.07, 0.05, 190 - i * 9, 100, 0.16 * level, pan, "triangle"); } return; }
    if (what === "drum") { tone(now, 0.5, 148, 92, 0.55 * level, pan, "triangle"); tone(now, 0.22, 402, 380, 0.16 * level, pan, "sine"); noise(now + 0.05, 1.3, 1500, 0.12 * level, pan, "bandpass"); return; }
    if (what === "dish") { tone(now, 0.9, 262, 251, 0.34 * level, pan, "triangle"); tone(now, 0.6, 611, 596, 0.16 * level, pan, "sine"); noise(now, 0.05, 3200, 0.3 * level, pan, "bandpass"); if (e.down) { tone(now + 0.3, 0.5, 130, 84, 0.5 * level, pan, "triangle"); noise(now + 0.3, 0.3, 1400, 0.35 * level, pan, "bandpass"); } return; }
    if (what === "case") { noise(now, 0.1, 420, 0.7 * level, pan); noise(now + 0.05, 0.16, 1900, 0.18 * level, pan, "bandpass"); return; }
    if (what === "tank") { tone(now, 0.12, 210, 110, 0.5 * level, pan, "triangle"); noise(now + 0.04, 1.8, 2400, 0.16 * level, pan, "bandpass"); return; }
    if (what === "panel") { noise(now, 0.05, 1300, 0.6 * level, pan, "bandpass"); tone(now, 0.09, 240, 110, 0.4 * level, pan, "triangle"); if (e.down) { noise(now + 0.05, 0.16, 800, 0.5 * level, pan, "bandpass"); for (let i = 0; i < 4; i += 1) tone(now + 0.3 + i * 0.08, 0.05, 210 - i * 18, 120, 0.15 * level, pan, "triangle"); } return; }
    if (what === "piano") { noise(now, 0.04, 1400, 0.4 * level, pan, "bandpass"); for (let i = 0; i < 4; i += 1) { const pitch = 110 * 2 ** (Math.floor(Math.random() * 34) / 12); tone(now + i * 0.012, 1.8, pitch, pitch * 0.997, 0.075 * level, pan, "triangle"); } return; }
    if (what === "vase" || what === "plates") { for (let i = 0; i < (what === "vase" ? 5 : 8); i += 1) tone(now + i * 0.035 + Math.random() * 0.03, 0.09, 1100 + Math.random() * 1500, 900 + Math.random() * 900, 0.08 * level, pan, "triangle"); noise(now, 0.12, 2600, 0.4 * level, pan, "bandpass"); noise(now + 0.3, 0.1, 3000, 0.15 * level, pan, "bandpass"); return; }
    if (what === "chandelier" && e.down) { for (let i = 0; i < 9; i += 1) tone(now + i * 0.05, 0.14, 2600 + Math.random() * 2200, 2300 + Math.random() * 1500, 0.045 * level, pan); tone(now + 0.75, 0.2, 130, 60, 0.6 * level, pan, "triangle"); noise(now + 0.75, 0.7, 4200, 0.55 * level, pan, "bandpass"); for (let i = 0; i < 12; i += 1) tone(now + 0.8 + i * 0.06 + Math.random() * 0.05, 0.12, 1900 + Math.random() * 2600, 1700 + Math.random() * 1400, 0.05 * level, pan); return; }
    if (what === "bulb") { noise(now, 0.04, 5200, 0.25 * level, pan, "bandpass"); tone(now, 0.05, 1900, 900, 0.08 * level, pan); return; }
    if (what === "sack" || what === "cheese" || what === "loaf") { noise(now, 0.13, 380, 0.55 * level, pan); return; }
    if (what === "hanging" || what === "tea") { tone(now, what === "tea" ? 0.25 : 0.9, 920, 900, 0.1 * level, pan, "triangle"); tone(now, 0.5, 2340, 2300, 0.045 * level, pan); noise(now, 0.03, 4200, 0.3 * level, pan, "bandpass"); return; }
    if (what === "flowers") { tone(now, 0.08, 260, 130, 0.4 * level, pan, "triangle"); noise(now + 0.02, 0.2, 900, 0.3 * level, pan); noise(now + 0.62, 0.16, 420, 0.5 * level, pan); return; }
    if (what === "clock" && e.kind === "goods") tone(now + 0.02, 0.7, 2050, 2040, 0.06 * level, pan, "triangle");
    noise(now + 0.01, 0.09, 5600, 0.3 * level, pan, "bandpass");
    if (!e.down) tone(now + 0.01, 0.1, 3100, 2600, 0.06 * level, pan);
    else if (e.kind === "bottle") for (let i = 0; i < 3; i += 1) tone(now + 0.01 + i * 0.03, 0.12, 2500 + i * 620, 2100 + i * 500, 0.06 * level, pan);
    else {
      noise(now + 0.03, big ? 0.5 : 0.3, 4300, 0.3 * level, pan, "bandpass");
      for (let i = 0; i < (big ? 11 : 6); i += 1) tone(now + 0.05 + i * 0.05 + Math.random() * 0.06, 0.12, 1900 + Math.random() * 2600, 1700 + Math.random() * 1400, 0.055 * level, pan); // and on the pavement
    }
  } else if (e.type === "smash") {
    const pan = side(e.at[0], e.at[2], e.at[1]);
    const level = 1 / (1 + Math.hypot(e.at[0] - w.x, e.at[2] - w.z) * 0.06);
    noise(now, 0.14, 5200, 0.3 * level, pan, "bandpass");
    for (let i = 0; i < 4; i += 1) tone(now + i * 0.035, 0.13, 2300 + i * 640, 1900 + i * 500, 0.07 * level, pan);
  } else if (e.type === "hush") {
    noise(now, 0.09, 520, 0.2);
    tone(now + 0.22, 0.12, 90, 50, 0.22);
  } else if (e.type === "flare") noise(now, 1.4, 2600, 0.1, side(e.x, e.z), "bandpass");
  else if (e.type === "fuse") {
    click(now, 0.3, 1900);
    click(now + 0.12, 0.24, 2500);
  } else if (e.type === "hit") click(now + 0.02, 0.4, 1500);
  else if (e.type === "down" && w.yard) [[0.02, 0.5, 1900], [0.09, 0.3, 700], [0.34, 0.34, 420]].forEach(([when, level, pitch]) => click(now + when, level, pitch)); // a board, going over
  else if (e.type === "board") click(now, 0.3 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 14), 620, side(e.x, e.z));
  else if (e.type === "down") {
    click(now + 0.02, 0.5, 1900);
    click(now + 0.08, 0.36, 1200);
    tone(now + 0.34, 0.14, 95, 48, 0.4);
  } else if (e.type === "hurt") {
    tone(now, 0.2, 110, 40, 0.9);
    noise(now, 0.12, 700, 0.5);
    kit.ears.frequency.cancelScheduledValues(now); // and everything goes dull for a moment
    kit.ears.frequency.setValueAtTime(1100, now);
    kit.ears.frequency.exponentialRampToValueAtTime(20_000, now + 0.9);
  } else if (e.type === "tread") { // somebody else's feet
    const who = w.crew.find((one) => one.x === e.x && one.z === e.z), y = who?.y ?? 0;
    foot(spaceAt(w.place, e.x, e.z, y).floor, 0.2 + e.near * 0.6, side(e.x, e.z, y + 0.1, true), (who?.moving ?? 0) > 3.6);
  }
  else if (e.type === "fell") tone(now + 0.1, 0.16, 90, 46, 0.5 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 9), side(e.x, e.z));
  else if (e.type === "torch") click(now, 0.24, 2900);
  else if (e.type === "groan") { // one breath, from wherever they are
    const [pitch, long] = { walker: [84, 0.95], crawler: [104, 0.6], runner: [168, 0.42], big: [50, 1.3], singer: [232, 0.7], smith: [34, 1.7] }[e.kind];
    const near = 1 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 5);
    const at = pitch * (0.92 + Math.random() * 0.16);
    tone(now, long, at, at * 0.7, 0.34 * near, side(e.x, e.z, 1.3, true), "sawtooth");
    tone(now + 0.03, long, at * 1.02, at * 0.66, 0.22 * near, side(e.x, e.z, 1.3, true), "sawtooth");
    noise(now, long, at * 7, 0.2 * near, side(e.x, e.z, 1.3, true), "bandpass");
  } else if (e.type === "breath") noise(now, 0.9, 2100, 0.26 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 12), side(e.x, e.z, 1.7, true), "bandpass"); // in, and then you've a moment
  else if (e.type === "cry") { // one long note that goes up and falls off, and its echo off the far shops
    const near = 1 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 16), pan = side(e.x, e.z, 1.7, true);
    for (const [after, level] of [[0, 1], [0.42, 0.25]]) for (const [k, much] of [[1, 0.3], [1.012, 0.22], [2.01, 0.1]]) { tone(now + after, 0.45, 520 * k, 840 * k, much * near * level, pan, "triangle"); tone(now + after + 0.4, 1.1, 840 * k, 470 * k, much * near * level, pan, "triangle"); }
    noise(now + 0.1, 1.3, 2600, 0.07 * near, pan, "bandpass");
  } else if (e.type === "hushed") { // cut off short
    const near = 1 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 9); tone(now, 0.12, 560, 210, 0.3 * near, side(e.x, e.z, 1.7, true), "triangle");
  } else if (e.type === "stomp" || e.type === "pound" || e.type === "reel") { // each foot, a fist through the boards, and back on their heels
    const big = e.type === "pound" ? 1.5 : 1, near = big / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 9), pan = side(e.x, e.z, 0.3, true);
    tone(now, 0.24, 74, 32, 0.95 * near, pan); noise(now, 0.1, 380, 0.42 * near, pan);
    if (e.type === "pound") noise(now + 0.02, 0.16, 1100, 0.5 * near, pan);
    if (e.type === "reel") { tone(now, 1, 58, 36, 0.5 * near, pan, "sawtooth"); noise(now, 0.9, 300, 0.25 * near, pan, "bandpass"); }
  } else if (e.type === "swipe") noise(now, 0.16, 900, 0.3, side(e.x, e.z), "bandpass");
  else if (e.type === "shove") {
    noise(now, 0.1, 600, 0.5);
    tone(now, 0.12, 130, 60, 0.6);
  } else if (e.type === "nail" || e.type === "nailed") { // a hammer, and then the one that sets it
    const pan = side(e.x, e.z), last = e.type === "nailed";
    click(now, 0.34, 1900, pan); tone(now, 0.07, last ? 240 : 310, last ? 130 : 200, 0.34, pan, "triangle"); noise(now, 0.05, 900, 0.2, pan);
    if (last) { tone(now + 0.02, 0.12, 120, 70, 0.4, pan); tone(now + 0.14, 0.05, 330, 210, 0.14, pan, "triangle"); }
  } else if (e.type === "tear") { // hands on a board, and the nails giving. It's lower and harder the fewer there are left
    const pan = side(e.x, e.z, 1.2, true), level = (1.15 - e.left * 0.13) / (1 + Math.hypot(e.x - w.x, e.z - w.z) * 0.075), low = 1 - (4 - e.left) * 0.09;
    tone(now, 0.14, 128 * low, 62, 0.75 * level, pan); noise(now, 0.07, 800, 0.4 * level, pan);
    tone(now + 0.1, 0.24, (430 + e.near * 260) * low, (300 + e.near * 200) * low, 0.06 * level, pan, "sawtooth"); noise(now + 0.1, 0.2, 1500, 0.07 * level, pan, "bandpass");
  } else if (e.type === "snap" || e.type === "kicked") { // one comes away, and lands
    const pan = side(e.x, e.z, 1.2, true), level = (e.left ? 1 : 1.3) / (1 + Math.hypot(e.x - w.x, e.z - w.z) * 0.06);
    click(now, 0.7 * level, 1500, pan); noise(now, 0.16, 2100, 0.6 * level, pan, "bandpass"); tone(now, 0.12, 210, 80, 0.6 * level, pan, "triangle");
    for (const [when, much] of [[0.36, 0.5], [0.47, 0.3], [0.55, 0.16]]) { tone(now + when, 0.07, 260, 150, much * level, pan, "triangle"); noise(now + when, 0.04, 1100, much * 0.5 * level, pan); }
    if (!e.left) { tone(now + 0.05, 0.4, 82, 38, 0.8 * level, pan); noise(now + 0.05, 0.3, 420, 0.5 * level, pan); } // and that's them in
  } else if (e.type === "climb") { const pan = side(e.x, e.z, 1, true), level = 0.5 / (1 + Math.hypot(e.x - w.x, e.z - w.z) * 0.12); noise(now, 0.34, 520, 0.5 * level, pan); tone(now + 0.3, 0.1, 110, 60, 0.6 * level, pan); noise(now + 0.55, 0.3, 430, 0.4 * level, pan);
  } else if (e.type === "limb") { // cloth, and then something dropped
    const pan = side(e.x, e.z, 0.8, true), level = 1 / (1 + Math.hypot(e.x - w.x, e.z - w.z) * 0.09);
    noise(now, 0.13, 2600, 0.32 * level, pan, "bandpass"); noise(now + 0.05, 0.1, 1500, 0.24 * level, pan, "bandpass"); tone(now + 0.52, 0.09, 105, 58, 0.45 * level, pan); noise(now + 0.52, 0.06, 420, 0.3 * level, pan);
  } else if (e.type === "stock") [[0, 0.34, 1100], [0.13, 0.26, 2300], [0.21, 0.26, 2500], [0.29, 0.26, 2200], [0.4, 0.3, 1500]].forEach(([when, level, pitch]) => click(now + when, level, pitch));
  else if (e.type === "strike") for (let i = 0; i < e.n; i += 1) { // the clock at the end of the street
    tone(now + i * 0.95, 1.7, 294, 292, 0.26);
    tone(now + i * 0.95, 0.9, 706, 700, 0.09);
  } else if (e.type === "lamp") for (let i = 0; i < 5; i += 1) tone(now + i * 0.03, 0.12, 2600 + Math.random() * 2400, 1900, 0.07);
  else if (e.type === "cut") { // everything goes off at once
    click(now, 0.5, 700);
    tone(now, 1.1, 100, 34, 0.5, 0, "triangle");
  } else if (e.type === "hands") for (let i = 0; i < 6; i += 1) click(now + i * 0.5, 0.26, 1100 + (i % 2) * 300, side(e.x, e.z)); // somebody at the switch, or the pump
  else if (e.type === "pump") { // it turns over, coughs, and catches
    for (const [when, level] of [[0, 0.3], [0.34, 0.4], [0.62, 0.5]]) { noise(now + when, 0.16, 700, level); tone(now + when, 0.14, 92, 50, level); }
  } else if (e.type === "beat") tone(now, 0.13, 74, 46, 0.34 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 12), side(e.x, e.z));
  else if (e.type === "stretch" || e.type === "ready") { // a breaker going over, and the next lot of lamps
    click(now, 0.4, 900);
    for (let i = 0; i < 4; i += 1) click(now + 0.12 + i * 0.09, 0.14, 1500 - i * 60);
    if (e.type === "ready") tone(now + 0.2, 1.2, 392, 390, 0.12);
  } else if (e.type === "page") for (const [when, pitch] of [[0, 3200], [0.16, 2600]]) noise(now + when, 0.12, pitch, 0.1, 0, "bandpass");
  else if (e.type === "wardrobe") { // the catch, and then the hinges
    click(now, 0.2, 1300);
    tone(now + 0.06, 0.34, 270, 210, 0.05, 0, "triangle");
  } else if (e.type === "key") for (let i = 0; i < 3; i += 1) tone(now + i * 0.07, 0.16, 2500 + i * 420, 2300 + i * 400, 0.07);
  else if (e.type === "unlock") {
    click(now, 0.26, 1500);
    click(now + 0.16, 0.44, 800);
  } else if (e.type === "caught") { // it stops on you, and hums
    click(now, 0.5, 620);
    tone(now + 0.05, 0.7, 118, 112, 0.3, 0, "triangle");
  } else if (e.type === "spark") for (const [when, level] of [[0, 0.16], [0.05, 0.1], [0.13, 0.13]]) noise(now + when, 0.035, 4200, level, 0, "bandpass");
  else if (e.type === "mended") { // it goes tight, and rings
    click(now, 0.34, 1300);
    tone(now + 0.04, 1.1, 196, 194, 0.2, 0, "triangle");
    tone(now + 0.04, 0.7, 392, 389, 0.08);
  } else if (e.type === "raise") { // the switch goes over, and it starts to climb
    click(now, 0.46, 860);
    tone(now + 0.06, 2.4, 58, 116, 0.26, 0, "triangle");
  } else if (e.type === "sweep") click(now, 0.22, 480);
  else if (e.type === "blind") tone(now + 0.08, 1.3, 120, 32, 0.4, 0, "triangle");
  else if (e.type === "stall") {
    click(now, 0.4, 700);
    for (const [when, level] of [[0.1, 0.4], [0.5, 0.28], [1.05, 0.18]]) tone(now + when, 0.2, 70, 38, level, side(e.x, e.z));
  } else if (e.type === "power") { // the lever, the hum, and the windows one by one
    tone(now, 0.09, 120, 60, 0.9);
    click(now, 0.5, 900);
    for (let i = 0; i < 9; i += 1) click(now + 0.6 + i * 0.32, 0.16, 1200 - i * 40);
    tone(now + 0.5, 3.6, 100, 100, 0.16, 0, "triangle");
  } else if (e.type === "dawn") [523, 659, 784, 1047].forEach((pitch, i) => tone(now + 0.6 + i * 0.42, 1.6, pitch, pitch * 0.998, 0.12)); // the town clock
}
