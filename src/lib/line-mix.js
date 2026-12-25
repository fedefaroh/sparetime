// TEST recording helper. Channel Three's recording is the caller's voice with
// the thin line-recorded piano underneath. It is mixed once in the browser from
// two test files and cached, then played through the receiver's single audio
// element like any other recording. Final audio should ship as one mastered file.
let cached = null;

export function encodeWav(buffer) {
  const data = buffer.getChannelData(0);
  const view = new DataView(new ArrayBuffer(44 + data.length * 2));
  const text = (offset, s) => [...s].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + data.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, data.length * 2, true);
  data.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return new Blob([view.buffer], { type: "audio/wav" });
}

async function render(voiceSrc, pianoSrc) {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Ctx(1, 44100 * 6, 44100);
  const [voice, piano] = await Promise.all(
    [voiceSrc, pianoSrc].map(async (src) => ctx.decodeAudioData(await (await fetch(src)).arrayBuffer())),
  );
  const add = (buffer, gain, at) => {
    const source = ctx.createBufferSource();
    const node = ctx.createGain();
    source.buffer = buffer;
    node.gain.value = gain;
    source.connect(node).connect(ctx.destination);
    source.start(at);
  };
  add(piano, 0.7, 0);
  add(voice, 1, 0.15);
  return URL.createObjectURL(encodeWav(await ctx.startRendering()));
}

/** Forgets the mixed premium recording (called when the investigation closes). */
export function clearChannelThreeMix() {
  cached?.then((url) => URL.revokeObjectURL(url)).catch(() => {});
  cached = null;
}

export function buildChannelThreeMix(voiceSrc, pianoSrc) {
  if (!cached) {
    cached = render(voiceSrc, pianoSrc).catch((err) => {
      cached = null;
      throw err;
    });
  }
  return cached;
}