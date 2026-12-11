// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy: every sound effect and the music of the three songs,
// made from simple waves. No recordings; the melodies were written for this game.
// Copyright (C) 2026 Carol and Josh.
// makeSound(name) gives a Float32Array (mono, SOUND_RATE); wavBytes() turns it into a WAV file.
"use strict";

var SOUND_RATE = 22050;

var synth = (function () {
  const R = SOUND_RATE;
  function tone(freq, dur, vol, kind, decay, fEnd, attack) {
    vol = vol === undefined ? 0.4 : vol; kind = kind || "sine"; decay = decay === undefined ? 6 : decay; attack = attack || 0.006;
    const n = Math.floor(R * dur), out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / R, f = fEnd === undefined || fEnd === null ? freq : freq + (fEnd - freq) * i / n;
      ph += 2 * Math.PI * f / R;
      let s;
      if (kind === "square") s = Math.sin(ph) >= 0 ? 0.5 : -0.5;
      else if (kind === "tri") s = 2 / Math.PI * Math.asin(Math.sin(ph));
      else if (kind === "bell") s = Math.sin(ph) + 0.5 * Math.sin(2.76 * ph) + 0.25 * Math.sin(5.4 * ph);
      else s = Math.sin(ph) + 0.2 * Math.sin(2 * ph);
      const env = Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (dur - t) * 60);
      out[i] = s * env * vol;
    }
    return out;
  }
  function noise(dur, vol, decay, smooth, seed) {
    vol = vol === undefined ? 0.4 : vol; decay = decay === undefined ? 20 : decay; smooth = smooth || 1;
    let a = seed || 7;
    const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x3fffffff - 1; };
    const n = Math.floor(R * dur), out = new Float32Array(n), raw = new Float32Array(n);
    for (let i = 0; i < n; i++) raw[i] = rnd();
    let acc = 0;
    for (let i = 0; i < n; i++) {
      let v = raw[i];
      if (smooth > 1) { acc += raw[i]; if (i >= smooth) acc -= raw[i - smooth]; v = acc / smooth * 1.8; }
      out[i] = v * Math.exp(-(i / R) * decay) * vol;
    }
    return out;
  }
  function mix(parts) {
    let end = 0;
    for (const [off, s] of parts) end = Math.max(end, Math.floor(off * R) + s.length);
    const buf = new Float32Array(end);
    for (const [off, s] of parts) { const o = Math.floor(off * R); for (let i = 0; i < s.length; i++) buf[o + i] += s[i]; }
    return buf;
  }
  const arp = (freqs, gap, dur, vol, kind, decay) => mix(freqs.map((f, i) => [i * gap, tone(f, dur, vol, kind, decay)]));
  return {tone, noise, mix, arp};
})();

function noteFreq(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) return 0;
  const base = {C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2}[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  return 440 * Math.pow(2, (base + (Number(m[3]) - 4) * 12) / 12);
}

var SOUND_DEFS = (function () {
  const {tone: t, noise: nz, mix: m, arp} = synth;
  return {
    click: () => m([[0, nz(0.02, 0.3, 120)], [0, t(1400, 0.03, 0.15, "sine", 80)]]),
    page: () => m([[0, nz(0.12, 0.18, 25, 8)], [0.02, t(900, 0.06, 0.08, "sine", 40)]]),
    correct: () => arp([784, 1047], 0.09, 0.2, 0.28, "bell", 10),
    wrong: () => m([[0, t(392, 0.18, 0.22, "tri", 8)], [0.16, t(330, 0.25, 0.22, "tri", 7)]]),
    gentle: () => arp([523, 494, 440], 0.14, 0.25, 0.2, "tri", 6),
    win: () => m([...[523, 659, 784, 1047].map((f, i) => [i * 0.11, t(f, 0.35, 0.25, "bell", 5)]), [0.5, t(1319, 0.8, 0.2, "bell", 3)]]),
    step: () => m([[0, nz(0.05, 0.25, 70, 5)], [0, t(220, 0.06, 0.15, "sine", 40)]]),
    bump: () => m([[0, t(160, 0.18, 0.35, "sine", 18, 90)], [0, nz(0.08, 0.2, 40, 6)]]),
    sparkle: () => m([1568, 2093, 2637, 2349, 3136].map((f, i) => [i * 0.05, t(f, 0.25, 0.12, "bell", 12)])),
    chime: () => arp([659, 880, 1319], 0.12, 0.6, 0.2, "bell", 4),
    cheer: () => m([[0, nz(0.6, 0.18, 3, 3)], ...[784, 988, 1175].map((f, i) => [i * 0.07, t(f, 0.25, 0.15, "tri", 8)])]),
    pop: () => t(600, 0.08, 0.3, "sine", 30, 1200),
    ding: () => m([[0, t(1760, 1.0, 0.25, "bell", 3)], [0, t(880, 0.8, 0.1, "sine", 4)]]),
    camera: () => m([[0, nz(0.03, 0.4, 100)], [0.06, nz(0.05, 0.3, 80)], [0.1, t(2400, 0.08, 0.08, "sine", 30)]]),
    gem: () => m([...[1047, 1319, 1568, 2093].map((f, i) => [i * 0.08, t(f, 0.5, 0.2, "bell", 4)]), [0.35, t(2637, 1.2, 0.15, "bell", 2)]]),
    fanfare: () => m([[0, t(523, 0.2, 0.25, "square", 6)], [0.2, t(523, 0.2, 0.25, "square", 6)], [0.4, t(784, 0.6, 0.25, "square", 3)],
      [0.4, t(659, 0.6, 0.15, "tri", 3)], [1.0, t(1047, 1.0, 0.25, "bell", 2)]])
  };
})();
var SOUND_NAMES = Object.keys(SOUND_DEFS);

// Original melodies. Each line is [note or "-", beats]. Chords give the bass and harmony.
var SONG_MUSIC = {
  song_unicorn: {bpm: 116, wave: "bell",
    melody: [["G4", 1], ["C5", 1], ["E5", 1], ["D5", 1], ["C5", 2], ["A4", 2], ["F4", 1], ["A4", 1], ["C5", 1], ["B4", 1], ["G4", 4],
      ["E4", 1], ["G4", 1], ["C5", 1], ["E5", 1], ["F5", 2], ["E5", 1], ["D5", 1], ["C5", 1], ["D5", 1], ["E5", 1], ["D5", 1], ["C5", 4],
      ["E5", 1], ["E5", 1], ["D5", 2], ["C5", 1], ["C5", 1], ["A4", 2], ["F4", 1], ["G4", 1], ["A4", 1], ["C5", 1], ["D5", 4],
      ["E5", 1], ["D5", 1], ["C5", 1], ["A4", 1], ["G4", 2], ["E5", 2], ["D5", 1], ["E5", 1], ["D5", 1], ["B4", 1], ["C5", 4]],
    chords: ["C", "F", "F", "G", "C", "F", "G", "C", "C", "Am", "F", "G", "C", "C", "G", "C"]},
  song_jelly: {bpm: 132, wave: "square",
    melody: [["C5", 0.5], ["C5", 0.5], ["G4", 1], ["A4", 0.5], ["B4", 0.5], ["C5", 1], ["E5", 1], ["D5", 0.5], ["C5", 0.5], ["D5", 2],
      ["D5", 0.5], ["D5", 0.5], ["A4", 1], ["B4", 0.5], ["C5", 0.5], ["D5", 1], ["F5", 1], ["E5", 0.5], ["D5", 0.5], ["C5", 2],
      ["E5", 1], ["G5", 1], ["E5", 1], ["C5", 1], ["D5", 0.5], ["E5", 0.5], ["F5", 1], ["D5", 2], ["B4", 1], ["D5", 1], ["B4", 1], ["G4", 1],
      ["A4", 0.5], ["B4", 0.5], ["C5", 1], ["E5", 1], ["C5", 1]],
    chords: ["C", "C", "G", "G", "G", "G", "C", "C", "C", "C", "F", "G", "G", "G", "F", "C"]},
  song_runway: {bpm: 104, wave: "tri",
    melody: [["A4", 1], ["C5", 1], ["E5", 1.5], ["D5", 0.5], ["C5", 1], ["D5", 1], ["E5", 2], ["G5", 1], ["F5", 1], ["E5", 1], ["D5", 1], ["E5", 4],
      ["A4", 1], ["C5", 1], ["E5", 1.5], ["D5", 0.5], ["C5", 1], ["B4", 1], ["A4", 2], ["B4", 1], ["C5", 1], ["D5", 1], ["B4", 1], ["A4", 4],
      ["F5", 1], ["E5", 1], ["D5", 1], ["C5", 1], ["D5", 2], ["G4", 2], ["E5", 1], ["D5", 1], ["C5", 1], ["B4", 1], ["C5", 4]],
    chords: ["Am", "Am", "C", "G", "Am", "Am", "F", "E", "F", "G", "C", "C"]}
};
var MUSIC_NAMES = Object.keys(SONG_MUSIC);
const CHORD_NOTES = {C: ["C3", "E3", "G3"], F: ["F2", "A3", "C4"], G: ["G2", "B3", "D4"], Am: ["A2", "C4", "E4"], E: ["E2", "G#3", "B3"]};

function makeMusic(name) {
  const song = SONG_MUSIC[name], beat = 60 / song.bpm, parts = [];
  let time = 0;
  for (const [note, beats] of song.melody) {
    if (note !== "-") parts.push([time, synth.tone(noteFreq(note), beats * beat * 0.95, 0.22, song.wave, 2.5)]);
    time += beats * beat;
  }
  const total = time, bar = 4 * beat;
  // Chords, a bass note and a soft beat under the tune, one chord per bar, repeated to fill the song.
  for (let b = 0; b * bar < total; b++) {
    const ch = CHORD_NOTES[song.chords[b % song.chords.length]], at = b * bar;
    parts.push([at, synth.tone(noteFreq(ch[0]), bar * 0.95, 0.2, "sine", 0.8)]);
    for (let k = 0; k < 4; k++) {
      parts.push([at + k * beat, synth.tone(noteFreq(ch[1 + (k % 2)]), beat * 0.6, 0.07, "tri", 5)]);
      parts.push([at + k * beat, synth.noise(0.05, k % 2 ? 0.12 : 0.2, 60, k % 2 ? 1 : 6)]);
    }
  }
  const one = synth.mix(parts);
  // Play the tune twice for a longer song.
  return synth.mix([[0, one], [total, one]]);
}
function makeSound(name) { return SOUND_DEFS[name](); }

function wavBytes(samples) {
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SOUND_RATE, true); v.setUint32(28, SOUND_RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, n * 2, true);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const scale = peak > 0.95 ? 0.95 / peak : 1;
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] * scale)) * 32767, true);
  return new Uint8Array(buf);
}

if (typeof module !== "undefined") module.exports = {makeSound, makeMusic, wavBytes, SOUND_NAMES, MUSIC_NAMES};
