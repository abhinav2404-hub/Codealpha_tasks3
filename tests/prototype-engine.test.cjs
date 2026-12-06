const test = require("node:test");
const assert = require("node:assert/strict");
const { generateComposition, encodeMidi, variableLength, wavBlob } = require("../prototype-engine.js");

test("composition is deterministic for the same settings and prompt", () => {
  const options = { style: "Cinematic", seconds: 30, bpm: 110, creativity: 55, key: "D", prompt: "bright morning" };
  assert.deepEqual(generateComposition(options), generateComposition(options));
});

test("composition respects clamped duration and tempo and produces valid note pitches", () => {
  const composition = generateComposition({ style: "Classical", seconds: 120, bpm: 999, creativity: 101 });
  assert.equal(composition.seconds, 120);
  assert.equal(composition.bpm, 180);
  assert.ok(composition.notes.length > 0 && composition.notes.length <= composition.totalBeats * 2);
  for (const note of composition.notes) {
    assert.ok(note.pitch >= 0 && note.pitch <= 127);
    assert.ok(note.beat >= 0 && note.duration > 0);
  }
});

test("style, key and prompt participate in composition choices", () => {
  const base = { seconds: 30, bpm: 95, creativity: 35, key: "C", prompt: "calm" };
  assert.notDeepEqual(generateComposition({ ...base, style: "Classical" }).notes, generateComposition({ ...base, style: "Lo-fi" }).notes);
  assert.notDeepEqual(generateComposition({ ...base, style: "Classical" }).notes, generateComposition({ ...base, style: "Classical", key: "G" }).notes);
  assert.notDeepEqual(generateComposition({ ...base, style: "Classical" }).notes, generateComposition({ ...base, style: "Classical", prompt: "stormy" }).notes);
});

test("MIDI output has a valid header, matching track length, tempo and end marker", () => {
  const midi = encodeMidi(generateComposition({ style: "Ambient", seconds: 30, bpm: 80, creativity: 40 }));
  assert.equal(Buffer.from(midi.slice(0, 4)).toString(), "MThd");
  assert.equal(Buffer.from(midi.slice(14, 18)).toString(), "MTrk");
  const trackLength = new DataView(midi.buffer).getUint32(18, false);
  assert.equal(trackLength, midi.length - 22);
  assert.ok(Buffer.from(midi).includes(Buffer.from([0xff, 0x51, 3])));
  assert.ok(Buffer.from(midi.slice(-4)).equals(Buffer.from([0, 0xff, 0x2f, 0])));
});

test("MIDI encoder rejects malformed notes and variable-length overflow", () => {
  assert.throws(() => encodeMidi({ bpm: 90, notes: [{ beat: 0, duration: 1, pitch: 200 }] }), /invalid note/i);
  assert.throws(() => encodeMidi({ bpm: 90, totalBeats: 1, notes: [{ beat: 0.5, duration: 1, pitch: 60, velocity: 80 }] }), /invalid note/i);
  assert.throws(() => encodeMidi({ bpm: 90, notes: new Array(1001).fill({ beat: 0, duration: 1, pitch: 60, velocity: 80 }) }), /1,000 notes/i);
  assert.throws(() => variableLength(0x10000000), RangeError);
});

test("WAV encoder writes bounded mono PCM RIFF data", async () => {
  const samples = new Float32Array([-1, 0, 1]);
  const wav = wavBlob(samples, 22050);
  const bytes = new Uint8Array(await wav.arrayBuffer());
  assert.equal(wav.type, "audio/wav");
  assert.equal(Buffer.from(bytes.slice(0, 4)).toString(), "RIFF");
  assert.equal(Buffer.from(bytes.slice(8, 12)).toString(), "WAVE");
  assert.equal(new DataView(bytes.buffer).getUint32(40, true), 6);
  assert.throws(() => wavBlob(new Float32Array(120 * 22050 + 1), 22050), /limits/i);
});
