// What Blackout sounds like. Each sound goes with something that has just happened, and comes from
// where it happened. Settings says whether it's heard, and how loud. No React.
import { outFor, wakeSound } from "./system-sounds.js";

const LOUD = 0.34;
const CASES = { rifle: 0.52, smg: 0.5, pistol: 0.52, long: 0.75, shotgun: 0.9 }; // how long before each one's case is on the ground
let made = null; // { audio, out, hiss }

function tools() {
  const audio = wakeSound("games");
  if (!audio) return null;
  if (made?.audio !== audio) {
    const hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    made = { audio, hiss, out: null };
  }
  if (!made.out) {
    const out = audio.createGain();
    const hold = audio.createDynamicsCompressor(); // so a whole street shooting is never louder than one of them
    out.gain.value = LOUD;
    out.connect(hold).connect(outFor(audio, "games"));
    made.out = out;
  }
  return made;
}

/** Stops whatever is still going, as when the night is stopped. */
export function quietBlackout() {
  if (!made?.out) return;
  made.out.gain.setTargetAtTime(0, made.audio.currentTime, 0.03);
  made.out = null;
}

export function blackoutSound(e, w) {
  const kit = tools();
  if (!kit) return;
  const { audio, out, hiss } = kit;
  const now = audio.currentTime;
  const side = (x, z) => -Math.sin(Math.atan2(-(x - w.x), -(z - w.z)) - w.yaw);
  const to = (pan) => {
    const place = audio.createStereoPanner();
    place.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    place.connect(out);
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
    source.start(at, Math.random() * 0.4, long + 0.02);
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

  // What it landed on, a little after.
  const struck = (m, much) => {
    if (!m.normal || m.glass) return;
    const d = Math.hypot(m.at[0] - w.x, m.at[2] - w.z), level = much / (1 + d * 0.09), pan = side(m.at[0], m.at[2]), at = now + 0.03 + d * 0.0029;
    if (m.stuff === "metal") { tone(at, 0.26, 1900 + Math.random() * 900, 1500, 0.09 * level, pan, "triangle"); noise(at, 0.04, 4200, 0.3 * level, pan, "bandpass"); if (Math.random() < 0.3) tone(at + 0.03, 0.3, 3100, 900, 0.045 * level, pan); }
    else if (m.stuff === "wood" || m.stuff === "bark") { tone(at, 0.07, 340, 150, 0.4 * level, pan, "triangle"); noise(at, 0.06, 1700, 0.34 * level, pan, "bandpass"); }
    else if (m.stuff === "soft" || m.stuff === "earth") noise(at, 0.09, 420, 0.4 * level, pan);
    else if (m.stuff === "pane") { noise(at, 0.07, 5600, 0.26 * level, pan, "bandpass"); tone(at, 0.09, 2900, 2500, 0.05 * level, pan); }
    else { noise(at, 0.08, 2300, 0.34 * level, pan, "bandpass"); noise(at + 0.07, 0.16, 1200, 0.1 * level, pan, "bandpass"); }
  };
  if (e.type === "shot") {
    e.marks.slice(0, 3).forEach((m) => struck(m, e.marks.length > 1 ? 0.6 : 1));
    if (e.gun in CASES) { const at = now + CASES[e.gun] + Math.random() * 0.06; [0, 0.09, 0.15].forEach((more, i) => tone(at + more, 0.05, (e.gun === "shotgun" ? 900 : 3300) + i * 240, e.gun === "shotgun" ? 700 : 3000, 0.03 / (i + 1), 0.35, "triangle")); } // the case, on the ground
    const [long, bright, low, level] = { rifle: [0.2, 5200, 170, 0.85], pistol: [0.13, 6200, 210, 0.62], shotgun: [0.34, 3300, 120, 1.1], smg: [0.1, 5600, 190, 0.55], long: [0.32, 4600, 140, 1.05], revolver: [0.19, 5400, 170, 0.8], stub: [0.3, 3600, 125, 1.1] }[e.gun].map((one, i) => (e.quiet ? one * [0.7, 0.3, 0.8, 0.4][i] : one));
    noise(now, long, bright, level);
    noise(now + 0.012, long * 2.4, 1100, level * 0.3); // and back off the shopfronts
    tone(now, long * 0.55, low, 44, level * 0.95);
    if (e.gun === "shotgun") {
      click(now + 0.36, 0.34, 1200);
      click(now + 0.55, 0.38, 1700);
    } else click(now + 0.045, 0.09, 3200);
  } else if (e.type === "theirs") {
    const level = 0.62 / (1 + Math.hypot(e.e.x - w.x, e.e.z - w.z) * 0.055);
    const pan = side(e.e.x, e.e.z);
    noise(now, 0.24, 2600, level, pan);
    tone(now, 0.12, 130, 42, level * 0.7, pan);
    struck(e, 0.7);
    if (e.past) noise(now + 0.02, 0.09, 3600, 0.16, -pan * 0.6, "bandpass");
  } else if (e.type === "swap" || e.type === "take") {
    click(now + 0.02, 0.16, 1500);
    click(now + 0.22, 0.26, 2100);
  } else if (e.type === "shell") click(now, 0.32, 1500);
  else if (e.type === "reload") [[0.15, 0.32, 1700], [0.6, 0.42, 1300], [0.83, 0.3, 2600], [0.89, 0.34, 2100]].forEach(([when, level, pitch]) => click(now + e.long * when, level, pitch)); // out, in, and pulled back
  else if (e.type === "jump") noise(now, 0.08, 700, 0.12);
  else if (e.type === "land") {
    noise(now, 0.1, 620, 0.12 + e.hard * 0.25);
    tone(now, 0.09, 90, 48, 0.12 + e.hard * 0.3);
  } else if (e.type === "step") {
    const on = w.place.floor?.(w.x, w.z, w.y) ?? "stone";
    if (e.loud && on === "metal") {
      noise(now, 0.05, 900, e.loud > 8 ? 0.16 : 0.09);
      tone(now, 0.16, 410 + (Math.floor(w.stride) % 2) * 36, 390, e.loud > 8 ? 0.05 : 0.028, 0, "triangle"); // it rings a little
    } else if (e.loud && on === "grass") noise(now, 0.11, e.loud > 8 ? 2100 : 1700, e.loud > 8 ? 0.1 : 0.055, 0, "bandpass");
    else if (e.loud && on === "snow") {
      noise(now, 0.09, 1150, e.loud > 8 ? 0.13 : 0.075, 0, "bandpass"); // it gives, and then it packs down
      noise(now + 0.06, 0.07, 700, e.loud > 8 ? 0.11 : 0.06, 0, "bandpass");
    } else if (e.loud) noise(now, on === "carpet" ? 0.05 : 0.07, (e.loud > 8 ? 900 : 620) * (on === "carpet" ? 0.55 : 1), e.loud > 8 ? 0.2 : 0.11);
  } else if (e.type === "door") {
    const pan = side(e.x, e.z);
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
    const pan = side(e.at[0], e.at[2]), level = 1 / (1 + Math.hypot(e.at[0] - w.x, e.at[2] - w.z) * 0.08);
    if (w.place.id === "orchard") for (let i = 0; i < 2; i += 1) tone(now + 0.55 + i * 0.13, 0.05, 150 - i * 20, 90, 0.2 * level, pan, "triangle"); // an apple or two, on the grass
    else { noise(now + 0.05, 0.5, 900, 0.1 * level, pan); noise(now + 0.45, 0.16, 300, 0.16 * level, pan); } // snow, coming off and landing
    if (e.down) { noise(now, 0.035, 2600, 0.5 * level, pan, "bandpass"); tone(now, 0.06, 520, 190, 0.28 * level, pan, "triangle"); noise(now + 0.07, 0.03, 1900, 0.3 * level, pan, "bandpass"); noise(now + 0.8, 0.22, 520, 0.3 * level, pan); }
  } else if (e.type === "break") {
    const pan = side(e.at[0], e.at[2]), level = 1 / (1 + Math.hypot(e.at[0] - w.x, e.at[2] - w.z) * 0.06), big = e.kind === "window", what = e.kind === "goods" ? w.place.glass[e.i].what : e.kind;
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
    const pan = side(e.at[0], e.at[2]);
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
  } else if (e.type === "tread") noise(now, 0.07, 420, 0.1 + e.near * 0.26, side(e.x, e.z)); // somebody else's feet
  else if (e.type === "fell") tone(now + 0.1, 0.16, 90, 46, 0.5 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 9), side(e.x, e.z));
  else if (e.type === "torch") click(now, 0.24, 2900);
  else if (e.type === "groan") { // one breath, from wherever they are
    const [pitch, long] = { walker: [84, 0.95], crawler: [104, 0.6], runner: [168, 0.42], big: [50, 1.3] }[e.kind];
    const near = 1 / (1 + Math.hypot(e.x - w.x, e.z - w.z) / 5);
    const at = pitch * (0.92 + Math.random() * 0.16);
    tone(now, long, at, at * 0.7, 0.34 * near, side(e.x, e.z), "sawtooth");
    tone(now + 0.03, long, at * 1.02, at * 0.66, 0.22 * near, side(e.x, e.z), "sawtooth");
    noise(now, long, at * 7, 0.2 * near, side(e.x, e.z), "bandpass");
  } else if (e.type === "swipe") noise(now, 0.16, 900, 0.3, side(e.x, e.z), "bandpass");
  else if (e.type === "shove") {
    noise(now, 0.1, 600, 0.5);
    tone(now, 0.12, 130, 60, 0.6);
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
