/**
 * Space Needle venue: a revolving restaurant at night, 1962 space-age style. (The tower's name
 * stays out of the track titles.)
 *
 * 1. "Satellite Beguine": exotica in C minor at 92 BPM. A beguine on jungle toms and bongos,
 *    vibes and a gliding theremin, satellite pings, and a Phrygian break.
 *    Form: intro 4 · A 8 · A2 8 · B 8 · C 8 · A3 8 · B2 8 · tag 4 (56 bars, about 2:26).
 * 2. "Monorail Swing": bright bachelor-pad swing in F at 112 BPM on a triplet grid. Brass and a
 *    square lead over organ stabs and a walking bass, a vibes solo over space-age chord moves,
 *    and a last chorus lifted a half step.
 *    Form: intro 4 · A 8 · A2 8 · B 8 · A3 8 · C 8 · B2 8 · A4 8 · tag 4 (64 bars, about 2:17).
 */

import type { DrumLanes, SectionData, TrackData } from '../music'
import { vary, voice } from './helpers'

// ── 1. Satellite Beguine ─────────────────────────────────────────────────────

const BEGUINE_A_TUNE = [
  'G5*6 A5*2 G5*2 Eb5*6',
  'D5*4 Eb5*4 C5*8',
  'C5*6 Eb5*2 G5*8',
  'Ab5*6 G5*2 F5*2 D5*2 B4*4',
  'Eb5*6 F5*2 G5*2 A5*6',
  'Ab5*4 G5*4 F5*4 C5*4',
  'F5*6 Eb5*2 Db5*2 C5*6',
  'D5*8 B4*4 .*4',
]

const BEGUINE_B_TUNE = [
  'G5*4 Bb5*4 D6*8',
  'Eb6*4 D6*4 Bb5*4 G5*4',
  'C6*6 Bb5*2 G5*8',
  'F5*6 Ab5*2 C6*8',
  'Ab5*4 G5*4 Eb5*4 C5*4',
  'D5*4 F5*4 Ab5*4 C6*4',
  'Bb5*6 G5*2 D5*8',
  'F5*4 Ab5*4 B5*4 D6*4',
]

const PINGS = ['................', '..........x.....', '................', '......o.......X.']

const BEGUINE_DRUMS: DrumLanes = {
  tom: ['X.....x.X...x...'],
  bongo: ['..x.x..x..x.x..o'],
  shaker: ['x.x.x.x.x.x.x.x.'],
  ping: PINGS,
}

const BEGUINE_A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Cm6', 'Cm6', 'Abmaj7', 'G7b9', 'Cm6', 'Fm9', 'Dbmaj7', 'G7b9'],
  lead: voice('vibes', BEGUINE_A_TUNE),
  comp: ['x*16'],
  compWith: 'pad',
  bass: ['R*6 5*2 R*4 5*4'],
  bassWith: 'upright',
  tensionBass: ['R*3 R*3 5*2 8*2 5*2 ^R*2 ^5*2'],
  drums: BEGUINE_DRUMS,
  tensionDrums: {
    conga: ['x.o.s.o.x.o.s.o.'],
    shaker: ['.x.x.x.x.x.x.x.x'],
    tom: ['..............oo'],
  },
}

const BEGUINE_INTRO: SectionData = {
  ...BEGUINE_A,
  name: 'intro',
  bars: 4,
  chords: ['Cm6', 'Dbmaj7', 'Cm6', 'G7b9'],
  lead: voice('theremin', ['C5*16', 'Db5*16', 'C5*16', 'B4*16']),
  levels: { lead: 0.8 },
  drums: { bongo: BEGUINE_DRUMS.bongo, ping: PINGS },
}

// The theremin sings the tune; vibes ripple underneath.
const BEGUINE_A2 = vary(BEGUINE_A, {
  name: 'A2',
  lead: voice('theremin', BEGUINE_A_TUNE),
  counter: voice('vibes', ['R . 3 . 5 . 7 . 8 . 7 . 5 . 3 .']),
  levels: { counter: 0.5 },
})

const BEGUINE_B: SectionData = {
  ...BEGUINE_A,
  name: 'B',
  chords: ['Ebmaj7', 'Cm9', 'Abmaj9', 'Dbmaj7', 'Fm9', 'Bb9', 'Ebmaj7', 'G7b9'],
  lead: voice('flute', BEGUINE_B_TUNE),
  counter: voice('vibes', ['.*12 5*2 3*2', '.*8 8*2 7*2 5*4']),
  comp: ['x . . x . . x . x . . x . . . .'],
  compWith: 'mallet',
}

// A Phrygian jungle break: toms and bongos, theremin swoops, a marimba ostinato.
const BEGUINE_C: SectionData = {
  ...BEGUINE_A,
  name: 'C',
  chords: ['Cm6', 'Dbmaj7', 'Cm6', 'Dbmaj7', 'Cm6', 'Dbmaj7', 'Abmaj7', 'G7b9'],
  lead: voice('theremin', ['C5*8 G5*8', 'Ab5*8 F5*8', 'Eb5*8 A5*8', 'C6*16', 'G5*8 Eb5*8', 'F5*8 Db5*8', 'Eb5*8 G5*8', 'Ab5*8 B5*8']),
  counter: voice('mallet', ['R*2 . R 3*2 . 3 5*2 . 5 3*2 . 3']),
  comp: [],
  levels: { counter: 0.75 },
  drums: {
    tom: ['X..x..x.X..x.oo.', 'X..x..x.X..x.ooo'],
    bongo: ['xoxoxoxoxoxoxoxo'],
    conga: ['....s.......s...'],
    ping: PINGS,
  },
}

// Vibes again, the theremin gliding through a descant above.
const BEGUINE_A3 = vary(BEGUINE_A, {
  name: 'A3',
  counter: voice('theremin', ['C6*16', 'A5*16', 'G5*16', 'Ab5*16', 'A5*16', 'Ab5*16', 'F5*16', 'D6*8 B5*8']),
  levels: { counter: 0.55 },
})

const BEGUINE_B2 = vary(BEGUINE_B, {
  name: 'B2',
  lead: voice('theremin', BEGUINE_B_TUNE),
  counter: voice('vibes', ['R . 3 . 5 . 7 . 8 . 7 . 5 . 3 .']),
  levels: { counter: 0.5 },
})

const BEGUINE_TAG: SectionData = {
  ...BEGUINE_A,
  name: 'tag',
  bars: 4,
  chords: ['Abmaj7', 'G7b9', 'Cm6', 'Cm6'],
  lead: voice('vibes', ['C5*4 Eb5*4 G5*8', 'Ab5*4 G5*4 F5*4 D5*4', 'C5*16', '.*16']),
}

export const SATELLITE_BEGUINE: TrackData = {
  title: 'Satellite Beguine',
  blurb: 'Space-age exotica: a beguine on bongos and toms, vibes, theremin and satellite pings.',
  bpm: 92,
  swing: 0.06,
  transpose: 0,
  levels: { lead: 0.85, counter: 0.7, comp: 0.85, bass: 0.95, drums: 0.85 },
  form: [BEGUINE_INTRO, BEGUINE_A, BEGUINE_A2, BEGUINE_B, BEGUINE_C, BEGUINE_A3, BEGUINE_B2, BEGUINE_TAG],
  loopFrom: 1,
}

// ── 2. Monorail Swing (12 steps a bar: each beat is three triplet eighths) ───

const MONO_A_TUNE = [
  'A4*2 C5 F5*3 E5*2 F5 A5*3',
  'F#5*6 .*3 D5*2 F#5',
  'Bb5*2 A5 G5*3 F5*2 D5 Bb4*3',
  'E5*6 .*3 C5*2 E5',
  'G5*2 A5 C6*3 A5*2 G5 E5*3',
  'F#5*6 A5*3 C6*3',
  'Bb5*3 A5*3 G5*2 F5 D5*3',
  'E5*6 .*6',
]

const MONO_B_TUNE = [
  'D5*2 F5 A5*6 G5*2 F5',
  'G5*6 F5*2 Eb5 Db5*3',
  'C5*2 E5 G5*6 E5*2 C5',
  'F#5*6 Eb5*3 C5*3',
  'B4*2 D5 F5*3 A5*6',
  'B5*6 A5*2 G5 F5*3',
  'Bb5*2 A5 G5*3 D5*2 F5 Bb5*3',
  'A5*3 G5*3 E5*3 C5*3',
]

const MONO_ANSWERS = ['.*12', '.*6 A4*2 C5 .*3', '.*12', '.*6 G4*2 Bb4 .*3', '.*12', '.*12', '.*12', '.*6 Bb4*2 C5 E5*3']

const MONO_DRUMS: DrumLanes = {
  ride: ['X..x.xX..x.x'],
  snap: ['...x.....x..'],
  kick: ['x.....x.....'],
  ping: ['............', '........x...', '............', '.....o....X.'],
}

const MONO_A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Fmaj7', 'D7', 'Gm7', 'C7', 'Am7', 'D7', 'Gm7', 'C7'],
  lead: voice('brass', MONO_A_TUNE),
  // organ stabs on two and four
  comp: ['.*3 x*2 . .*3 x*2 .'],
  compWith: 'organ',
  bass: ['R*3 3*3 5*3 ^7,*3', 'R*3 5*3 8*3 ^7,*3'],
  bassWith: 'upright',
  tensionBass: ['R*2 3 5*2 3 8*2 5 ^7,*2 ^R'],
  drums: MONO_DRUMS,
  tensionDrums: {
    bongo: ['x.xo.xx.xo.x'],
    snare: ['..g..g..g.gx'],
    hat: ['...x.....x..'],
  },
}

const MONO_INTRO: SectionData = {
  ...MONO_A,
  name: 'intro',
  bars: 4,
  chords: ['Dbmaj7', 'C7', 'Dbmaj7', 'C7'],
  lead: voice('vibes', ['.*6 F5*2 Ab5 C6*3', 'Bb5*6 G5*3 E5*3', '.*6 F5*2 Ab5 C6*3', 'Db6*6 C6*3 .*3']),
  comp: ['x*12'],
  drums: { ride: MONO_DRUMS.ride, ping: MONO_DRUMS.ping },
}

const MONO_A2 = vary(MONO_A, {
  name: 'A2',
  lead: voice('brass', [...MONO_A_TUNE.slice(0, 6), 'Bb5*2 D6 C6*3 Bb5*2 A5 G5*3', 'G5*6 E5*3 C5*3']),
  counter: voice('vibes', MONO_ANSWERS),
})

// A square-wave bridge with brass stabs on the last triplet of two and four.
const MONO_B: SectionData = {
  ...MONO_A,
  name: 'B',
  chords: ['Bbmaj7', 'Eb9', 'Am7', 'D7b9', 'G9', 'G9', 'Gm7', 'C7'],
  lead: voice('square', MONO_B_TUNE),
  counter: voice('brass', ['.*3 .*2 3 .*3 .*2 5']),
  levels: { counter: 0.6 },
}

// Vibes take the tune over low brass guide tones.
const MONO_A3 = vary(MONO_A, {
  name: 'A3',
  lead: voice('vibes', MONO_A_TUNE),
  counter: voice('brass', ['E4*12', 'F#4*12', 'F4*12', 'E4*12', 'E4*12', 'F#4*12', 'F4*12', 'E4*12']),
  levels: { counter: 0.55 },
})

// A vibes solo over space-age chord moves and a held organ.
const MONO_C: SectionData = {
  ...MONO_A,
  name: 'C',
  chords: ['Fmaj7', 'Abmaj7', 'Dbmaj7', 'C7', 'Fmaj7', 'Abmaj7', 'Gm7', 'C7'],
  lead: voice('vibes', [
    'C6*2 A5 F5*2 E5 C5*2 A4 F4*3',
    'Eb5*2 G5 C6*3 Bb5*2 G5 Eb5*3',
    'F5*2 Ab5 C6*3 Ab5*2 F5 Db5*3',
    'E5*2 G5 Bb5*3 Db6*2 C6 Bb5*3',
    'A5*2 G5 F5*3 E5*2 D5 C5*3',
    'C5*2 Eb5 G5*3 Bb5*6',
    'D6*3 Bb5*3 G5*3 F5*3',
    'E5*2 F5 G5*3 Bb5*2 A5 G5*3',
  ]),
  comp: ['x*12'],
  drums: { ...MONO_DRUMS, snap: [], brush: ['x.xx.xx.xx.x'] },
}

const MONO_B2 = vary(MONO_B, {
  name: 'B2',
  lead: voice('brass', MONO_B_TUNE),
  counter: voice('vibes', ['.*3 .*2 5 .*3 .*2 3']),
})

// The last chorus, a half step up.
const MONO_A4 = vary(MONO_A, {
  name: 'A4',
  transpose: 1,
  counter: voice('vibes', MONO_ANSWERS),
  drums: { ...MONO_DRUMS, hat: ['...x.....x..'] },
})

const MONO_TAG: SectionData = {
  ...MONO_A,
  name: 'tag',
  bars: 4,
  chords: ['Dbmaj7', 'C7', 'F6', 'F6'],
  lead: voice('brass', ['Ab5*3 F5*3 C5*6', 'Bb4*3 C5*3 E5*6', 'F5*12', '.*12']),
  counter: voice('vibes', ['.*12', '.*12', '.*3 A4*3 C5*3 F5*3', 'A5*6 .*6']),
}

export const MONORAIL_SWING: TrackData = {
  title: 'Monorail Swing',
  blurb: 'Bright 1962 bachelor-pad swing: brass, organ stabs, a vibes solo and a key change.',
  bpm: 112,
  swing: 0,
  transpose: 0,
  meter: { beats: 4, steps: 3 },
  levels: { lead: 1, counter: 0.7, comp: 0.9, bass: 1, drums: 0.9 },
  form: [MONO_INTRO, MONO_A, MONO_A2, MONO_B, MONO_A3, MONO_C, MONO_B2, MONO_A4, MONO_TAG],
  loopFrom: 1,
}
