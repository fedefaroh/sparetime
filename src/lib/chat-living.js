// How the person in Sparetime Chat carries themself: when they blink, look up, think, talk, sip and wave. No React.
const { sin, max, min, floor, abs } = Math;

export class Living {
  constructor() { this.now = 0; this.talks = 0; this.from = -9; this.mood = "smile"; this.thinking = false; this.typing = false; this.waved = -9; this.sips = 6; this.sipped = -9; this.look = null; this.moodAt = -9; }
  /** They start to speak, for `long` seconds. */
  speak(long, mood = "smile") { this.thinking = false; this.from = this.now; this.talks = long; this.mood = mood; this.moodAt = this.now; }
  think(yes) { this.thinking = yes; this.thought = this.now; }
  hush() { this.talks = 0; }
  wave() { this.waved = this.now; }
  tick(now) { this.now = now; }
  /** How they are now, for drawPerson(). With `still` they hold each thing instead of moving through it. */
  how(still) {
    const { now } = this, since = now - this.waved, waving = since < 1.9, talking = now - this.from < this.talks, kind = this.mood === "kind" && now - this.moodAt < 40;
    if (still) return { t: 0, eyes: this.thinking ? [-0.7, -0.8] : this.typing ? [0.5, 0.7] : [0, 0], lift: this.typing ? 0.6 : 0, chin: this.thinking ? 1 : 0, wave: waving ? 1 : 0, mouth: waving || (this.mood === "grin" && now - this.moodAt < 5) ? "grin" : kind || this.thinking ? "small" : "smile", tilt: kind ? 0.6 : 0 };
    const rest = !talking && !waving && !this.thinking && !this.typing;
    if (rest && now > this.sips) { this.sipped = now; this.sips = now + 15 + (abs(sin(now * 7)) * 12); } const sip = now - this.sipped, up = rest && sip < 3 ? min(1, sip * 2, (3 - sip) * 2) : 0;
    const blink = (now * 0.9 + sin(floor(now * 0.25)) * 0.4) % 3.7 < 0.13, wander = floor(now / 3.1), drift = rest && abs(sin(wander * 5.3)) > 0.62 ? [sin(wander * 2.7) * 0.8, sin(wander * 1.9) * 0.4] : [0, 0], bob = talking ? sin(now * 5) * 0.5 : 0;
    const smooth = (began, over = 0.3) => max(0, min(1, (now - began) / over));
    return {
      t: now, eyes: this.thinking ? [-0.7 + sin(now * 0.9) * 0.3, -0.8] : this.typing ? [0.45 + sin(now * 2) * 0.15, 0.7] : waving || talking ? [0, 0] : this.look ?? drift,
      shut: waving && since > 0.3 && since < 1.4 ? "glad" : up > 0.8 || blink, lift: this.typing ? 0.6 : this.thinking ? 0.8 : talking ? max(0, sin(now * 3)) * 0.6 : 0, chin: this.thinking ? smooth(this.thought) : 0, wave: waving ? min(smooth(this.waved), (1.9 - since) * 4, 1) : 0, sip: up,
      tilt: (kind ? 0.7 : 0) + bob * 0.4 + (this.thinking ? -0.5 : 0), mouth: talking ? ["open", "small", "open", "smile"][floor(now * 9) % 4] : waving || (this.mood === "grin" && now - this.moodAt < 5) ? "grin" : kind || this.thinking ? "small" : "smile",
    };
  }
}
