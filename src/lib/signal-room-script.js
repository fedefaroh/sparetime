// Signal Room: the free broadcast. Three channels run side by side on one clock, from
// 11:57 to 12:12. The public program is lost at noon and comes back at 12:11.
//
// Each cue is [time, speaker or null, words, sounds, id?]. A speaker's line with no
// recording is heard as a muffled voice, so its words are read in the transcript. A
// final recording can replace one by giving the cue `clip(...)`.
//
// The recordings here are TEST files made to prove the scene. Nothing on these channels
// may give away an answer from the full investigation, which only the server holds.
const BASE = "/test-media/audio/signal/";

export const CHANNELS = [
  { id: 1, name: "Channel One", tag: "Public program" },
  { id: 2, name: "Channel Two", tag: "Staff cue line" },
  { id: 3, name: "Channel Three", tag: "Spare line" },
];

const OPENS = 11 * 3600 + 57 * 60;
export const LENGTH = 15 * 60; // seconds

/** "12:03:20" as seconds since the broadcast opened. */
export const secondsAt = (time) => time.split(":").reduce((sum, part) => sum * 60 + Number(part), 0) - OPENS;
/** Seconds since the broadcast opened as "12:03", or "12:03:20" with `full`. */
export function clockTime(seconds, full = false) {
  const now = OPENS + Math.floor(seconds);
  const two = (n) => String(n).padStart(2, "0");
  return `${Math.floor(now / 3600)}:${two(Math.floor(now / 60) % 60)}${full ? `:${two(now % 60)}` : ""}`;
}

const clip = (name, dur) => [{ kind: "clip", src: `${BASE}${name}`, dur }];
const s = (kind, options = {}) => ({ kind, ...options });
const beeps = (count) => Array.from({ length: count }, (_, i) => s("tone", { after: i * 0.3, freq: 880, dur: 0.14, gain: 0.09 }));
const chime = [523.25, 659.25, 392].map((freq, i) => s("note", { after: i * 0.9, freq, gain: 0.16 }));
const steps = (count, gain, every = 0.55) => Array.from({ length: count }, (_, i) => s("thud", { after: i * every, gain: gain * (0.8 + (i % 2) * 0.2), low: 260 }));
const phrase = (...notes) => notes.map(([after, freq]) => s("note", { after, freq, gain: 0.1, loose: true }));

const A = 440, B = 493.88, C = 523.25, D = 587.33, E = 659.25, F = 349.23, G = 392;
const ANNOUNCER = "Announcer";
const CUE = "Cue operator";
const ENGINEER = "Engineer";
const CALLER = "Caller";

// Warm, formal and never in a hurry. Loses nothing, as far as the announcer knows.
const ONE = [
  ["11:57:00", null, "[Three chimes.]", chime],
  ["11:57:08", ANNOUNCER, "This is Alder Street, and that is the noon hour coming up. Three minutes to."],
  ["11:57:18", ANNOUNCER, "A few notices first. The Tern Street reading room will close early on Thursday. The lamps are being seen to."],
  ["11:57:33", ANNOUNCER, "The lower bridge is open again. Drive it slowly. It is open, not finished."],
  ["11:57:47", ANNOUNCER, "Found on the number six bus: one brown glove, left hand. It is at the depot, and would be glad of company."],
  ["11:58:06", null, "[A page turns.]", [s("rustle", { dur: 0.7, gain: 0.08 })]],
  ["11:58:10", ANNOUNCER, "Thank you to whoever left pears at the front desk. There are none left. They were very good."],
  ["11:58:24", ANNOUNCER, "And a happy birthday to Mrs. Ansel on Quarry Road, who has asked us not to say which one."],
  ["11:58:40", null, "[A pencil is set down.]", [s("thud", { gain: 0.03, low: 1800 })]],
  ["11:58:46", ANNOUNCER, "The weather for the valley. The fog on the river lifted at ten. A light wind, from the west."],
  ["11:59:01", ANNOUNCER, "Fifty-four degrees at the station door. Fifty-one in the shade of it."],
  ["11:59:13", ANNOUNCER, "Frost on the high farms tonight. Bring in whatever you would miss."],
  ["11:59:30", null, "[A small cough, away from the microphone.]", [s("cough", { gain: 0.12 })]],
  ["11:59:35", ANNOUNCER, "It is a little before twelve. You are in good time."],
  ["11:59:46", ANNOUNCER, "And looking on from here, we can expect..."],
  ["11:59:52", ANNOUNCER, "...clear skies through the afternoon. And now, the farm prices. Barley is up two...", clip("announcer.mp3", 6.6), "one-1"],
  ["12:00:00", null, "[The announcer is cut off. The line stays open.]", [], "one-2"],
  ["12:01:30", null, "[Nothing. A clean quiet.]", []],
  ["12:03:40", null, "[Still nothing. The dial is lit.]", []],
  ["12:06:20", null, "[One knock, a long way behind the quiet.]", [s("thud", { gain: 0.05, low: 300 })]],
  ["12:08:15", null, "[Something like a breath. It may be the set.]", [s("breath", { dur: 1.6, gain: 0.02 })]],
  ["12:09:50", null, "[Nothing.]", []],
  ["12:11:00", ANNOUNCER, "...and a half. Oats are steady. Wheat is where we left it.", null, "one-back"],
  ["12:11:11", ANNOUNCER, "And those are the prices. It is two minutes past twelve."],
  ["12:11:22", null, "[A pause.]", []],
  ["12:11:27", ANNOUNCER, "The clock in here says eleven past. We will have someone look at the clock."],
  ["12:11:41", ANNOUNCER, "This is Alder Street. Thank you for listening."],
  ["12:11:52", null, "[Three chimes.]", chime],
];

// The cue operator is quick and dry. The engineer is slow and certain.
const TWO = [
  ["11:57:10", null, "[One cue beep.]", beeps(1)],
  ["11:57:14", CUE, "Noon hour, everyone. Notices, weather, prices. Nothing clever."],
  ["11:57:24", ENGINEER, "Power's steady. You have a good line."],
  ["11:57:36", CUE, "Did you eat the pears?"],
  ["11:57:41", ENGINEER, "I had a pear."],
  ["11:57:46", CUE, "There were nine."],
  ["11:58:11", CUE, "Listen to that. A public thank you."],
  ["11:58:38", null, "[Two cue beeps.]", beeps(2)],
  ["11:58:42", CUE, "Weather. And go."],
  ["11:59:10", ENGINEER, "I'm going up to look at the aerial after this. It's a nice day for it."],
  ["11:59:32", CUE, "Was that a cough?"],
  ["11:59:37", ENGINEER, "Not mine."],
  ["11:59:44", CUE, "Prices next. Ten seconds."],
  ["12:00:08", CUE, "Good. Carry on."],
  ["12:00:24", CUE, "That's a long pause. Is that a long pause?"],
  ["12:00:34", ENGINEER, "I show full power."],
  ["12:00:42", CUE, "I didn't ask about the power."],
  ["12:00:52", null, "[Someone taps a microphone, twice.]", [s("thud", { gain: 0.08, low: 900 }), s("thud", { after: 0.5, gain: 0.08, low: 900 })]],
  ["12:01:00", null, "[Three short cue beeps.]", clip("cue-tone.wav", 1.2), "two-1"],
  ["12:01:03", "Cue line", "Studio B, stand by.", clip("cue-voice.mp3", 3.4), "two-2"],
  ["12:01:16", CUE, "Studio B. Stand by, please."],
  ["12:01:30", CUE, "Studio B, if anyone is in there, play something. Play anything."],
  ["12:01:46", null, "[No reply. In another room, a telephone.]", [s("bell", { dur: 1.4, gain: 0.025 }), s("bell", { after: 3.2, dur: 1.4, gain: 0.025 })]],
  ["12:02:12", ENGINEER, "Line's good. Tubes are warm. It's going out."],
  ["12:02:21", CUE, "What's going out?"],
  ["12:02:27", ENGINEER, "Whatever this is."],
  ["12:03:00", null, "[Everyone on the cue line stops talking at once.]", []],
  ["12:03:26", CUE, "Did anybody else just... no. Never mind."],
  ["12:04:02", CUE, "I can see the announcer through the glass. Still reading. Still turning pages."],
  ["12:04:14", ENGINEER, "Reading what?"],
  ["12:04:20", CUE, "The prices."],
  ["12:05:02", null, "[The telephone again.]", [s("bell", { dur: 1.4, gain: 0.025 }), s("bell", { after: 3.2, dur: 1.4, gain: 0.025 })]],
  ["12:05:14", CUE, "Somebody tell the desk to say we're working on it."],
  ["12:05:24", ENGINEER, "Are we?"],
  ["12:05:50", null, "[Footsteps on iron stairs, going up.]", steps(12, 0.12, 0.6)],
  ["12:06:06", ENGINEER, "I'm at the aerial. There's nothing wrong with it. You can see the whole valley."],
  ["12:06:20", null, "[A door closes, somewhere in the building.]", [s("door", { gain: 0.2 })]],
  ["12:06:26", CUE, "Was that you?"],
  ["12:06:31", ENGINEER, "I'm on the roof."],
  ["12:07:10", CUE, "I make it seven minutes. Somebody write that down."],
  ["12:07:20", null, "[A pencil, writing.]", [s("rustle", { dur: 1.8, gain: 0.04 })]],
  ["12:08:04", ENGINEER, "Coming down. Don't touch anything."],
  ["12:08:12", CUE, "Nobody has touched anything."],
  ["12:08:40", ENGINEER, "How many of you are on this line?"],
  ["12:08:47", CUE, "Two. You and me."],
  ["12:08:53", ENGINEER, "All right."],
  ["12:09:04", null, "[The telephone. It rings once and stops.]", [s("bell", { dur: 1.4, gain: 0.025 })]],
  ["12:09:30", null, "[The cue line is open. Nobody speaks.]", []],
  ["12:10:18", null, "[Someone breathes in, as if to say something.]", [s("breath", { dur: 1.2, gain: 0.05 })]],
  ["12:10:52", null, "[One cue beep. Nobody has pressed it.]", beeps(1)],
  ["12:11:03", CUE, "There. We're back."],
  ["12:11:09", ENGINEER, "What did you do?"],
  ["12:11:14", CUE, "Nothing. Were we off?"],
  ["12:11:21", ENGINEER, "Not according to this."],
  ["12:11:30", CUE, "Then I don't know what to put."],
  ["12:11:38", ENGINEER, "Put the time."],
  ["12:11:50", null, "[One cue beep. The line closes.]", beeps(1)],
];

// Almost no words. A room that somebody is in.
const THREE = [
  ["11:57:04", null, "[Hiss. Nothing on the line.]", []],
  ["11:58:30", null, "[The hiss dips, and comes back.]", []],
  ["11:59:30", null, "[Very faintly, a cough. It is not on this line.]", [s("cough", { gain: 0.025 })]],
  ["12:00:08", null, "[A click. The hiss is gone.]", [s("click", { gain: 0.3 })]],
  ["12:00:20", null, "[A room, and a clock in it.]", []],
  ["12:01:44", null, "[A wooden lid is lifted.]", [s("creak", { dur: 0.8, gain: 0.05 }), s("thud", { after: 0.9, gain: 0.09, low: 500 })]],
  ["12:02:18", null, "[One low note, held until it is gone.]", [s("note", { freq: F / 2, gain: 0.14, ring: 6 })]],
  ["12:03:00", CALLER, "Is the piano still playing where you are?", clip("caller.mp3", 2.4), "three-1"],
  ["12:03:04", null, "[A few piano notes, faint and slow.]", clip("piano.wav", 8), "three-2"],
  ["12:03:20", null, "[The caller stays on the line, listening.]", [s("breath", { dur: 1.4, gain: 0.03 })]],
  ["12:03:38", null, "[The piano again. A few notes, then two more.]", phrase([0, A], [1.1, C], [2.3, E], [4, D], [5.6, C], [7.8, G], [9.2, A])],
  ["12:04:12", null, "[It goes on. It is nobody's tune in particular.]", phrase([0, G], [1.3, B], [2.4, D], [4.2, C], [6, A], [7.4, F], [9.6, G], [11.4, E / 2], [13.4, G], [15, A])],
  ["12:04:44", CALLER, "I used to know what came next."],
  ["12:05:02", null, "[A telephone, two rooms away. The playing does not stop for it.]", [s("bell", { dur: 1.4, gain: 0.008 }), ...phrase([0.6, A], [1.9, C], [3.4, B], [5.2, G], [7, A], [9.4, E / 2])]],
  ["12:05:40", null, "[Slower.]", phrase([0, F], [2.2, A], [4.6, C], [7.4, B], [10.4, G], [14, F])],
  ["12:06:20", null, "[A door closes. The piano stops.]", [s("door", { gain: 0.07 })], "three-door"],
  ["12:06:40", null, "[Only the clock.]", []],
  ["12:07:14", null, "[The piano, from the beginning.]", phrase([0, A], [1.1, C], [2.3, E], [4, D], [5.6, C], [8, G], [9.8, A], [12.4, C])],
  ["12:07:58", null, "[A wrong note. Then the right one, twice.]", phrase([0, A], [1.2, C], [2.6, E * 0.944], [5, E], [6.6, E])],
  ["12:08:34", null, "[The notes are further apart now.]", phrase([0, D], [3.4, C], [7.4, A], [12, G])],
  ["12:09:12", null, "[The last note. A chair is moved back.]", [s("note", { freq: A / 2, gain: 0.12, ring: 6 }), s("creak", { after: 4.5, dur: 0.7, gain: 0.06 })]],
  ["12:09:32", null, "[Footsteps. They come closer, and stop.]", Array.from({ length: 7 }, (_, i) => s("thud", { after: i * 0.75, gain: 0.03 + i * 0.018, low: 240 }))],
  ["12:09:56", null, "[Breathing, or the line.]", [s("breath", { dur: 1.8, gain: 0.04 }), s("breath", { after: 3.6, dur: 1.8, gain: 0.04 })]],
  ["12:10:24", null, "[Footsteps, going away.]", Array.from({ length: 6 }, (_, i) => s("thud", { after: i * 0.75, gain: 0.12 - i * 0.018, low: 240 }))],
  ["12:10:40", null, "[The lid is closed, gently.]", [s("thud", { gain: 0.1, low: 500 })]],
  ["12:11:00", null, "[The room, with nobody in it.]", []],
  ["12:11:40", null, "[The clock.]", []],
];

const cuesFor = (channel, list) =>
  list.map(([time, who, text, sounds, id]) => ({
    id: id ?? `${channel}-${time.replaceAll(":", "")}`,
    at: secondsAt(time),
    who,
    text,
    // About two and a half words a second, for a voice with no recording yet.
    sounds: sounds ?? [{ kind: "voice", who, dur: Math.max(0.9, text.split(" ").length / 2.6) }],
  }));

/** Every cue of each channel, in order. Channel Three's need the speaker off and headphones on. */
export const CUES = { 1: cuesFor("one", ONE), 2: cuesFor("two", TWO), 3: cuesFor("three", THREE) };

// What lies under each channel the whole time: { kind, from, to, gain }.
const NOON = secondsAt("12:00:00");
const BACK = secondsAt("12:11:00");
const OPEN = secondsAt("12:00:08");
const BEDS = {
  1: [{ kind: "air", from: 0, to: NOON, gain: 0.012 }, { kind: "air", from: NOON, to: BACK, gain: 0.0012 }, { kind: "air", from: BACK, to: LENGTH, gain: 0.012 }],
  2: [{ kind: "hum", from: 0, to: LENGTH, gain: 0.01 }, { kind: "hiss", from: 0, to: LENGTH, gain: 0.004 }],
  3: [
    { kind: "hiss", from: 0, to: 90, gain: 0.02 }, { kind: "hiss", from: 90, to: 93, gain: 0.006 }, { kind: "hiss", from: 93, to: OPEN, gain: 0.02 },
    { kind: "air", from: OPEN, to: LENGTH, gain: 0.012 }, { kind: "ticks", from: OPEN + 8, to: LENGTH, gain: 0.035 },
  ],
  hiss: [{ kind: "hiss", from: 0, to: LENGTH, gain: 0.03 }],
};

const HISS = { id: "three-hiss", at: 0, who: null, text: "[Over the desk speaker, Channel Three is only a faint hiss.]", sounds: [] };

export const LINES = Object.fromEntries([HISS, ...Object.values(CUES).flat()].map((cue) => [cue.id, cue]));

/** True while somebody is at the piano, whichever channel is on. */
export const PIANO = [["12:02:18", "12:06:20"], ["12:07:14", "12:09:20"]].map((span) => span.map(secondsAt));
export const pianoAt = (seconds) => PIANO.some(([from, to]) => seconds >= from && seconds < to);

// What the receiver plays for a setting. Channel Three only opens with the desk
// speaker off and headphone monitoring on.
export function routeFor({ channel, speaker, headphones }) {
  if (!speaker && !headphones) return { kind: "none" };
  if (channel !== 3) return { kind: "normal", cues: CUES[channel], beds: BEDS[channel] };
  if (!speaker && headphones) return { kind: "transmission", cues: CUES[3], beds: BEDS[3] };
  return { kind: "hiss", cues: [], beds: BEDS.hiss, line: HISS };
}
