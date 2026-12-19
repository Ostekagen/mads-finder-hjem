// Writes every sound effect and music loop into public/assets/audio. All of it is original and
// synthesised here, so re-running gives identical files. Run with: node tools/art/build-audio.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seededRandom, writeOutput } from './lib.mjs';
import { SAMPLE_RATE, addNoise, addTone, encodeWav, noteFrequency, normalise } from './synth.mjs';

const AUDIO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'assets', 'audio');

function effect(seconds, draw) {
  const buffer = new Float32Array(Math.ceil(seconds * SAMPLE_RATE));
  draw(buffer);
  // Short fades at both ends stop clicks.
  const fade = 110;
  for (let i = 0; i < fade; i++) {
    buffer[i] *= i / fade;
    buffer[buffer.length - 1 - i] *= i / fade;
  }
  return normalise(buffer, 0.7);
}

// Plays notes one after another. Entries are [note, seconds].
function melody(buffer, notes, options) {
  let start = 0;
  for (const [note, length] of notes) {
    addTone(buffer, start, length * 1.6, noteFrequency(note), options);
    start += Math.floor(length * SAMPLE_RATE);
  }
}

const noise = seededRandom(77);

// Plays a tone whose pitch glides from one frequency to another over its length.
function glide(buffer, at, length, from, to, options) {
  addTone(buffer, Math.floor(at * SAMPLE_RATE), length, from, { ...options, slide: Math.log2(to / from) / length });
}

const EFFECTS = {
  jump: effect(0.2, (b) => addTone(b, 0, 0.2, 300, { duty: 0.25, slide: 7, decay: 2.5 })),
  hit: effect(0.3, (b) => {
    addTone(b, 0, 0.3, 320, { duty: 0.5, slide: -7, decay: 3 });
    addNoise(b, 0, 0.14, { volume: 0.25, hold: 5, random: noise });
  }),
  stomp: effect(0.16, (b) => {
    addTone(b, 0, 0.16, 180, { type: 'triangle', slide: -8, decay: 3, volume: 0.6 });
    addNoise(b, 0, 0.07, { volume: 0.3, hold: 8, random: noise });
  }),
  // A biscuit: a crunchy little bite and a bright ping.
  kiks: effect(0.18, (b) => {
    addNoise(b, 0, 0.04, { volume: 0.25, hold: 3, decay: 4, random: noise });
    melody(b, [['A5', 0.04], ['E6', 0.1]], { duty: 0.25, decay: 2.5 });
  }),
  gave: effect(0.6, (b) => melody(b, [['C5', 0.06], ['E5', 0.06], ['G5', 0.06], ['C6', 0.06], ['E6', 0.06], ['G6', 0.22]], { duty: 0.5, decay: 2 })),
  powerup: effect(0.6, (b) => melody(b, [['G4', 0.07], ['C5', 0.07], ['E5', 0.07], ['G5', 0.07], ['E5', 0.07], ['G5', 0.07], ['C6', 0.2]], { duty: 0.25, decay: 2 })),
  checkpoint: effect(0.5, (b) => melody(b, [['D5', 0.1], ['G5', 0.1], ['B5', 0.25]], { duty: 0.5, decay: 2 })),
  // A cute, deep "wuf": a short gruff drop with a puff of breath.
  bark: effect(0.22, (b) => {
    glide(b, 0, 0.16, 330, 170, { duty: 0.35, decay: 1.6, volume: 0.45 });
    glide(b, 0, 0.16, 165, 90, { type: 'triangle', decay: 1.6, volume: 0.5 });
    addNoise(b, 0, 0.08, { volume: 0.22, hold: 4, decay: 3, random: noise });
  }),
  // A long, wobbly comic fart.
  fart: effect(0.8, (b) => {
    glide(b, 0, 0.75, 110, 70, { duty: 0.4, vibrato: 0.25, decay: 1.2, volume: 0.5 });
    glide(b, 0, 0.75, 55, 38, { type: 'triangle', vibrato: 0.3, decay: 1.2, volume: 0.5 });
    addNoise(b, 0, 0.7, { volume: 0.18, hold: 12, decay: 2, random: noise });
    addTone(b, Math.floor(0.62 * SAMPLE_RATE), 0.12, 150, { duty: 0.3, slide: -4, decay: 2, volume: 0.3 });
  }),
  // Sniff-sniff-sniff: three short rising breaths.
  sniff: effect(0.45, (b) => {
    for (const [at, hold] of [[0, 3], [0.13, 2], [0.26, 1]]) {
      addNoise(b, Math.floor(at * SAMPLE_RATE), 0.09, { volume: 0.5, hold, decay: 2.5, random: noise });
    }
  }),
  // A grumpy cat's "mi-aaow": up, then a long slide down.
  mjav: effect(0.6, (b) => {
    glide(b, 0, 0.14, 520, 820, { duty: 0.3, vibrato: 0.02, decay: 0.5, volume: 0.35 });
    glide(b, 0.13, 0.45, 820, 430, { duty: 0.3, vibrato: 0.03, decay: 1.4, volume: 0.35 });
    glide(b, 0.13, 0.45, 1640, 860, { duty: 0.15, decay: 1.6, volume: 0.08 });
  }),
  // A hiss: bright, steady noise that swells and fades.
  hvaes: effect(0.7, (b) => {
    addNoise(b, 0, 0.7, { volume: 0.5, hold: 1, decay: 1.5, random: noise });
    for (let i = 0; i < 400; i++) b[i] *= i / 400;
  }),
  // A springy "boing".
  bounce: effect(0.42, (b) => {
    addTone(b, 0, 0.42, 150, { type: 'triangle', slide: 3, vibrato: 0.12, decay: 1.6, volume: 0.7 });
    addTone(b, 0, 0.3, 300, { duty: 0.25, slide: 3, vibrato: 0.12, decay: 2, volume: 0.12 });
  }),
  // Into the lake: a wash of noise that softens as it settles, with a couple of bloops.
  splash: effect(0.7, (b) => {
    addNoise(b, 0, 0.65, { volume: 0.6, hold: 2, decay: 4, holdSlide: 6, random: noise });
    for (const [at, frequency] of [[0.16, 520], [0.27, 680], [0.36, 600]]) {
      addTone(b, Math.floor(at * SAMPLE_RATE), 0.07, frequency, { type: 'triangle', slide: 5, decay: 2, volume: 0.3 });
    }
  }),
  // "Hurra! Hurra! Hurra!": three chanted rising calls over a cheering crowd, the last one longest.
  hurra: effect(1.7, (b) => {
    addNoise(b, 0, 1.7, { volume: 0.08, hold: 2, decay: 1.2, random: noise });
    for (const [at, low, high, length] of [[0, 'G4', 'C5', 0.32], [0.48, 'G4', 'C5', 0.32], [0.96, 'G4', 'E5', 0.7]]) {
      for (const detune of [1, 1.006, 0.994]) {
        const start = Math.floor(at * SAMPLE_RATE);
        addTone(b, start, 0.1, noteFrequency(low) * detune, { duty: 0.4, decay: 0.8, volume: 0.15 });
        addTone(b, start + Math.floor(0.1 * SAMPLE_RATE), length, noteFrequency(high) * detune, { duty: 0.4, vibrato: 0.02, decay: 1, volume: 0.15 });
      }
    }
  }),
};

for (const [name, buffer] of Object.entries(EFFECTS)) {
  writeOutput(join(AUDIO, `sfx-${name}.wav`), encodeWav(buffer));
}

// ------------------------------------------------------------------------ music
// A track is a list of even steps, here eighth notes. Patterns are space-separated tokens: a note name, '-' to
// hold the previous note, or '.' for silence. Drums: k kick, s snare, h hat, '.' rest.
function renderTrack({ bpm, stepsPerBeat, lead, harmony, bass, drums, leadVoice, harmonyVoice }) {
  const stepSeconds = 60 / bpm / stepsPerBeat;
  const steps = lead.length;
  for (const [name, part] of Object.entries({ harmony, bass, drums })) {
    if (part.length !== steps) throw new Error(`${name} has ${part.length} steps, lead has ${steps}`);
  }
  const buffer = new Float32Array(Math.round(steps * stepSeconds * SAMPLE_RATE));
  const startOf = (step) => Math.round(step * stepSeconds * SAMPLE_RATE);
  const random = seededRandom(steps + bpm);

  const voice = (part, options) => {
    part.forEach((token, step) => {
      if (token === '.' || token === '-') return;
      let held = 1;
      while (part[(step + held) % steps] === '-' && held < steps) held++;
      addTone(buffer, startOf(step), held * stepSeconds * 0.95, noteFrequency(token), { ...options, wrap: true });
    });
  };

  voice(lead, { duty: 0.25, volume: 0.26, decay: 1.6, vibrato: 0.006, ...leadVoice });
  voice(harmony, { duty: 0.5, volume: 0.1, decay: 2.5, ...harmonyVoice });
  voice(bass, { type: 'triangle', volume: 0.5, decay: 0.8 });

  drums.forEach((hit, step) => {
    const at = startOf(step);
    if (hit === 'k') addTone(buffer, at, 0.12, 130, { type: 'triangle', slide: -9, decay: 2, volume: 0.65, wrap: true });
    if (hit === 's') addNoise(buffer, at, 0.13, { volume: 0.26, hold: 3, decay: 5, random, wrap: true });
    if (hit === 'h') addNoise(buffer, at, 0.04, { volume: 0.09, hold: 1, decay: 6, random, wrap: true });
  });

  // A short echo on the mix adds depth. It wraps too, so the loop point stays seamless.
  const delay = startOf(3);
  const dry = buffer.slice();
  for (let i = 0; i < buffer.length; i++) buffer[(i + delay) % buffer.length] += dry[i] * 0.16;
  return normalise(buffer, 0.8);
}

const tokens = (text) => text.trim().split(/\s+/);
const bars = (...parts) => parts.flatMap(tokens);
const repeat = (text, times) => Array(times).fill(text).join(' ');

// Arpeggio across a chord, filling one bar of `steps` steps.
function arp(notes, steps = 8) {
  return Array.from({ length: steps }, (_, i) => notes[i % notes.length]).join(' ');
}

// Bouncing root-and-fifth bass, one bar of eight steps.
function pump(root, fifth) {
  return `${root} . ${root} ${fifth} . ${root} ${fifth} .`;
}

// Rema 1000: F major, a perky shopping-trip stroll with a bouncy bass.
const REMA = {
  bpm: 138,
  stepsPerBeat: 2,
  leadVoice: { duty: 0.25, volume: 0.22 },
  lead: bars(
    'C5 . F5 . A5 . G5 F5', 'G5 - E5 . C5 - . .', 'D5 . G5 . A#5 . A5 G5', 'A5 - F5 - . . C5 .',
    'C5 . F5 . A5 . C6 A5', 'A#5 . A5 . G5 . E5 .', 'F5 G5 A5 F5 D5 E5 F5 G5', 'E5 - - - . . C5 .',
    'D6 . C6 . A#5 . A5 .', 'C6 . A5 . F5 - . .', 'A#5 . A5 . G5 . F5 .', 'A5 . G5 . E5 - . C5',
    'F5 . A5 . C6 . D6 C6', 'A#5 . G5 . E5 . C5 .', 'D5 E5 F5 G5 A5 G5 E5 G5', 'F5 - - - . . C5 .',
  ),
  harmony: bars(
    arp(['F3', 'A3', 'C4', 'A3']), arp(['C4', 'E4', 'G4', 'E4']), arp(['G3', 'A#3', 'D4', 'A#3']), arp(['F3', 'A3', 'C4', 'A3']),
    arp(['F3', 'A3', 'C4', 'A3']), arp(['C4', 'E4', 'G4', 'E4']), arp(['D4', 'F4', 'A4', 'F4']), arp(['C4', 'E4', 'G4', 'E4']),
    arp(['A#3', 'D4', 'F4', 'D4']), arp(['F3', 'A3', 'C4', 'A3']), arp(['G3', 'A#3', 'D4', 'A#3']), arp(['C4', 'E4', 'G4', 'E4']),
    arp(['F3', 'A3', 'C4', 'A3']), arp(['C4', 'E4', 'G4', 'E4']), arp(['G3', 'A#3', 'D4', 'A#3']), arp(['F3', 'A3', 'C4', 'A3']),
  ),
  bass: bars(
    pump('F2', 'C3'), pump('C3', 'G2'), pump('G2', 'D3'), pump('F2', 'C3'),
    pump('F2', 'C3'), pump('C3', 'G2'), pump('D3', 'A2'), pump('C3', 'G2'),
    pump('A#2', 'F2'), pump('F2', 'C3'), pump('G2', 'D3'), pump('C3', 'G2'),
    pump('F2', 'C3'), pump('C3', 'G2'), pump('G2', 'C3'), pump('F2', 'C3'),
  ),
  drums: bars(repeat('k . h h s . h .', 7), 'k . h h s . s s', repeat('k . h h s . h .', 7), 'k . s . s s s .'),
};

// Søen: a calm, sunny walk by the water in 6/8, G major.
function arp6(notes) {
  return arp(notes, 6);
}

function oompah(root, fifth) {
  return `${root} . . ${fifth} . .`;
}

const SOE = {
  bpm: 104,
  stepsPerBeat: 3,
  leadVoice: { duty: 0.5, volume: 0.18, vibrato: 0.012 },
  harmonyVoice: { duty: 0.25, volume: 0.07 },
  lead: bars(
    'D5 . G5 B5 . A5', 'G5 . D5 B4 . .', 'C5 . E5 A5 . G5', 'F#5 - - - . D5',
    'D5 . G5 B5 . D6', 'C6 . B5 A5 . G5', 'E5 . F#5 G5 . A5', 'G5 - - - . .',
    'B5 . A5 G5 . B5', 'A5 . G5 E5 . .', 'C6 . B5 A5 . C6', 'B5 - - - . D5',
    'G5 . A5 B5 . G5', 'C6 . B5 A5 . F#5', 'G5 . E5 D5 . F#5', 'G5 - - - . .',
  ),
  harmony: bars(
    arp6(['G3', 'B3', 'D4']), arp6(['G3', 'B3', 'D4']), arp6(['A3', 'C4', 'E4']), arp6(['D4', 'F#4', 'A4']),
    arp6(['G3', 'B3', 'D4']), arp6(['C4', 'E4', 'G4']), arp6(['A3', 'C4', 'E4']), arp6(['G3', 'B3', 'D4']),
    arp6(['E4', 'G4', 'B4']), arp6(['C4', 'E4', 'A4']), arp6(['A3', 'C4', 'E4']), arp6(['D4', 'F#4', 'A4']),
    arp6(['G3', 'B3', 'D4']), arp6(['C4', 'E4', 'G4']), arp6(['C4', 'E4', 'G4']), arp6(['G3', 'B3', 'D4']),
  ),
  bass: bars(
    oompah('G2', 'D3'), oompah('G2', 'D3'), oompah('A2', 'E2'), oompah('D3', 'A2'),
    oompah('G2', 'D3'), oompah('C3', 'G2'), oompah('A2', 'E2'), oompah('G2', 'D3'),
    oompah('E2', 'B2'), oompah('A2', 'E2'), oompah('A2', 'E2'), oompah('D3', 'A2'),
    oompah('G2', 'D3'), oompah('C3', 'G2'), oompah('D3', 'A2'), oompah('G2', 'D3'),
  ),
  drums: bars(repeat('k . h s . h', 15), 'k . h s s s'),
};

// Legepladsen: D major, fast and playful, like running between the swings.
const LEGEPLADS = {
  bpm: 160,
  stepsPerBeat: 2,
  leadVoice: { duty: 0.25, volume: 0.2 },
  harmonyVoice: { duty: 0.5, volume: 0.08 },
  lead: bars(
    'A4 D5 F#5 A5 . F#5 A5 .', 'B5 . A5 . F#5 - . .', 'G5 . B5 . A5 . F#5 .', 'E5 F#5 E5 D5 E5 - . .',
    'A4 D5 F#5 A5 . F#5 A5 .', 'D6 . C#6 . B5 . A5 .', 'G5 . F#5 . E5 . C#5 .', 'D5 - - - . . A4 .',
    'F#5 . F#5 . G5 . A5 .', 'B5 . B5 . A5 . F#5 .', 'G5 . G5 . F#5 . E5 .', 'F#5 E5 D5 E5 A4 - . .',
    'F#5 . A5 . D6 . A5 .', 'B5 . G5 . E5 . G5 .', 'F#5 A5 G5 E5 C#5 E5 D5 C#5', 'D5 - - - D6 - - .',
  ),
  harmony: bars(
    arp(['D4', 'F#4', 'A4']), arp(['B3', 'D4', 'F#4']), arp(['G3', 'B3', 'D4']), arp(['A3', 'C#4', 'E4']),
    arp(['D4', 'F#4', 'A4']), arp(['B3', 'D4', 'F#4']), arp(['A3', 'C#4', 'E4']), arp(['D4', 'F#4', 'A4']),
    arp(['D4', 'F#4', 'A4']), arp(['G3', 'B3', 'D4']), arp(['E4', 'G4', 'B4']), arp(['A3', 'C#4', 'E4']),
    arp(['D4', 'F#4', 'A4']), arp(['G3', 'B3', 'D4']), arp(['A3', 'C#4', 'E4']), arp(['D4', 'F#4', 'A4']),
  ),
  bass: bars(
    pump('D3', 'A2'), pump('B2', 'F#2'), pump('G2', 'D3'), pump('A2', 'E2'),
    pump('D3', 'A2'), pump('B2', 'F#2'), pump('A2', 'E2'), pump('D3', 'A2'),
    pump('D3', 'A2'), pump('G2', 'D3'), pump('E2', 'B2'), pump('A2', 'E2'),
    pump('D3', 'A2'), pump('G2', 'D3'), pump('A2', 'E2'), pump('D3', 'A2'),
  ),
  drums: bars(repeat('k h s h k h s h', 7), 'k h s h s s s s', repeat('k h s h k k s h', 7), 'k s k s s s s s'),
};

// Driving octave bass for the boss, one bar of eight steps.
function drive(low, high, pickup = low) {
  return `${low} ${low} ${high} ${low} ${low} ${high} ${low} ${pickup}`;
}

// Kaos-Katten: A minor and urgent, but with a cheeky sneaking-cat hook so it stays fun.
const BOSS = {
  bpm: 172,
  stepsPerBeat: 2,
  leadVoice: { duty: 0.25, volume: 0.22 },
  harmonyVoice: { duty: 0.25, volume: 0.1 },
  lead: bars(
    'A4 . . C5 . . E5 .', 'D#5 E5 . . C5 . A4 .', 'G4 . . B4 . . D5 .', 'C#5 D5 . . B4 . G4 .',
    'F4 . . A4 . . C5 .', 'B4 C5 . . A4 . F4 .', 'E5 . D5 . C5 . B4 .', 'G#4 - - - B4 - E5 -',
    'A5 . G5 . E5 . C5 .', 'D5 . E5 . C5 - A4 .', 'G5 . F5 . D5 . B4 .', 'C5 . D5 . B4 - G4 .',
    'F5 . E5 . C5 . A4 .', 'B4 . C5 . D5 . F5 .', 'E5 F5 E5 D5 C5 B4 C5 D5', 'E5 - - - G#5 - - .',
  ),
  harmony: bars(
    arp(['A3', 'C4', 'E4']), arp(['A3', 'C4', 'E4']), arp(['G3', 'B3', 'D4']), arp(['G3', 'B3', 'D4']),
    arp(['F3', 'A3', 'C4']), arp(['F3', 'A3', 'C4']), arp(['E3', 'G#3', 'B3']), arp(['E3', 'G#3', 'B3']),
    arp(['A3', 'C4', 'E4']), arp(['A3', 'C4', 'E4']), arp(['G3', 'B3', 'D4']), arp(['G3', 'B3', 'D4']),
    arp(['F3', 'A3', 'C4']), arp(['D4', 'F4', 'A4']), arp(['E3', 'G#3', 'B3']), arp(['E3', 'G#3', 'B3']),
  ),
  bass: bars(
    drive('A2', 'A3'), drive('A2', 'A3', 'G2'), drive('G2', 'G3'), drive('G2', 'G3', 'F2'),
    drive('F2', 'F3'), drive('F2', 'F3'), drive('E2', 'E3'), drive('E2', 'E3', 'G#2'),
    drive('A2', 'A3'), drive('A2', 'A3', 'G2'), drive('G2', 'G3'), drive('G2', 'G3', 'F2'),
    drive('F2', 'F3'), drive('D2', 'D3'), drive('E2', 'E3'), 'E2 E2 E3 E2 E2 E3 D3 B2',
  ),
  drums: bars(repeat('k h s h k k s h', 15), 'k s k s s s s s'),
};

// Fødselsdag: an original, happy birthday march in C major for the menu and the ending.
// Strong on-the-beat steps, a trumpet-like lead and a marching snare.
const FODSELSDAG = {
  bpm: 120,
  stepsPerBeat: 2,
  leadVoice: { duty: 0.5, volume: 0.24, vibrato: 0.01 },
  harmonyVoice: { duty: 0.25, volume: 0.1 },
  lead: bars(
    'G4 . C5 . C5 . E5 .', 'G5 - - . E5 . C5 .', 'D5 . D5 . F5 . A5 .', 'G5 - - - . . G4 .',
    'G4 . C5 . C5 . E5 .', 'G5 - - . C6 . A5 .', 'G5 . F5 . E5 . D5 .', 'C5 - - - . . . .',
    'E5 . E5 F5 G5 . E5 .', 'F5 . F5 G5 A5 . F5 .', 'G5 . A5 . G5 . E5 .', 'D5 - - - . . G4 .',
    'C5 . E5 . G5 . C6 .', 'A5 . F5 . D5 . B4 .', 'C5 E5 G5 E5 D5 . B4 .', 'C5 - - - C6 - - .',
  ),
  harmony: bars(
    arp(['C4', 'E4', 'G4', 'E4']), arp(['C4', 'E4', 'G4', 'E4']), arp(['D4', 'F4', 'A4', 'F4']), arp(['G3', 'B3', 'D4', 'B3']),
    arp(['C4', 'E4', 'G4', 'E4']), arp(['A3', 'C4', 'F4', 'C4']), arp(['G3', 'B3', 'D4', 'F4']), arp(['C4', 'E4', 'G4', 'E4']),
    arp(['C4', 'E4', 'G4', 'E4']), arp(['F3', 'A3', 'C4', 'A3']), arp(['C4', 'E4', 'G4', 'E4']), arp(['G3', 'B3', 'D4', 'B3']),
    arp(['C4', 'E4', 'G4', 'E4']), arp(['F3', 'A3', 'D4', 'A3']), arp(['G3', 'B3', 'D4', 'F4']), arp(['C4', 'E4', 'G4', 'E4']),
  ),
  bass: bars(
    'C3 . G2 . C3 . G2 .', 'C3 . G2 . C3 . E2 .', 'D3 . A2 . D3 . F2 .', 'G2 . D3 . G2 . B2 .',
    'C3 . G2 . C3 . G2 .', 'F2 . C3 . F2 . A2 .', 'G2 . D3 . G2 . B2 .', 'C3 . G2 . C3 . . .',
    'C3 . G2 . C3 . G2 .', 'F2 . C3 . F2 . C3 .', 'C3 . G2 . C3 . E2 .', 'G2 . D3 . G2 . B2 .',
    'C3 . G2 . C3 . E3 .', 'F2 . A2 . D3 . F2 .', 'G2 . D3 . G2 . B2 .', 'C3 . G2 . C3 . . .',
  ),
  drums: bars(repeat('k . s h k . s s', 7), 'k . s s s s s s', repeat('k . s h k . s s', 7), 'k s s s k . . .'),
};

const MUSIC = { rema: REMA, soe: SOE, legeplads: LEGEPLADS, boss: BOSS, fodselsdag: FODSELSDAG };

for (const [name, track] of Object.entries(MUSIC)) {
  writeOutput(join(AUDIO, `music-${name}.wav`), encodeWav(renderTrack(track)));
}
