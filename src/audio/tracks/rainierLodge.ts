/**
 * Rainier Lodge: a timber lodge at dusk below the mountain; warm and folky, with a campfire.
 *
 * 1. "Campfire Waltz": a 3/4 waltz in G at 100 BPM. Fiddle, harmonica and penny whistle over a
 *    boom-chick guitar with an alternating bass, a foot on the floorboards and the fire popping.
 *    Form: intro 4 · A 16 · B 16 · C 8 · A2 16 · B2 16 · tag 4 (80 bars, about 2:24).
 * 2. "Lantern Trail": a gentle jig in D, 12/8 at 76 BPM. Tin whistle and fiddle over a picked
 *    guitar and a frame drum, with the fiddle and whistle doubling up for the last time round.
 *    Form: intro 2 · A 8 · A2 8 · B 8 · A3 8 · B2 8 · tag 2 (44 bars, about 2:19).
 */

import type { DrumLanes, SectionData, TrackData } from '../music'
import { shift, vary, voice } from './helpers'

// ── 1. Campfire Waltz (12 steps a bar: three beats of four sixteenths) ───────

const WALTZ_A_TUNE = [
  'D5*8 B4*4',
  'G5*8 D5*4',
  'E5*4 G5*4 E5*4',
  'D5*12',
  'B4*8 E5*4',
  'C5*4 E5*4 A5*4',
  'F#5*8 E5*2 D5*2',
  'C5*8 A4*4',
  'B4*8 D5*4',
  'G5*4 F#5*4 G5*4',
  'A5*8 G5*2 E5*2',
  'Eb5*8 C5*4',
  'D5*4 B4*4 G4*4',
  'A4*4 C5*4 F#5*4',
  'G5*12',
  '.*8 B4*2 D5*2',
]

const WALTZ_B_TUNE = [
  'E5*8 F#5*2 G5*2',
  'B5*8 A5*2 G5*2',
  'E5*4 G5*4 C6*4',
  'B5*8 .*4',
  'A5*4 C6*4 A5*4',
  'F#5*8 D5*4',
  'G5*4 B5*4 G5*4',
  'D5*8 .*4',
  'E5*4 G5*4 B5*4',
  'D6*8 B5*4',
  'C6*4 B5*4 A5*4',
  'G5*8 D5*4',
  'E5*4 G5*4 C6*4',
  'A5*4 F#5*4 D5*4',
  'G5*12',
  'F#5*4 D5*4 .*4',
]

const FIRE = ['...x........', '.......o....', '..........X.', '.o..........']

const WALTZ_DRUMS: DrumLanes = {
  stomp: ['X...........'],
  brush: ['....x...x...'],
  shaker: ['x.x.x.x.x.x.'],
  crackle: FIRE,
}

const WALTZ_A: SectionData = {
  name: 'A',
  bars: 16,
  chords: ['G', 'G', 'C', 'G', 'Em', 'Am', 'D7', 'D7', 'G', 'G/B', 'C', 'Cm', 'G/D', 'D7', 'G', 'G'],
  lead: voice('fiddle', WALTZ_A_TUNE),
  // boom-chick: the bass on one, the guitar on two and three
  comp: ['. . . . x*4 x*4'],
  compWith: 'guitar',
  bass: ['R*6 .*6', '5,*6 .*6'],
  tensionBass: ['R*4 5,*4 3*4'],
  drums: WALTZ_DRUMS,
  tensionDrums: {
    stomp: ['X...x...x...'],
    clap: ['....x...x...'],
    shaker: ['.x.x.x.x.x.x'],
  },
}

const WALTZ_INTRO: SectionData = {
  ...WALTZ_A,
  name: 'intro',
  bars: 4,
  chords: ['G', 'C', 'G', 'D7'],
  lead: voice('fiddle', []),
  counter: voice('reed', ['.*12', '.*12', '.*12', '.*4 A4*4 C5*4']),
  drums: { crackle: FIRE, stomp: WALTZ_DRUMS.stomp },
}

// The harmonica takes the B tune.
const WALTZ_B: SectionData = {
  ...WALTZ_A,
  name: 'B',
  chords: ['Em', 'Em', 'C', 'G', 'Am', 'D', 'G', 'G', 'Em', 'Bm', 'C', 'G', 'Am7', 'D7', 'G', 'D7'],
  lead: voice('reed', WALTZ_B_TUNE),
  counter: voice('fiddle', ['R*12', '5,*12']),
  levels: { counter: 0.45 },
}

// Round the fire: harmonica and guitar, the fiddle humming low.
const WALTZ_C: SectionData = {
  ...WALTZ_A,
  name: 'C',
  bars: 8,
  chords: ['C', 'G', 'Am', 'Em', 'C', 'G', 'Am7', 'D7'],
  lead: voice('reed', ['G5*8 E5*4', 'D5*8 B4*4', 'C5*4 E5*4 A5*4', 'G5*12', 'E5*4 G5*4 C6*4', 'B5*8 G5*4', 'A5*4 G5*4 E5*4', 'F#5*8 .*4']),
  counter: voice('fiddle', ['E4*12', 'D4*12', 'E4*12', 'E4*12', 'G4*12', 'G4*12', 'E4*12', 'F#4*8 A4*4']),
  levels: { counter: 0.5 },
  comp: ['x*4 x*4 x*4'],
  drums: { crackle: FIRE, stomp: ['X...........'] },
}

// Everyone joins in: the whistle an octave above the fiddle.
const WALTZ_A2 = vary(WALTZ_A, {
  name: 'A2',
  lead: voice('whistle', shift(WALTZ_A_TUNE, 12)),
  counter: voice('fiddle', WALTZ_A_TUNE),
  levels: { lead: 0.8, counter: 0.8 },
})

const WALTZ_B2 = vary(WALTZ_B, {
  name: 'B2',
  lead: voice('fiddle', WALTZ_B_TUNE),
  counter: voice('reed', ['5*8 3*4', '8*12']),
  levels: { counter: 0.5 },
})

const WALTZ_TAG: SectionData = {
  ...WALTZ_A,
  name: 'tag',
  bars: 4,
  chords: ['C', 'D7', 'G', 'G'],
  lead: voice('fiddle', ['E5*4 G5*4 C6*4', 'A5*4 F#5*4 D5*4', 'G5*12', '.*12']),
}

export const CAMPFIRE_WALTZ: TrackData = {
  title: 'Campfire Waltz',
  blurb: 'A lodge waltz by the fire: fiddle, harmonica and whistle over a boom-chick guitar.',
  bpm: 100,
  swing: 0.05,
  transpose: 0,
  meter: { beats: 3, steps: 4 },
  levels: { lead: 1, counter: 0.7, comp: 0.9, bass: 1, drums: 0.85 },
  form: [WALTZ_INTRO, WALTZ_A, WALTZ_B, WALTZ_C, WALTZ_A2, WALTZ_B2, WALTZ_TAG],
  loopFrom: 1,
}

// ── 2. Lantern Trail (12 steps a bar: four beats of three) ───────────────────

const TRAIL_A_TUNE = [
  'F#5*2 E5 D5*3 A4*2 D5 F#5*3',
  'G5*2 F#5 E5*3 D5*2 B4 G4*3',
  'A4*2 D5 F#5*2 A5 A5*2 F#5 D5*3',
  'E5*6 C#5*3 A4*3',
  'B4*2 D5 F#5*3 B5*2 A5 F#5*3',
  'G5*2 A5 B5*3 A5*2 G5 E5*3',
  'F#5*2 E5 D5*3 F#5*2 E5 D5*3',
  'C#5*3 E5*3 A5*6',
]

const TRAIL_B_TUNE = [
  'D5*2 C#5 B4*3 F#5*2 E5 D5*3',
  'B4*2 C#5 D5*3 G5*6',
  'F#5*2 E5 D5*3 A5*6',
  'G5*2 F#5 E5*3 C#5*6',
  'D5*2 E5 F#5*3 B5*6',
  'A5*2 G5 F#5*3 D5*2 E5 G5*3',
  'E5*2 F#5 G5*3 B5*2 A5 G5*3',
  'C#5*6 E5*3 A4*3',
]

const TRAIL_DRUMS: DrumLanes = {
  // a frame drum: DUM-da-da on every beat
  tom: ['X.xx.xX.xx.x'],
  stomp: ['X.....x.....'],
  crackle: ['..x.......o.', '.....X......'],
}

const TRAIL_A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['D', 'G', 'D', 'A', 'Bm', 'G', 'D/A', 'A7'],
  lead: voice('whistle', TRAIL_A_TUNE),
  // picked guitar, rolling through the chord
  comp: ['1 2 3 1 2 3 1 2 3 1 2 3'],
  compWith: 'guitar',
  bass: ['R*6 5,*6'],
  tensionBass: ['R*3 5,*3 R*3 ^5,*3'],
  drums: TRAIL_DRUMS,
  tensionDrums: {
    shaker: ['.xx.xx.xx.xx'],
    clap: ['...x.....x..'],
    bongo: ['.........xo.'],
  },
}

const TRAIL_INTRO: SectionData = {
  ...TRAIL_A,
  name: 'intro',
  bars: 2,
  chords: ['D', 'A7'],
  lead: voice('whistle', []),
  drums: { tom: TRAIL_DRUMS.tom, crackle: TRAIL_DRUMS.crackle },
}

const TRAIL_A2 = vary(TRAIL_A, {
  name: 'A2',
  lead: voice('whistle', [
    'F#5*2 G5 A5*3 F#5*2 E5 D5*3',
    'B5*2 A5 G5*3 E5*2 F#5 G5*3',
    'A5*2 F#5 D5*3 F#5*2 A5 D6*3',
    'C#6*6 B5*3 A5*3',
    'B5*2 A5 F#5*3 D5*2 E5 F#5*3',
    'G5*2 F#5 E5*3 D5*2 E5 G5*3',
    'F#5*3 A5*3 E5*3 C#5*3',
    'E5*6 .*6',
  ]),
  counter: voice('fiddle', ['A4*12', 'B4*12', 'A4*12', 'C#5*12', 'D5*12', 'B4*12', 'A4*12', 'G4*12']),
  levels: { counter: 0.6 },
})

// The fiddle takes the B tune over strummed chords.
const TRAIL_B: SectionData = {
  ...TRAIL_A,
  name: 'B',
  chords: ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em7', 'A7'],
  lead: voice('fiddle', TRAIL_B_TUNE),
  comp: ['x*3 x*2 x x*3 x*2 x'],
}

// Last time round, whistle and fiddle in octaves.
const TRAIL_A3 = vary(TRAIL_A, {
  name: 'A3',
  counter: voice('fiddle', shift(TRAIL_A_TUNE, -12)),
  levels: { counter: 0.7 },
})

const TRAIL_B2 = vary(TRAIL_B, {
  name: 'B2',
  lead: voice('reed', TRAIL_B_TUNE),
  counter: voice('whistle', ['F#5*12', 'D5*12', 'F#5*12', 'E5*12', 'F#5*12', 'D6*12', 'G5*12', 'E5*12']),
  levels: { lead: 0.9, counter: 0.5 },
})

const TRAIL_TAG: SectionData = {
  ...TRAIL_A,
  name: 'tag',
  bars: 2,
  chords: ['G', 'D'],
  lead: voice('whistle', ['B4*3 D5*3 G5*6', 'F#5*6 .*6']),
}

export const LANTERN_TRAIL: TrackData = {
  title: 'Lantern Trail',
  blurb: 'A gentle jig on the walk back to the lodge: tin whistle, fiddle and a frame drum.',
  bpm: 76,
  swing: 0,
  transpose: 0,
  meter: { beats: 4, steps: 3 },
  levels: { lead: 0.9, counter: 0.7, comp: 0.9, bass: 0.95, drums: 0.85 },
  form: [TRAIL_INTRO, TRAIL_A, TRAIL_A2, TRAIL_B, TRAIL_A3, TRAIL_B2, TRAIL_TAG],
  loopFrom: 1,
}
