/**
 * Lessons: "Gary's Happy Hour", a light island skank in F at 96 BPM, with plenty of room for Gary
 * to talk. Offbeat chords, a one-drop kick, and a marimba tune that hands over to a pulse lead and
 * a flute. The bridge turns to D minor.
 * Form: intro 4 · A 8 · B 8 · A2 8 · C 8 · A3 8 · B2 8 · tag 4 (56 bars, about 2:20), looping from A.
 */

import type { DrumLanes, SectionData, TrackData } from '../music'
import { vary, voice } from './helpers'

const A_TUNE = [
  'C5*2 F5*2 A5*4 G5*2 F5*2 E5*4',
  'F5*6 D5*2 .*4 A4*2 C5*2',
  'D5*2 G5*2 Bb5*4 A5*2 G5*2 F5*4',
  'E5*6 C5*2 .*4 G4*2 Bb4*2',
  'C5*2 E5*2 G5*4 A5*2 G5*2 E5*4',
  'F#5*6 D5*2 .*4 A4*2 C5*2',
  'Bb4*4 D5*4 F5*4 E5*2 D5*2',
  'C5*4 E5*4 G5*4 .*4',
]

const B_TUNE = [
  'D5*6 F5*2 G5*8',
  'F5*6 Ab5*2 D5*8',
  'C5*6 F5*2 A5*8',
  'A5*4 F#5*4 D5*4 C5*4',
  'Bb4*2 D5*2 G5*4 F5*2 D5*2 Bb4*4',
  'G4*2 Bb4*2 E5*4 D5*2 C5*2 Bb4*4',
  'A4*6 C5*2 E5*8',
  'G5*4 E5*4 C5*4 .*4',
]

const ONE_DROP: DrumLanes = {
  kick: ['........x.......'],
  rim: ['........x.......'],
  shaker: ['x.x.x.x.x.x.x.x.'],
  hat: ['..x...x...x...x.', '..x...x...x...xx', '..x...x...x...x.', '..x...x.x.x.x.xx'],
}

const TENSION: DrumLanes = {
  conga: ['x.o.s.x.x.o.s.o.'],
  shaker: ['.x.x.x.x.x.x.x.x'],
  bongo: ['....x.......x.xo'],
}

const A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Fmaj7', 'Dm7', 'Gm7', 'C7', 'Am7', 'D7', 'Gm7', 'C7'],
  lead: voice('mallet', A_TUNE),
  // offbeat skank
  comp: ['. . x - . . x - . . x - . . x -'],
  bass: ['R - - - . . 5 - R - - - 5 - - -'],
  tensionBass: ['R . 5 . 8 . 5 . R . 5 . ^R . ^5 .'],
  drums: ONE_DROP,
  tensionDrums: TENSION,
}

const INTRO: SectionData = {
  ...A,
  name: 'intro',
  bars: 4,
  chords: ['Fmaj7', 'Dm7', 'Gm7', 'C7'],
  lead: voice('mallet', ['.*8 A4*2 C5*2 F5*4', '.*8 F4*2 A4*2 D5*4', '.*8 Bb4*2 D5*2 G5*4', '.*8 E5*2 D5*2 C5*2 Bb4*2']),
  drums: { rim: ONE_DROP.rim, shaker: ONE_DROP.shaker },
}

const B: SectionData = {
  ...A,
  name: 'B',
  chords: ['Bb6', 'Bdim7', 'F/C', 'D7', 'Gm7', 'C7', 'Fmaj7', 'C7'],
  lead: voice('mallet', B_TUNE),
  comp: ['x - - - . . x - . . . . x - . .'],
  bass: ['R - - - - - 5 - 8 - - - 5 - - -'],
  drums: { ...ONE_DROP, kick: ['x.......x.......'] },
}

// The tune on a pulse lead, with the marimba comping off the beat.
const A2 = vary(A, {
  name: 'A2',
  lead: voice('pulseLead', A_TUNE),
  counter: voice('mallet', ['. . R*2 . . 5*2 . . 3*2 . . 5*2', '. . 3*2 . . 7*2 .*8']),
})

// The bridge, in D minor: flute over rolling marimba eighths.
const C: SectionData = {
  ...A,
  name: 'C',
  chords: ['Dm7', 'Bbmaj7', 'Gm7', 'A7', 'Dm7', 'Bbmaj7', 'Gm7', 'C7'],
  lead: voice('flute', [
    'A5*8 F5*4 D5*4',
    'D5*6 F5*2 A5*8',
    'G5*4 Bb5*4 A5*4 G5*4',
    'E5*8 C#5*4 .*4',
    'D5*4 F5*4 A5*4 C6*4',
    'D6*8 A5*4 F5*4',
    'G5*4 F5*4 D5*4 Bb4*4',
    'C5*8 E5*4 G5*4',
  ]),
  counter: voice('mallet', ['R*2 5*2 8*2 5*2 3*2 5*2 8*2 5*2']),
  comp: ['x - - - - - - - . . x - - - - -'],
  compWith: 'pad',
  bass: ['R - - - - - - - 5 - - - - - - -'],
  drums: { kick: ['x.......x.......'], shaker: ONE_DROP.shaker, rim: ['....x.......x...'] },
}

const A3 = vary(A, {
  name: 'A3',
  lead: voice('flute', A_TUNE),
  counter: voice('celesta', ['.*12 5*2 3*2', '.*12 8*2 5*2']),
})

const B2 = vary(B, {
  name: 'B2',
  lead: voice('pulseLead', B_TUNE),
  counter: voice('flute', ['5*8 3*8']),
  levels: { counter: 0.7 },
})

const TAG: SectionData = {
  ...A,
  name: 'tag',
  bars: 4,
  chords: ['Gm7', 'C7', 'F6', 'F6'],
  lead: voice('mallet', ['Bb4*4 D5*4 F5*4 A5*4', 'G5*4 E5*4 C5*4 Bb4*4', 'A4*4 C5*4 F5*8', '.*16']),
}

export const LESSONS: TrackData = {
  title: "Gary's Happy Hour",
  blurb: 'A light island skank for the lessons, with room for Gary to talk.',
  bpm: 96,
  swing: 0.1,
  transpose: 0,
  levels: { lead: 0.95, counter: 0.7, comp: 0.85, bass: 0.9, drums: 0.75 },
  form: [INTRO, A, B, A2, C, A3, B2, TAG],
  loopFrom: 1,
}
