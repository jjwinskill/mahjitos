/**
 * Home Game: a cozy Pacific Northwest living room at dusk, rain on the windows.
 *
 * 1. "Rain on the Window": lo-fi chiptune in D at 78 BPM with a lazy swing. Raindrops tick
 *    across the stereo field, celesta plinks fall high above a warm pad, and the bridge leans on
 *    the bittersweet minor iv (Gm6). This is what 'table' plays.
 *    Form: intro 4 · A 8 · A2 8 · B 8 · A3 8 · B2 8 · tag 4 (48 bars, about 2:28).
 * 2. "Kettle's On": a brighter game-night groove in E-flat at 100 BPM, a square-wave tune over a
 *    rippling arpeggio, a rainy breakdown, and a last chorus doubled in octaves.
 *    Form: intro 4 · A 8 · B 8 · A2 8 · C 8 · B2 8 · A3 8 · tag 4 (56 bars, about 2:14).
 */

import type { DrumLanes, SectionData, TrackData } from '../music'
import { shift, vary, voice } from './helpers'

// ── 1. Rain on the Window ────────────────────────────────────────────────────

const RAIN = ['..x.......o.....', '.....X.........x', '.o.......x......', '........o...X...']

const RAIN_TENSION: DrumLanes = {
  shaker: ['.x.x.x.x.x.x.x.x'],
  conga: ['x.o.s.x.x.o.s...'],
  bongo: ['......x.....x.xo'],
}

const RAIN_A_TUNE = [
  'B4*4 D5*2 F#5*6 E5*2 D5*2',
  'C#5*6 A4*2 .*4 A4*2 B4*2',
  'D5*4 F#5*4 E5*4 D5*2 B4*2',
  'C#5*8 .*4 E5*2 G5*2',
  'F#5*6 E5*2 D5*2 B4*6',
  'A4*4 C#5*4 E5*4 A5*4',
  'F#5*6 E5*2 D5*4 C#5*2 B4*2',
  'D5*4 E5*4 A4*8',
]

const RAIN_B_TUNE = [
  'G5*6 F#5*2 E5*2 D5*2 B4*4',
  'A4*6 C#5*2 E5*8',
  'D5*4 F#5*4 A5*4 G5*2 F#5*2',
  'Bb4*6 D5*2 E5*8',
  'C#5*4 E5*4 A5*6 G#5*2',
  'F#5*4 D#5*4 B4*4 A4*4',
  'G4*4 B4*4 D5*4 F#5*4',
  'E5*4 G5*4 C#5*8',
]

const RAIN_A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Gmaj7', 'F#m7', 'Em9', 'A7', 'Gmaj7', 'F#m7', 'Bm7', 'A7sus4'],
  lead: voice('flute', RAIN_A_TUNE),
  counter: voice('celesta', ['.*6 5*2 .*4 8*2 .*2', '.*10 3*2 .*4']),
  comp: ['x*16'],
  compWith: 'pad',
  bass: ['R - - - - - 5 - . . . . R - 3 -'],
  bassWith: 'upright',
  tensionBass: ['R . 5 . 8 . 5 . R . 5 . ^R . ^5 .'],
  drums: {
    kick: ['x.........x.....'],
    snare: ['....x.......x...', '....x.......x...', '....x.......x...', '....x.......x.gg'],
    brush: ['x.x.X.x.x.x.X.x.'],
    drip: RAIN,
  },
  tensionDrums: RAIN_TENSION,
}

const RAIN_INTRO: SectionData = {
  ...RAIN_A,
  name: 'intro',
  bars: 4,
  chords: ['Gmaj7', 'F#m7', 'Em9', 'A7sus4'],
  lead: voice('flute', []),
  bass: ['R*16'],
  drums: { brush: ['x.x.x.x.x.x.x.x.'], drip: RAIN },
}

const RAIN_A2 = vary(RAIN_A, {
  name: 'A2',
  lead: voice('flute', [
    'B4*4 D5*2 F#5*6 A5*2 G5*2',
    'F#5*6 E5*2 C#5*4 A4*2 B4*2',
    'D5*4 F#5*4 B5*4 A5*2 G5*2',
    'E5*8 .*4 C#5*2 E5*2',
    'F#5*6 G5*2 A5*2 B5*6',
    'C#6*4 A5*4 E5*4 C#5*4',
    'D5*6 C#5*2 B4*4 A4*2 F#4*2',
    'A4*12 .*4',
  ]),
  comp: ['x - - . . . x - . . . . x - . .'],
  compWith: 'keys',
})

const RAIN_B: SectionData = {
  ...RAIN_A,
  name: 'B',
  chords: ['Em7', 'F#m7', 'Gmaj7', 'Gm6', 'F#m7', 'B7', 'Em9', 'A7'],
  lead: voice('pulseLead', RAIN_B_TUNE),
  counter: voice('celesta', ['.*12 5*2 3*2', '.*14 8*2']),
  comp: ['x - - - - - - - x - - - - - - -'],
  bass: ['R - - - - - - - 5 - - - 3 - - -'],
}

// Vibes take the tune; a reedy line holds the guide tones underneath.
const RAIN_A3 = vary(RAIN_A, {
  name: 'A3',
  lead: voice('vibes', RAIN_A_TUNE),
  counter: voice('reed', ['F#4*16', 'E4*16', 'G4*8 F#4*8', 'E4*8 G4*8', 'F#4*16', 'A4*8 G#4*8', 'A4*8 F#4*8', 'G4*8 E4*8']),
  levels: { counter: 0.6 },
})

// The bridge on flute, with a soft arpeggio rippling like rain on glass.
const RAIN_B2 = vary(RAIN_B, {
  name: 'B2',
  lead: voice('flute', RAIN_B_TUNE),
  counter: voice('arp', ['R 5 8 5 3 5 8 5 R 5 8 5 3 5 8 5']),
  levels: { counter: 0.55 },
})

const RAIN_TAG: SectionData = {
  ...RAIN_A,
  name: 'tag',
  bars: 4,
  chords: ['Gmaj7', 'Gm6', 'Dmaj7', 'Dmaj7'],
  lead: voice('flute', ['B4*4 D5*4 F#5*8', 'Bb4*4 D5*4 E5*8', 'F#5*16', '.*16']),
  bass: ['R - - - - - - - 5 - - - - - - -'],
}

export const RAIN_ON_THE_WINDOW: TrackData = {
  title: 'Rain on the Window',
  blurb: 'Lo-fi chiptune for a rainy Northwest evening: raindrops, a warm pad and a lazy flute.',
  bpm: 78,
  swing: 0.16,
  transpose: 0,
  levels: { lead: 0.9, counter: 0.75, comp: 0.9, bass: 0.95, drums: 0.85 },
  form: [RAIN_INTRO, RAIN_A, RAIN_A2, RAIN_B, RAIN_A3, RAIN_B2, RAIN_TAG],
  loopFrom: 1,
}

// ── 2. Kettle's On ───────────────────────────────────────────────────────────

const KETTLE_A_TUNE = [
  'G5*2 Bb5*2 G5*2 Eb5*2 F5*2 G5*6',
  'Eb5*2 G5*2 Eb5*2 C5*2 D5*2 Eb5*6',
  'C5*2 Eb5*2 G5*4 F5*2 Eb5*2 C5*4',
  'D5*6 Bb4*2 .*4 F5*2 Ab5*2',
  'G5*2 Bb5*2 G5*2 Eb5*2 F5*2 G5*6',
  'Bb5*2 D6*2 Bb5*2 G5*2 F5*2 D5*6',
  'Eb5*4 C5*4 G5*4 F5*2 Eb5*2',
  'F5*8 Eb5*4 .*4',
]

const KETTLE_B_TUNE = [
  'C6*6 Bb5*2 Ab5*2 G5*6',
  'F5*6 D5*2 .*8',
  'Bb5*6 A5*2 G5*2 F5*6',
  'E5*6 G5*2 .*8',
  'Ab5*6 G5*2 F5*2 Eb5*6',
  'F5*6 Eb5*2 B4*8',
  'D5*4 F5*4 Bb5*4 G5*4',
  'Ab5*4 F5*4 D5*4 Bb4*4',
]

const KETTLE_B_ANSWERS = ['.*16', '.*8 Bb4*2 C5*2 D5*2 F5*2', '.*16', '.*8 C5*2 D5*2 E5*2 G5*2', '.*16', '.*8 Eb5*2 F5*2 Ab5*4', '.*16', '.*16']

const KETTLE_DRIPS = ['................', '.........o......', '................', '...x............']

const KETTLE_TENSION: DrumLanes = {
  shaker: ['xxxxXxxxxxxxXxxx'],
  bongo: ['..x.o...x.x.o...'],
  hat: ['..o...o...o...o.'],
}

const KETTLE_A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Ebmaj7', 'Cm7', 'Abmaj7', 'Bb7', 'Ebmaj7', 'Gm7', 'Abmaj7', 'Bb7sus4'],
  lead: voice('square', KETTLE_A_TUNE),
  comp: ['1 3 2 3 1 3 2 3 1 3 2 3 1 3 2 3'],
  compWith: 'arp',
  bass: ['R - - R 5 - R - . . R - 5 - 3 -'],
  tensionBass: ['R . 8 . 5 . 8 . R . 8 . ^5 . ^R .'],
  drums: {
    kick: ['x.....x...x.....'],
    snare: ['....x.......x...', '....x.......x...', '....x.......x...', '....x.....g.x.gg'],
    hat: ['x.x.x.x.x.x.x.x.'],
    drip: KETTLE_DRIPS,
  },
  tensionDrums: KETTLE_TENSION,
}

const KETTLE_INTRO: SectionData = {
  ...KETTLE_A,
  name: 'intro',
  bars: 4,
  chords: ['Ebmaj7', 'Cm7', 'Abmaj7', 'Bb7sus4'],
  lead: voice('square', []),
  drums: { hat: ['x.x.x.x.x.x.x.x.'], drip: KETTLE_DRIPS, kick: ['x...............', 'x...............', 'x...............', 'x.......x...x.x.'] },
}

const KETTLE_B: SectionData = {
  ...KETTLE_A,
  name: 'B',
  chords: ['Abmaj7', 'Bb7', 'Gm7', 'C7', 'Fm7', 'Abm6', 'Gm7', 'Bb7'],
  lead: voice('pulseLead', KETTLE_B_TUNE),
  counter: voice('flute', KETTLE_B_ANSWERS),
  comp: ['x - . . x - . . x - . . x - . .'],
  compWith: 'keys',
  drums: { ...KETTLE_A.drums, kick: ['x.......x.......'], hat: ['x.xxx.x.x.xxx.x.'] },
}

const KETTLE_A2 = vary(KETTLE_A, {
  name: 'A2',
  lead: voice('square', [...KETTLE_A_TUNE.slice(0, 6), 'Eb5*4 C5*4 Ab5*4 G5*2 F5*2', 'Eb5*12 .*4']),
  counter: voice('flute', ['Bb4*16', 'G4*16', 'C5*16', 'D5*8 Ab4*8', 'Bb4*16', 'D5*16', 'C5*16', 'Ab4*8 F4*8']),
  levels: { counter: 0.65 },
})

// A rainy breakdown: pad, flute and drips, then the drums creep back.
const KETTLE_C: SectionData = {
  ...KETTLE_A,
  name: 'C',
  chords: ['Cm7', 'Abmaj7', 'Ebmaj7', 'Bb7', 'Cm7', 'Abmaj7', 'Fm7', 'Bb7sus4'],
  lead: voice('flute', [
    'G5*12 F5*2 Eb5*2',
    'C5*12 Bb4*2 C5*2',
    'D5*8 Eb5*4 G5*4',
    'F5*12 .*4',
    'G5*8 Bb5*4 C6*4',
    'Eb6*8 C6*4 Ab5*4',
    'Ab5*8 G5*4 F5*4',
    'Eb5*8 F5*8',
  ]),
  counter: voice('celesta', ['.*8 5*2 .*6', '.*12 3*2 .*2']),
  comp: ['x*16'],
  compWith: 'pad',
  bass: ['R*8 5*8'],
  drums: {
    drip: ['..x.......o.....', '.....X.........x', '.o.......x......', '........o...X...'],
    hat: ['................', '................', '................', '................', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.xxx.xx'],
    kick: ['x...............', '................', 'x...............', '................', 'x.........x.....', 'x.........x.....', 'x.....x...x.....', 'x.....x...x.x.x.'],
  },
}

const KETTLE_B2 = vary(KETTLE_B, {
  name: 'B2',
  lead: voice('square', KETTLE_B_TUNE),
  counter: voice('mallet', KETTLE_B_ANSWERS),
})

// The last chorus, doubled in octaves.
const KETTLE_A3 = vary(KETTLE_A, {
  name: 'A3',
  lead: voice('pulseLead', shift(KETTLE_A_TUNE, -12)),
  counter: voice('square', KETTLE_A_TUNE),
  levels: { lead: 0.9, counter: 0.8 },
  drums: { ...KETTLE_A.drums, shaker: ['x.x.x.x.x.x.x.x.'] },
})

const KETTLE_TAG: SectionData = {
  ...KETTLE_A,
  name: 'tag',
  bars: 4,
  chords: ['Abmaj7', 'Bb7', 'Ebmaj7', 'Ebmaj7'],
  lead: voice('square', ['C5*4 Eb5*4 G5*4 Ab5*4', 'Bb5*4 F5*4 D5*4 Ab5*4', 'G5*16', '.*16']),
}

export const KETTLES_ON: TrackData = {
  title: "Kettle's On",
  blurb: 'A brighter game-night groove: a square-wave tune over a rippling arpeggio, with a rainy breakdown.',
  bpm: 100,
  swing: 0.06,
  transpose: 0,
  levels: { lead: 1, counter: 0.75, comp: 0.85, bass: 0.95, drums: 0.85 },
  form: [KETTLE_INTRO, KETTLE_A, KETTLE_B, KETTLE_A2, KETTLE_C, KETTLE_B2, KETTLE_A3, KETTLE_TAG],
  loopFrom: 1,
}
