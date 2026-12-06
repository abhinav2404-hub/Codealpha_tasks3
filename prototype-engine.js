/* Pure, dependency-free demo composition and MIDI encoder. No network or eval. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.MelodyEngine = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";

  const SCALES = {
    Classical: [0, 2, 4, 5, 7, 9, 11],
    Cinematic: [0, 2, 3, 5, 7, 8, 11],
    Ambient: [0, 2, 4, 7, 9],
    "Lo-fi": [0, 3, 5, 7, 10],
  };
  const ROOTS = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  function hashSeed(text) {
    let h = 2166136261;
    for (const char of String(text)) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
    return h >>> 0;
  }

  function makeRandom(seed) {
    let state = seed >>> 0;
    return function random() {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateComposition(options = {}) {
    const style = Object.hasOwn(SCALES, options.style) ? options.style : "Classical";
    const seconds = clamp(Number(options.seconds) || 60, 10, 120);
    const bpm = clamp(Math.round(Number(options.bpm) || 96), 50, 180);
    const creativity = clamp(Math.round(Number(options.creativity) || 0), 0, 100);
    const root = Object.hasOwn(ROOTS, options.key) ? ROOTS[options.key] : ROOTS.C;
    const prompt = String(options.prompt || "").slice(0, 240);
    const random = makeRandom(hashSeed([style, seconds, bpm, creativity, root, prompt].join("|")));
    const scale = SCALES[style];
    const totalBeats = Math.max(1, Math.round((seconds * bpm) / 60));
    const notes = [];
    let beat = 0;
    let previous = 0;
    const durations = [0.5, 1, 1, 1.5, 2];
    while (beat < totalBeats) {
      const remaining = totalBeats - beat;
      let duration = durations[Math.floor(random() * durations.length)];
      duration = Math.min(duration, remaining);
      const leap = random() < creativity / 220 ? 2 + Math.floor(random() * 3) : 1;
      const step = Math.floor(random() * 5) - 2;
      let index = notes.length === 0 ? 2 + Math.floor(random() * 3) : previous + step * leap;
      index = clamp(index, 0, 7);
      const pitch = root + scale[index % scale.length] + (index >= scale.length ? 12 : 0);
      const restChance = style === "Ambient" ? 0.13 : 0.055;
      if (random() >= restChance) notes.push({ beat, duration, pitch, velocity: 62 + Math.floor(random() * 27) });
      beat += duration;
      previous = index;
    }
    return { style, key: options.key && Object.hasOwn(ROOTS, options.key) ? options.key : "C", bpm, seconds, totalBeats, notes, prompt };
  }

  function variableLength(value) {
    if (!Number.isInteger(value) || value < 0 || value > 0x0fffffff) throw new RangeError("MIDI delta is outside the supported range");
    const result = [value & 0x7f];
    while ((value >>= 7)) result.unshift((value & 0x7f) | 0x80);
    return result;
  }

  function encodeMidi(composition) {
    if (!composition || !Array.isArray(composition.notes) || composition.notes.length > 1000) throw new TypeError("A valid composition with at most 1,000 notes is required");
    const bpm = clamp(Math.round(Number(composition.bpm) || 96), 50, 180);
    const events = [{ tick: 0, order: -2, bytes: [0xff, 0x51, 0x03, ...[(60000000 / bpm) >>> 16 & 255, (60000000 / bpm) >>> 8 & 255, (60000000 / bpm) & 255]] }, { tick: 0, order: -1, bytes: [0xc0, 0] }];
    for (const note of composition.notes) {
      if (!Number.isFinite(note.beat) || note.beat < 0 || !Number.isFinite(note.duration) || note.duration <= 0 || note.duration > 2 || (Number.isFinite(composition.totalBeats) && note.beat + note.duration > composition.totalBeats + 0.001) || !Number.isInteger(note.pitch) || note.pitch < 0 || note.pitch > 127 || !Number.isFinite(note.velocity) || note.velocity < 1 || note.velocity > 127) throw new TypeError("Composition contains an invalid note");
      const start = Math.round(note.beat * 480);
      const end = Math.round((note.beat + note.duration) * 480);
      events.push({ tick: start, order: 1, bytes: [0x90, note.pitch, clamp(note.velocity || 80, 1, 127)] });
      events.push({ tick: end, order: 0, bytes: [0x80, note.pitch, 0] });
    }
    events.sort((a, b) => a.tick - b.tick || a.order - b.order);
    const track = [];
    let lastTick = 0;
    for (const event of events) {
      track.push(...variableLength(event.tick - lastTick), ...event.bytes);
      lastTick = event.tick;
    }
    track.push(0, 0xff, 0x2f, 0);
    const bytes = [0x4d,0x54,0x68,0x64,0,0,0,6,0,0,0,1,1,0xe0,0x4d,0x54,0x72,0x6b,
      (track.length >>> 24) & 255, (track.length >>> 16) & 255, (track.length >>> 8) & 255, track.length & 255, ...track];
    return new Uint8Array(bytes);
  }

  function wavBlob(samples, sampleRate) {
    if (!(samples instanceof Float32Array) || samples.length > 120 * sampleRate || sampleRate < 8000 || sampleRate > 96000) throw new TypeError("Audio data exceeds supported WAV export limits");
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const write = (offset, value) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
    write(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); write(8, "WAVE");
    write(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    write(36, "data"); view.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, Math.round(clamp(samples[i], -1, 1) * 32767), true);
    return new Blob([buffer], { type: "audio/wav" });
  }

  return { generateComposition, encodeMidi, variableLength, wavBlob };
});
