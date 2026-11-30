/**
 * Night Lounge: a dim velvet cocktail lounge with neon.
 *
 * 1. "Velvet Booth": a slow minor swing in F at 84 BPM, written on a triplet grid (12/8) so the
 *    eighths really swing. Vibes and a muted trumpet, brushes, ride and finger snaps, and a walking
 *    upright bass that steps into each chord from below.
 *    Form: intro 4 · A 8 · A2 8 · B 8 · A3 8 · B2 8 · tag 4 (48 bars, about 2:17).
 * 2. "Neon After Midnight": a slow synth-lounge in A minor at 92 BPM. A square-wave tune, a
 *    sixteenth-note arpeggio, pulsing synth bass and a four-on-the-floor heartbeat, with a hazy
 *    breakdown.
 *    Form: intro 4 · A 8 · B 8 · A2 8 · C 8 · B2 8 · A3 8 · tag 4 (56 bars, about 2:26).
 */

import type { DrumLanes, SectionData, TrackData } from '../music'
import { vary, voice } from './helpers'

// ── 1. Velvet Booth (12 steps a bar: each beat is three triplet eighths) ────

const VELVET_A_TUNE = [
  'C5*2 Eb5 G5*6 F5*2 Eb5',
  'F5*6 .*3 Db5*2 Eb5',
  'F5*2 G5 Bb5*6 Ab5*2 G5',
  'G5*9 .*3',
  'Ab4*2 C5 F5*6 Eb5*2 Db5',
  'Db5*6 .*3 Bb4*2 Db5',
  'E5*3 G5*3 Bb5*3 Db6*3',
  'C6*6 Ab5*2 F5 .*3',
]

const VELVET_B_TUNE = [
  'Ab5*6 F5*2 C5 Db5*3',
  'E5*6 Db5*2 Bb4 Ab4*3',
  'G5*6 Eb5*2 C5 D5*3',
  'A4*3 C5*3 Eb5*3 F5*3',
  'Db6*6 Bb5*2 F5 Ab5*3',
  'G5*6 Eb5*2 Db5 Bb4*3',
  'C5*3 Eb5*3 G5*6',
  'E5*6 Db5*2 Bb4 G4*3',
]

const SWING: DrumLanes = {
  ride: ['X..x.xX..x.x'],
  snap: ['...x.....x..'],
  kick: ['x.....x.....'],
}

const VELVET_A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Fm9', 'Bbm7', 'Eb7', 'Abmaj7', 'Dbmaj7', 'Gm7b5', 'C7b9', 'Fm7'],
  lead: voice('vibes', VELVET_A_TUNE),
  // soft chords on two and four, with a swung push
  comp: ['.*3 x*2 . .*3 x*2 .'],
  // walking: root, third, fifth, then the next chord's seventh to step up into it
  bass: ['R*3 3*3 5*3 ^7,*3', 'R*3 5*3 3*3 ^7,*3'],
  bassWith: 'upright',
  tensionBass: ['R*2 8 3*3 5*2 3 ^7,*3'],
  drums: SWING,
  tensionDrums: {
    snare: ['.g..g..gx..g', '.g..g.g...xg'],
    hat: ['...x.....x..'],
    conga: ['.....l.....l'],
  },
}

const VELVET_INTRO: SectionData = {
  ...VELVET_A,
  name: 'intro',
  bars: 4,
  chords: ['Dbmaj7', 'C7b9', 'Dbmaj7', 'C7b9'],
  lead: voice('vibes', ['.*6 F5*2 Ab5 C6*3', 'Bb5*6 G5*3 E5*3', '.*6 F5*2 Ab5 C6*3', 'Db6*6 C6*3 .*3']),
  bass: ['R*6 5,*6'],
  drums: { brush: ['x.xx.xx.xx.x'], snap: SWING.snap },
}

// The muted trumpet takes a variation; the vibes comp underneath.
const VELVET_A2 = vary(VELVET_A, {
  name: 'A2',
  lead: voice('muted', [
    'C5*2 Eb5 G5*3 Ab5*2 G5 F5*2 Eb5',
    'F5*6 Db5*2 Bb4 Ab4*3',
    'G4*2 Bb4 Db5*3 F5*2 Eb5 Db5*3',
    'C5*9 .*3',
    'F5*2 Ab5 C6*6 Bb5*2 Ab5',
    'F5*6 Db5*3 Bb4*3',
    'Db5*2 C5 Bb4*2 G4 E4*6',
    'F4*9 .*3',
  ]),
  counter: voice('vibes', ['.*3 3*2 . .*3 7*2 .']),
  levels: { counter: 0.6 },
  drums: { ...SWING, brush: ['x.xx.xx.xx.x'] },
})

const VELVET_B: SectionData = {
  ...VELVET_A,
  name: 'B',
  chords: ['Dbmaj7', 'Dbm6', 'Cm7', 'F7', 'Bbm7', 'Eb7', 'Abmaj7', 'C7b9'],
  lead: voice('muted', VELVET_B_TUNE),
  comp: ['x*2 . .*3 x*2 . .*3'],
}

// Vibes again over a held organ, the trumpet answering in the gaps.
const VELVET_A3 = vary(VELVET_A, {
  name: 'A3',
  counter: voice('muted', ['.*12', '.*6 Ab4*2 F4 .*3', '.*12', '.*9 Eb5*2 G5', '.*12', '.*6 F4*2 Ab4 .*3', '.*12', '.*9 G4*2 C5']),
  comp: ['x*12'],
  compWith: 'organ',
})

// The bridge on a reedy lead, vibes stepping through each chord.
const VELVET_B2 = vary(VELVET_B, {
  name: 'B2',
  lead: voice('reed', VELVET_B_TUNE),
  counter: voice('vibes', ['R*3 3*3 5*3 7*3']),
  levels: { lead: 0.85, counter: 0.55 },
})

const VELVET_TAG: SectionData = {
  ...VELVET_A,
  name: 'tag',
  bars: 4,
  chords: ['Dbmaj7', 'C7b9', 'Fm9', 'Fm9'],
  lead: voice('vibes', ['F5*3 Ab5*3 C6*6', 'Bb5*3 G5*3 E5*6', 'F5*12', '.*12']),
  bass: ['R*12', 'R*12', 'R*12', 'R*6 .*6'],
}

export const VELVET_BOOTH: TrackData = {
  title: 'Velvet Booth',
  blurb: 'A slow minor swing: vibes and a muted trumpet, brushes, snaps and a walking bass.',
  bpm: 84,
  swing: 0,
  transpose: 0,
  meter: { beats: 4, steps: 3 },
  levels: { lead: 1, counter: 0.7, comp: 0.9, bass: 1, drums: 0.9 },
  form: [VELVET_INTRO, VELVET_A, VELVET_A2, VELVET_B, VELVET_A3, VELVET_B2, VELVET_TAG],
  loopFrom: 1,
}

// ── 2. Neon After Midnight ───────────────────────────────────────────────────

const NEON_A_TUNE = [
  'E5*6 D5*2 C5*2 B4*2 C5*4',
  'A4*8 C5*2 E5*2 G5*4',
  'E5*6 D5*2 C5*2 B4*2 G4*4',
  'D5*8 B4*2 D5*2 G5*4',
  'A5*6 G5*2 E5*2 D5*2 E5*4',
  'C6*8 A5*4 G5*2 F5*2',
  'E5*6 F5*2 E5*2 D5*2 A4*4',
  'B4*8 A4*4 B4*4',
]

const NEON_B_TUNE = [
  'C5*2 F5*2 A5*2 C6*2 .*2 A5*2 G5*4',
  'B5*6 G5*2 D5*8',
  'B4*2 E5*2 G5*2 B5*2 .*2 G5*2 F#5*4',
  'E5*6 C5*2 A4*8',
  'A4*2 D5*2 F5*2 A5*2 .*2 C6*2 A5*4',
  'B5*6 A5*2 G5*8',
  'E5*4 G5*4 B5*4 C6*4',
  'B5*4 G#5*4 E5*4 D5*4',
]

const NEON_ARP = voice('arp', ['R 5 8 9 8 5 R 5 3 5 8 5 3 5 8 5'])

const NEON_DRUMS: DrumLanes = {
  kick: ['x...x...x...x...'],
  clap: ['....x.......x...'],
  hat: ['x.x.x.x.x.x.x.x.'],
  ping: ['................', '..........x.....', '................', '......o.......X.'],
}

const NEON_A: SectionData = {
  name: 'A',
  bars: 8,
  chords: ['Am9', 'Fmaj7', 'Cmaj7', 'G', 'Am9', 'Fmaj7', 'Dm9', 'E7sus4'],
  lead: voice('square', NEON_A_TUNE),
  comp: ['x*16'],
  compWith: 'pad',
  bass: ['R . R . 8 . R . R . R . 8 . R .'],
  bassWith: 'synthBass',
  tensionBass: ['R R 8 R R R 8 R R R 8 R ^R R ^8 R'],
  drums: NEON_DRUMS,
  tensionDrums: {
    hat: ['..o...o...o...o.'],
    shaker: ['xxxxXxxxxxxxXxxx'],
    snare: ['................', '................', '................', '..........g.gxgx'],
  },
}

const NEON_INTRO: SectionData = {
  ...NEON_A,
  name: 'intro',
  bars: 4,
  chords: ['Am9', 'Fmaj7', 'Am9', 'Fmaj7'],
  lead: voice('square', []),
  counter: NEON_ARP,
  bass: ['R*16'],
  drums: { hat: NEON_DRUMS.hat, ping: NEON_DRUMS.ping },
  levels: { counter: 1.2 },
}

const NEON_B: SectionData = {
  ...NEON_A,
  name: 'B',
  chords: ['Fmaj7', 'G', 'Em7', 'Am7', 'Dm7', 'G', 'Cmaj7', 'E7'],
  lead: voice('pulseLead', NEON_B_TUNE),
  comp: ['x . . x . . x . . . x . . x . .'],
  compWith: 'keys',
  drums: { ...NEON_DRUMS, hat: ['xxxxxxxxxxxxxxxx'] },
}

const NEON_A2 = vary(NEON_A, { name: 'A2', counter: NEON_ARP, levels: { counter: 1.1 } })

// A hazy breakdown: a whistling lead over the pad, half-time drums.
const NEON_C: SectionData = {
  ...NEON_A,
  name: 'C',
  chords: ['Dm9', 'Em7', 'Fmaj7', 'E7', 'Dm9', 'Em7', 'Fmaj7', 'E7sus4'],
  lead: voice('whistle', ['A5*12 G5*2 F5*2', 'G5*12 E5*4', 'A5*8 C6*8', 'B5*12 .*4', 'F5*8 E5*4 D5*4', 'B4*8 D5*4 E5*4', 'E5*8 G5*4 A5*4', 'B5*8 A5*8']),
  counter: voice('celesta', ['.*8 5*2 .*6', '.*4 3*2 .*10']),
  bass: ['R*8 5*8'],
  drums: { kick: ['x.......x.......'], clap: ['........x.......'], ping: NEON_DRUMS.ping },
}

const NEON_B2 = vary(NEON_B, {
  name: 'B2',
  lead: voice('square', NEON_B_TUNE),
  counter: voice('arp', ['R 3 5 8 5 3 R 3 5 8 9 8 5 3 5 8']),
  levels: { counter: 1 },
})

const NEON_A3 = vary(NEON_A, {
  name: 'A3',
  lead: voice('brass', NEON_A_TUNE),
  counter: NEON_ARP,
  levels: { counter: 1.1 },
  drums: { ...NEON_DRUMS, hat: ['xxxxxxxxxxxxxxxx'] },
})

const NEON_TAG: SectionData = {
  ...NEON_A,
  name: 'tag',
  bars: 4,
  chords: ['Dm9', 'E7sus4', 'Am9', 'Am9'],
  lead: voice('square', ['F5*4 E5*4 D5*4 A4*4', 'B4*8 D5*4 E5*4', 'A4*16', '.*16']),
  counter: NEON_ARP,
}

export const NEON_AFTER_MIDNIGHT: TrackData = {
  title: 'Neon After Midnight',
  blurb: 'A slow synth-lounge: square-wave tune, sparkling arpeggios and a pulsing bass.',
  bpm: 92,
  swing: 0,
  transpose: 0,
  levels: { lead: 1, counter: 0.7, comp: 0.85, bass: 1, drums: 0.85 },
  form: [NEON_INTRO, NEON_A, NEON_B, NEON_A2, NEON_C, NEON_B2, NEON_A3, NEON_TAG],
  loopFrom: 1,
}
