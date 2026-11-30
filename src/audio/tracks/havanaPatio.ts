/**
 * Havana Patio: the mojito bar at golden hour.
 *
 * 1. "Golden Hour Son": the original table loop (a son groove at 108 BPM over the minor circle of
 *    fourths, son clave and tresillo stabs) grown into a song: a montuno B section with a charanga
 *    flute, a mambo with brass riffs and cowbell, and the tune on flute over a marimba guajeo.
 *    Form: intro 4 · A 16 · B 8 · A2 16 · C 8 · B2 8 · tag 4 (64 bars, about 2:22).
 * 2. "Cha-Cha in the Courtyard": a charanga cha-cha-chá in G at 116 BPM. Flute and fiddle, güiro
 *    and cowbell, the bass landing on the "cha-cha" of beat four, and a percussion break.
 *    Form: intro 4 · A 8 · A2 8 · B 8 · C 8 · A3 8 · B2 8 · D 8 · tag 4 (64 bars, about 2:12).
 */

import type { DrumLanes, SectionData, TrackData } from '../music'
import { shift, vary, voice } from './helpers'

// ── 1. Golden Hour Son ───────────────────────────────────────────────────────

const SON_TUNE = [
  // first time round
  'D5 - - F5 - - A5 - G5 - F5 - E5 - D5 -',
  '- . B4 - D5 - F5 - - E5 - - D5 - B4 -',
  'C5 - - - . . E5 - G5 - B5 - - A5 G5 -',
  'A5 - - G5 - - E5 - F5 - - - . . C5 -',
  'B4 - D5 - F5 - A5 - - - G5 - F5 - - -',
  'E5 - - G#5 - - B5 - - - A5 - G#5 - - -',
  'A5 - - - E5 - C5 - - - E5 - D5 - C5 -',
  'C#5 - - E5 - - G5 - - - . . . . . .',
  // second time: higher, answering phrases
  '. . F5 - A5 - - C6 - - A5 - F5 - - -',
  '. . G5 - B5 - - D6 - - B5 - G5 - F5 -',
  'E5 - - - - - . . G5 - E5 - D5 - C5 -',
  '. . A4 - C5 - E5 - - - D5 - C5 - A4 -',
  '- - . . D5 - F5 - - A5 - - G5 - F5 -',
  'E5 - - D5 - - B4 - - - G#4 - - - B4 -',
  'C5 - - B4 - - A4 - - - . . E5 - G5 -',
  '- - - E5 - - C#5 - - - A4 - - - . .',
]

const MONTUNO_TUNE = [
  'E5*3 A5*3 C6*2 B5*2 A5*2 G5*4',
  'F#5*3 A5*3 C6*2 .*4 A5*2 F#5*2',
  'B5*3 G5*3 D5*2 F#5*8',
  'E5*3 G5*3 B5*2 A5*2 G5*2 E5*4',
  'A5*3 C6*3 A5*2 F5*2 E5*2 C5*4',
  'B4*3 D5*3 G#5*2 .*4 B5*4',
  'A5*3 G5*3 E5*2 C5*2 B4*2 A4*4',
  'C#5*6 E5*2 G5*8',
]

const SON_DRUMS: DrumLanes = {
  clave: ['x.....x.....x...', '....x...x.......'], // son clave, 3-2
  kick: ['x.....x.........'],
  shaker: ['X.x.X.x.X.x.X.x.'],
}

const SON_A: SectionData = {
  name: 'A',
  bars: 16,
  // the minor circle of fourths: ii–V–I–IV, then ii–V–i in A minor, A7 turning back to Dm7
  chords: ['Dm7', 'G7', 'Cmaj7', 'Fmaj7', 'Bm7b5', 'E7', 'Am7', 'A7'],
  lead: voice('pulseLead', SON_TUNE),
  // tresillo stabs, like a tres guitar
  comp: ['x - . x - . x - . . x - . x - .'],
  bass: ['R - - - - - 5 - - - . . ^R - - -'],
  // tumbao-ish eighths, walking into the next chord
  tensionBass: ['R . 8 . 5 . 8 . R . 5 . ^R . ^8 .'],
  drums: SON_DRUMS,
  tensionDrums: {
    conga: ['x.x.s.x.x.x.o.o.'], // tumbao
    shaker: ['.x.x.x.x.x.x.x.x'], // fills the sixteenths between the base shaker
    bell: ['X...x...X...x...'],
  },
}

const SON_INTRO: SectionData = {
  ...SON_A,
  name: 'intro',
  bars: 4,
  chords: ['Bm7b5', 'E7', 'Am7', 'A7'],
  lead: voice('pluck', ['. . E5 . G5 . . A5 . . G5 . E5 . D5 .', '. . D5 . E5 . . G#5 . . E5 . D5 . B4 .', '. . C5 . E5 . . A5 . . G5 . E5 . C5 .', 'C#5*3 E5*3 G5*2 .*8']),
  drums: { clave: SON_DRUMS.clave, shaker: SON_DRUMS.shaker },
}

// Montuno: a charanga flute over a syncopated piano.
const SON_B: SectionData = {
  ...SON_A,
  name: 'B',
  bars: 8,
  chords: ['Am7', 'D7', 'Gmaj7', 'Cmaj7', 'Fmaj7', 'E7', 'Am7', 'A7'],
  lead: voice('flute', MONTUNO_TUNE),
  comp: ['. x . x x . x . . x . x x . x .'],
  bass: ['. . . R - - 5 - . . . ^R - - - -'],
  drums: { ...SON_DRUMS, conga: ['....s.......o.o.'] },
}

// The tune on flute, a marimba guajeo underneath.
const SON_A2 = vary(SON_A, {
  name: 'A2',
  lead: voice('flute', SON_TUNE),
  counter: voice('mallet', ['. . 5 . 8 . 5 . . . 3 . 5 . 3 .', '. . R . 3 . 5 . . . 8 . 5 . 3 .']),
  drums: { ...SON_DRUMS, conga: ['....s.......o.o.'] },
})

// Mambo: brass riffs over a vamp, cowbell and timbales, a low section answering.
const SON_C: SectionData = {
  ...SON_A,
  name: 'C',
  bars: 8,
  chords: ['Dm7', 'G7', 'Dm7', 'G7', 'Dm7', 'G7', 'Bm7b5', 'E7'],
  lead: voice('brass', [
    'A5*2 . A5 . F5 A5*2 . C6*2 A5*2 . G5 .',
    'F5*2 . D5 . B4*3 . . G4*2 B4*2 D5 .',
    'A5*2 . A5 . F5 A5*2 . C6*2 A5*2 . G5 .',
    'F5*2 . D5 . B4*3 . . G4*2 B4*2 D5 .',
    'A5*2 . A5 . F5 A5*2 . C6*2 A5*2 . G5 .',
    'F5*2 . D5 . F5*3 G5*3 A5*3 . .',
    'D6*3 C6*3 A5*2 F5*8',
    'E5*3 G#5*3 B5*2 D6*4 .*4',
  ]),
  counter: voice('pulseLead', ['R*4 . . R*2 . . 3*4 . .', '7*4 . . 5*2 . . 3*4 . .']),
  levels: { counter: 0.6 },
  drums: {
    ...SON_DRUMS,
    bell: ['X.x.X.x.X.x.X.x.'],
    timbale: ['................', '................', '................', '..........r.r...', '................', '................', '................', '....x.x.o.o.xxoo'],
  },
}

const SON_B2 = vary(SON_B, {
  name: 'B2',
  lead: voice('pulseLead', MONTUNO_TUNE),
  counter: voice('mallet', shift(MONTUNO_TUNE, -12)),
  levels: { counter: 0.55 },
})

const SON_TAG: SectionData = {
  ...SON_A,
  name: 'tag',
  bars: 4,
  chords: ['Dm7', 'G7', 'Cmaj7', 'A7'],
  lead: voice('pulseLead', ['D5*3 F5*3 A5*2 C6*8', 'B5*3 G5*3 F5*2 D5*8', 'E5*3 G5*3 B5*2 .*8', 'C#5*4 E5*4 G5*4 A5*4']),
}

export const GOLDEN_HOUR_SON: TrackData = {
  title: 'Golden Hour Son',
  blurb: 'The original table groove, grown into a song: son clave, a charanga flute and a mambo.',
  bpm: 108,
  swing: 0.04,
  transpose: 0,
  levels: { lead: 1, counter: 0.75, comp: 1, bass: 1, drums: 1 },
  form: [SON_INTRO, SON_A, SON_B, SON_A2, SON_C, SON_B2, SON_TAG],
  loopFrom: 1,
}

// ── 2. Cha-Cha in the Courtyard ──────────────────────────────────────────────

const CHA_A_TUNE = [
  'B5*4 A5*2 G5*2 D5*4 E5*2 F#5*2',
  'G5*8 .*4 E5*2 F#5*2',
  'G5*4 E5*2 C5*2 A4*4 B4*2 C5*2',
  'D5*8 .*4 F#5*2 A5*2',
  'B5*4 A5*2 F#5*2 D5*4 E5*2 F#5*2',
  'G#5*8 .*4 E5*2 G#5*2',
  'A5*4 G5*2 E5*2 C5*4 B4*2 A4*2',
  'F#4*4 A4*4 D5*4 .*4',
]

const CHA_B_TUNE = [
  'E5*2 G5*2 B5*4 A5*2 G5*2 E5*4',
  'F#5*2 A5*2 C6*4 B5*2 A5*2 F#5*4',
  'D5*2 F#5*2 A5*4 B5*2 A5*2 F#5*4',
  'B4*8 .*4 B4*2 D5*2',
  'E5*2 C5*2 A4*4 B4*2 C5*2 E5*4',
  'F#5*2 D5*2 A4*4 C5*2 D5*2 F#5*4',
  'G5*8 B5*4 A5*2 G5*2',
  'F#5*4 E5*4 D5*4 C5*4',
]

const CHA_DRUMS: DrumLanes = {
  guiro: ['X...X.x.X...X.x.'],
  bell: ['X...x...X...x...'],
  conga: ['....s.......o.o.'],
  kick: ['x.......x.......'],
}

const CHA_TENSION: DrumLanes = {
  timbale: ['r.r.rr.rr.r.rr.r'],
  conga: ['x.l.x.l.x.l.x...'],
  shaker: ['.x.x.x.x.x.x.x.x'],
}

const CHA_A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Gmaj7', 'Em7', 'Am7', 'D7', 'Bm7', 'E7', 'Am7', 'D7'],
  lead: voice('flute', CHA_A_TUNE),
  comp: ['x . . . x . . x . . x . x . x .'],
  // the bass lands on "cha-cha" (beat four and its offbeat)
  bass: ['R*8 5*4 5*2 R*2'],
  tensionBass: ['R . 5 . 8 . 5 . R . 5 . ^R . ^5 .'],
  drums: CHA_DRUMS,
  tensionDrums: CHA_TENSION,
}

const CHA_INTRO: SectionData = {
  ...CHA_A,
  name: 'intro',
  bars: 4,
  chords: ['G6', 'Am7', 'D7', 'G6'],
  lead: voice('flute', []),
  drums: { guiro: CHA_DRUMS.guiro, bell: CHA_DRUMS.bell },
}

// Pizzicato strings answer the flute.
const CHA_A2 = vary(CHA_A, {
  name: 'A2',
  counter: voice('pluck', ['. . 5 . . 8 . . 5 . 3 . . 5 . .', '. . 3 . . 5 . . 7 . 5 . . 3 . .']),
})

// Fiddles take the tune; the flute holds above.
const CHA_B: SectionData = {
  ...CHA_A,
  name: 'B',
  chords: ['Cmaj7', 'D7', 'Bm7', 'Em7', 'Am7', 'D7', 'Gmaj7', 'D7'],
  lead: voice('fiddle', CHA_B_TUNE),
  counter: voice('flute', ['G5*16', 'F#5*16', 'F#5*16', 'G5*16', 'E5*16', 'F#5*16', 'D5*16', 'C5*8 A4*8']),
  comp: ['. . x . . x . . x . . x . . x .'],
  levels: { counter: 0.55 },
}

// The string section: pizzicato riffs, flute descant.
const CHA_C: SectionData = {
  ...CHA_A,
  name: 'C',
  chords: ['Am7', 'D7', 'Am7', 'D7', 'Bm7', 'E7', 'Am7', 'D7'],
  lead: voice('pluck', [
    'A5 . E5 . C5 . E5 . A5 . E5 . C5 . B4 .',
    'C5 . F#5 . A5 . F#5 . D6 . A5 . F#5 . D5 .',
    'A5 . E5 . C5 . E5 . A5 . E5 . C5 . B4 .',
    'C5 . F#5 . A5 . F#5 . D6 . A5 . F#5 . D5 .',
    'B5 . F#5 . D5 . F#5 . B5 . F#5 . D5 . A5 .',
    'G#5 . E5 . B4 . E5 . G#5 . B5 . D6 . B5 .',
    'C6 . A5 . E5 . C5 . A4 . C5 . E5 . G5 .',
    'F#5*4 D5*4 A4*4 .*4',
  ]),
  counter: voice('flute', ['C6*16', 'A5*16', 'C6*16', 'A5*16', 'D6*16', 'B5*16', 'C6*16', 'A5*8 F#5*8']),
  levels: { lead: 1.2, counter: 0.6 },
}

// Flute and fiddle in octaves, charanga style.
const CHA_A3 = vary(CHA_A, {
  name: 'A3',
  counter: voice('fiddle', shift(CHA_A_TUNE, -12)),
  levels: { counter: 0.7 },
})

const CHA_B2 = vary(CHA_B, {
  name: 'B2',
  lead: voice('pulseLead', CHA_B_TUNE),
})

// Percussion break: piano, bass and drums, with a few flute flourishes.
const CHA_D: SectionData = {
  ...CHA_A,
  name: 'D',
  chords: ['G6', 'G6', 'Am7', 'D7', 'G6', 'G6', 'Am7', 'D7'],
  lead: voice('flute', ['.*8 D6 . B5 . G5 . D5 .', '.*16', '.*8 C6 . A5 . E5 . C5 .', 'F#5*4 .*12', '.*8 B5 . D6 . B5 . G5 .', '.*16', '.*8 E6 . C6 . A5 . E5 .', 'F#5*2 A5*2 C6*2 D6*2 .*8']),
  comp: ['x . x . . x . x . x . x . x x .'],
  drums: { ...CHA_DRUMS, timbale: ['................', '................', '................', '............xxoo'], conga: ['x.l.s.x.x.l.o.o.'] },
}

const CHA_TAG: SectionData = {
  ...CHA_A,
  name: 'tag',
  bars: 4,
  chords: ['Am7', 'D7', 'G6', 'G6'],
  lead: voice('flute', ['C5*4 E5*4 A5*4 C6*4', 'D6*4 C6*4 A5*4 F#5*4', 'G5*2 .*2 B5*2 .*2 D6*2 .*2 G6*2 .*2', '.*16']),
}

export const CHA_CHA_COURTYARD: TrackData = {
  title: 'Cha-Cha in the Courtyard',
  blurb: 'A charanga cha-cha-chá: flute and fiddles, güiro and cowbell, and a percussion break.',
  bpm: 116,
  swing: 0,
  transpose: 0,
  levels: { lead: 0.9, counter: 0.75, comp: 0.9, bass: 1, drums: 0.95 },
  form: [CHA_INTRO, CHA_A, CHA_A2, CHA_B, CHA_C, CHA_A3, CHA_B2, CHA_D, CHA_TAG],
  loopFrom: 1,
}
