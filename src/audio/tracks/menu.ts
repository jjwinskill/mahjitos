/**
 * Menu: the original calm bossa in C at 88 BPM, grown into a song. Its eight-bar tune is the A
 * section; a bridge in F with the minor iv (Fm6) is the B. Instruments rotate: flute, then flute
 * over a vibes counter, a pulse lead for the bridge, vibes over a low flute line, and back.
 * Form: intro 4 · A 8 · A2 8 · B 8 · A3 8 · B2 8 · A 8 · tag 4 (56 bars, about 2:33), looping from A.
 */

import type { SectionData, TrackData } from '../music'
import { vary, voice } from './helpers'

const A_TUNE = [
  'E5 - - - - - G5 - - - - - . . . .',
  '. . D5 - E5 - - - B4 - - - - - . .',
  'F5 - - - - - A5 - - - - - . . . .',
  '. . E5 - F5 - - - D5 - - - - - . .',
  'G5 - - - - - B5 - - - A5 - G5 - - -',
  '. . C#5 - E5 - - - G5 - - - - - . .',
  'F5 - - - E5 - D5 - - - A4 - - - . .',
  'B4 - - - - - D5 - - - - - - - . .',
]

const B_TUNE = [
  'A5*6 G5*2 E5*2 F5*6',
  'Ab5*6 G5*2 F5*2 D5*6',
  'G5*4 E5*2 D5*2 B4*8',
  'C#5*2 E5*2 G5*4 Bb5*2 A5*6',
  'F5*6 E5*2 F5*2 A5*6',
  'G5*4 F5*2 D5*2 B4*4 .*4',
  'A4*2 C5*2 D5*2 F5*4 E5*2 D5*4',
  'B4*8 .*4 D5*2 F5*2',
]

const BOSSA = {
  rim: ['x.....x.....x...', '....x.....x.....'], // bossa clave
  shaker: ['x.x.x.x.x.x.x.x.'],
  kick: ['x.......x.......'],
}

const A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Cmaj7', 'Cmaj7', 'Dm7', 'G7', 'Em7', 'A7', 'Dm7', 'G7'],
  lead: voice('flute', A_TUNE),
  // bossa guitar: a two-bar syncopated chord pattern
  comp: ['x - . x - . x - . . x - . . . .', '. . x - . x - . x - . . x - . .'],
  bass: ['R - - - - - 5 - 5 - - - - - . .'],
  tensionBass: [],
  drums: BOSSA,
  tensionDrums: {},
}

const INTRO: SectionData = {
  ...A,
  name: 'intro',
  bars: 4,
  chords: ['Cmaj7', 'Am7', 'Dm7', 'G7'],
  levels: { drums: 0.7 },
  lead: voice('vibes', ['.*8 G5*2 E5*2 C5*4', '.*8 A5*2 E5*2 C5*4', '.*8 F5*2 D5*2 A4*4', '. . . . G4*2 B4*2 D5*2 F5*6']),
  drums: { rim: BOSSA.rim, shaker: BOSSA.shaker },
}

// The tune again, with vibes rising through the gaps.
const A2 = vary(A, {
  name: 'A2',
  counter: voice('vibes', ['.*10 R*2 3*2 5*2', '.*12 5*2 7*2']),
  drums: { ...BOSSA, brush: ['....x.......x...'] },
})

const B: SectionData = {
  ...A,
  name: 'B',
  chords: ['Fmaj7', 'Fm6', 'Em7', 'A7', 'Dm9', 'G7', 'Dm7', 'G7'],
  lead: voice('pulseLead', B_TUNE),
  comp: ['x - . . x - . x - . . x - . . .', '. . x - . . x - . x - . . . x -'],
  bass: ['R - - - - - 5 - R - - - 5 - . .'],
  drums: { ...BOSSA, kick: ['x.......x.....x.'] },
}

// Vibes take the tune; a low flute holds the guide tones.
const A3 = vary(A, {
  name: 'A3',
  lead: voice('vibes', A_TUNE),
  counter: voice('flute', ['G4*8 B4*8', 'A4*8 G4*8', 'A4*8 C5*8', 'B4*8 F4*8', 'G4*8 B4*8', 'C#5*8 G4*8', 'F4*8 A4*8', 'F4*8 B4*8']),
  drums: { ...BOSSA, brush: ['x.x.x.x.x.x.x.x.'] },
})

// The bridge on flute, a marimba answering below.
const B2 = vary(B, {
  name: 'B2',
  lead: voice('flute', B_TUNE),
  counter: voice('mallet', ['. . . . R*2 3*2 5*2 7*2 . . . .', '.*8 5*2 3*2 R*4']),
})

const TAG: SectionData = {
  ...A,
  name: 'tag',
  bars: 4,
  chords: ['Dm7', 'G7', 'Cmaj7', 'Cmaj7'],
  lead: voice('flute', ['A5*6 G5*2 F5*2 E5*2 D5*4', 'B4*4 D5*4 F5*4 A5*2 G5*2', 'E5*16', '.*16']),
  counter: voice('vibes', ['.*16', '.*16', '.*4 G4*4 B4*4 D5*4', 'E5*8 .*8']),
}

export const MENU: TrackData = {
  title: 'Mojito Bossa',
  blurb: 'The calm bossa from the menu, now with a bridge and a few changes of instrument.',
  bpm: 88,
  swing: 0.08,
  transpose: 0,
  levels: { lead: 0.9, counter: 0.7, comp: 0.9, bass: 0.9, drums: 0.7 },
  form: [INTRO, A, A2, B, A3, B2, A, TAG],
  loopFrom: 1,
}
