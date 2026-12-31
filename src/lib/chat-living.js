// How the person in Sparetime Chat carries themself: when they blink, look up, think, talk, use what they're holding, and what
// they do when you press them. No React.
const { sin, max, min, floor, abs, PI } = Math;
/** What they do about a press on the head, one after another, and how long each lasts. */
const FACES = [{ mouth: "grin", shut: "glad", long: 1.8 }, { mouth: "smile", shut: "wink", tilt: 0.7, long: 1.5 }, { mouth: "oh", lift: 1.6, long: 1.5 }, { mouth: "small", blush: true, tilt: 1, eyes: [-0.7, 0.6], long: 2.2 }];
const MOODS = { grin: { mouth: "grin" }, wow: { mouth: "oh", lift: 1.6 }, wink: { mouth: "smile", shut: "wink", tilt: 0.6 }, shy: { mouth: "small", blush: true, eyes: [-0.6, 0.5] } }, LASTS = { grin: 5, wow: 2.4, wink: 1.6, shy: 4 };
export const BREATH = 10; // seconds: four in, and six out

export class Living {
  constructor() { Object.assign(this, { now: 0, talks: 0, from: -9, mood: "smile", moodAt: -9, thinking: false, typing: false, waved: -9, met: -9, sips: 6, sipped: -9, look: null, glanced: -9, glance: [0, 0], face: null, faced: -9, faces: 0, hopped: -9, breathing: null, things: new Map() }); }
  /** They start to speak, for `long` seconds. */
  speak(long, mood = "smile") { this.thinking = false; this.from = this.now; this.talks = long; this.mood = mood; this.moodAt = this.now + long * 0.6; if (long === 0) this.moodAt = this.now; }
  think(yes) { this.thinking = yes; this.thought = this.now; }
  hush() { this.talks = 0; }
  wave() { this.waved = this.now; }
  /** Pressed on the head: they laugh, wink, look surprised, or go shy. */
  tickle() { this.face = FACES[this.faces % FACES.length]; this.faces += 1; this.faced = this.now; return this.faces - 1; }
  five() { this.met = this.now; }
  use() { this.sipped = this.now; this.sips = this.now + 18; }
  hop() { this.hopped = this.now; this.see([0.8, 0.8]); }
  /** They look over at something for a moment. */
  see(where) { this.glance = where; this.glanced = this.now; }
  /** Something in the room is set going, for `long` seconds. */
  start(id, long) { this.things.set(id, { at: this.now, long }); }
  breathe(yes) { if (yes && this.breathing === null) this.breathing = this.now; if (!yes) this.breathing = null; }
  tick(now) { this.now = now; }
  /** What's still going in the room, and for how many seconds it has been. Held at one moment with `still`. */
  acts(still) { const out = {}; for (const [id, { at, long }] of this.things) { const e = this.now - at; if (e < long) out[id] = still ? 1.4 : e; else this.things.delete(id); } return out; }
  /** How far through a hop whoever's on the table is, from 0 to 1. */
  hopping(still) { const e = (this.now - this.hopped) / 1.1; return e >= 0 && e < 1 ? (still ? 0.25 : max(0.01, e)) : 0; }
  /** How they are now, for drawPerson(). With `still` they hold each thing instead of moving through it. */
  how(still) {
    const { now } = this, since = now - this.waved, waving = since < 1.9, five = now - this.met, met = five < 1.8, talking = now - this.from < this.talks, kind = this.mood === "kind" && now - this.moodAt < 40, felt = now - this.moodAt, mood = felt >= 0 && felt < (LASTS[this.mood] ?? 0) ? MOODS[this.mood] : null, faced = now - this.faced, face = this.face && faced < this.face.long ? this.face : null, seeing = now - this.glanced < 1.8 ? this.glance : null;
    const using = now - this.sipped, plain = kind || this.thinking ? "small" : "smile", shown = face ?? mood;
    if (still) return { t: 0, breath: 0, eyes: shown?.eyes ?? (this.thinking ? [-0.7, -0.8] : this.typing ? [0.5, 0.7] : seeing ?? [0, 0]), shut: shown?.shut ?? false, blush: shown?.blush ?? false, lift: shown?.lift ?? (this.typing ? 0.6 : 0), chin: this.thinking ? 1 : 0, wave: waving ? 1 : 0, five: met ? 1 : 0, sip: using < 2.4 ? 1 : 0, mouth: waving || met ? "grin" : shown?.mouth ?? plain, tilt: shown?.tilt ?? (kind ? 0.6 : 0) };
    const rest = !talking && !waving && !met && !this.thinking && !this.typing && this.breathing === null;
    if (rest && now > this.sips) { this.sipped = now; this.sips = now + 15 + abs(sin(now * 7)) * 12; } const sip = now - this.sipped, up = sip < 3 && !talking && !this.thinking ? max(0, min(1, sip * 2, (3 - sip) * 2)) : 0;
    const blink = (now * 0.9 + sin(floor(now * 0.25)) * 0.4) % 3.7 < 0.13, wander = floor(now / 3.1), drift = rest && abs(sin(wander * 5.3)) > 0.62 ? [sin(wander * 2.7) * 0.8, sin(wander * 1.9) * 0.4] : [0, 0], bob = talking ? sin(now * 5) * 0.5 : 0;
    const smooth = (began, over = 0.3) => max(0, min(1, (now - began) / over)), pace = this.breathing === null ? 0 : (now - this.breathing) % BREATH, air = this.breathing === null ? sin(now * 1.5) * 0.5 : (pace < 4 ? 0.5 - 0.5 * Math.cos((pace / 4) * PI) : 0.5 + 0.5 * Math.cos(((pace - 4) / 6) * PI)) * -4.2;
    return {
      t: now, breath: air, eyes: shown?.eyes ?? (this.thinking ? [-0.7 + sin(now * 0.9) * 0.3, -0.8] : seeing && !talking ? seeing : this.typing ? [0.45 + sin(now * 2) * 0.15, 0.7] : waving || talking || met ? [0, 0] : this.look ?? drift),
      shut: face?.shut ?? (this.breathing !== null ? "calm" : waving && since > 0.3 && since < 1.4 ? "glad" : (!talking && mood?.shut) || up > 0.8 || blink), blush: shown?.blush ?? false, lift: shown?.lift ?? (this.typing ? 0.6 : this.thinking ? 0.8 : talking ? max(0, sin(now * 3)) * 0.6 : 0), chin: this.thinking ? smooth(this.thought) : 0, wave: waving ? min(smooth(this.waved), (1.9 - since) * 4, 1) : 0, five: met ? min(smooth(this.met, 0.22), (1.8 - five) * 4, 1) : 0, sip: up,
      tilt: (shown?.tilt ?? (kind ? 0.7 : 0)) + bob * 0.4 + (this.thinking ? -0.5 : 0), mouth: talking ? ["open", "small", "open", "smile"][floor(now * 9) % 4] : waving || met ? "grin" : shown?.mouth ?? plain,
    };
  }
}
