/**
 * Music: cozy lounge chiptune, composed in code. Twelve tracks live in ./tracks: the menu, the
 * lessons, and two for each venue. Every in-game track has a tension layer (busier percussion and
 * bass) that swells in with setTension() when someone is close to Mah Jongg.
 *
 * ## Song form
 * A track is a list of **sections** played in order (its `form`); after the last one it loops back
 * to `loopFrom`, so an intro plays only once. Each section is a little loop of bars with its own
 * chords and lanes (the shape a whole track had before songs grew sections). A lane shorter than
 * its section repeats, so its bar count must divide the section's. Sections that share a `name`
 * are the same music; variations get their own name (A, A2, A3).
 *
 * ## Pattern notation
 * Every bar has `meter.beats × meter.steps` steps: 16 sixteenths in 4/4 (the default), 12 in 3/4
 * (3 × 4) or 12/8 (4 beats of 3 triplet eighths). Tokens:
 * - melodic bars are space-separated: `.` rest, `-` hold the previous note one more step, and
 *   `T*n` is shorthand for T lasting n steps (`E5*6` is `E5 - - - - -`; `.*4` is four rests);
 * - **lead** and **counter**: note names (`C5`, `F#4`, `Bb3`) or chord degrees (below);
 * - **comp**: `x` the whole chord, or `1`–`4` one voice of it (low to high);
 * - **bass**: chord degrees of the bar's chord;
 * - **chord degrees**: `R` root, `3` `5` `7` the chord's own third, fifth and seventh, `2` `4` `6`
 *   `9` the major second, fourth, sixth and ninth above the root, `8` the octave. A `^` prefix takes
 *   the next bar's chord (the anticipated bass of son); a trailing `'` raises an octave and `,`
 *   lowers one. Degrees start from C2 for the bass, C4 for the counter and C5 for the lead;
 * - **drums** are one character per step: `.` rest, `x` hit, `X` accent, plus a few drum-specific
 *   characters (conga `o` open and `s` slap; see DRUMS).
 *
 * ## Scheduling
 * A lookahead scheduler: a 25 ms setInterval schedules every note that starts within the next
 * 120 ms at exact AudioContext times, so timing never depends on timer jitter. Each note is one
 * oscillator and one gain node, made only for audible steps; parts that are faded out (the tension
 * layer at 0) aren't scheduled at all. render.ts plays the same compiled data offline.
 */

import { getMusicOutput, isAudible, onAudioReady } from './engine'
import { applyEnv, clamp, midiToHz, noteToMidi, playLayer, setWave, type Env, type Layer, type Wave } from './synth'
import { MUSIC_VENUES, TRACK_IDS, TRACKS, VENUE_TRACKS, type MusicVenue, type TrackId } from './tracks'

export { MUSIC_VENUES, TRACK_IDS, TRACK_LIST, TRACKS, VENUE_TRACKS } from './tracks'
export type { MusicVenue, TrackId, TrackInfo } from './tracks'

/** What startMusic takes: a track id, or 'table', the game table's original loop (now a Home Game track). */
export type TrackName = TrackId | 'table'

/** The track 'table' plays: the first Home Game track. */
export const TABLE_TRACK: TrackId = 'home-game-1'

/** Sixteenth-note steps in a bar of 4/4, the default meter. */
export const STEPS_PER_BAR = 16

export type DrumName =
  | 'kick'
  | 'clave'
  | 'rim'
  | 'shaker'
  | 'conga'
  | 'bell'
  | 'brush'
  | 'snare'
  | 'snap'
  | 'clap'
  | 'hat'
  | 'ride'
  | 'guiro'
  | 'bongo'
  | 'tom'
  | 'timbale'
  | 'stomp'
  | 'drip'
  | 'crackle'
  | 'ping'

export type InstrumentName =
  // leads
  | 'pulseLead'
  | 'square'
  | 'flute'
  | 'whistle'
  | 'fiddle'
  | 'reed'
  | 'brass'
  | 'muted'
  | 'theremin'
  | 'steel'
  // struck and plucked
  | 'vibes'
  | 'celesta'
  | 'mallet'
  | 'pluck'
  | 'guitar'
  | 'arp'
  // chords
  | 'keys'
  | 'organ'
  | 'pad'
  // bass
  | 'bass'
  | 'upright'
  | 'synthBass'

/** Bus levels (multipliers) for a track's parts. */
export interface Levels {
  lead: number
  counter: number
  comp: number
  bass: number
  drums: number
}

/** A melodic line and the instrument that plays it. */
export interface Voice {
  instrument: InstrumentName
  bars: string[]
}

export type DrumLanes = Partial<Record<DrumName, string[]>>

/** One section of a song: a loop of bars with its own chords and lanes. */
export interface SectionData {
  /** Short label such as 'intro', 'A', 'A2', 'B' or 'tag'. Sections sharing a name are the same music. */
  name: string
  /** Length in bars. Every lane's bar count must divide it. */
  bars: number
  /** One chord per bar, repeating, e.g. 'Dm7', 'G7', 'Cmaj7', 'Bm7b5', 'G/B'. */
  chords: string[]
  /** Semitones added to this section's pitched parts, on top of the track's (a last-chorus lift). */
  transpose?: number
  /** Multipliers on the track's levels for this section only (a soft intro, a drum break). */
  levels?: Partial<Levels>
  lead: Voice
  /** A second line: a countermelody, harmony or answering phrases. */
  counter?: Voice
  comp: string[]
  /** The instrument for the comp (default 'keys'). */
  compWith?: InstrumentName
  bass: string[]
  /** The instrument for both bass lanes (default 'bass'). */
  bassWith?: InstrumentName
  /** The busier bass that replaces `bass` as tension rises. Empty: `bass` plays at any tension. */
  tensionBass: string[]
  drums: DrumLanes
  /** Extra percussion that fades in with tension. */
  tensionDrums: DrumLanes
}

export interface Meter {
  beats: number
  /** Steps per beat: 4 for sixteenths, 3 for triplet eighths (12/8). */
  steps: number
}

export interface TrackData {
  /** Display name, for the music picker. */
  title: string
  /** One line about the mood. */
  blurb: string
  bpm: number
  /** Odd steps land this fraction of a step late, for a laid-back feel. */
  swing: number
  /** Semitones to shift every pitched part. */
  transpose: number
  /** Default 4/4 in sixteenths. */
  meter?: Meter
  levels: Levels
  /** The sections in play order. */
  form: SectionData[]
  /** Index in `form` the song returns to after its last section (default 0). */
  loopFrom?: number
}

export const DEFAULT_METER: Meter = { beats: 4, steps: 4 }

export function stepsPerBar(data: Pick<TrackData, 'meter'>): number {
  const m = data.meter ?? DEFAULT_METER
  return m.beats * m.steps
}

// ── Instruments and drums ────────────────────────────────────────────────────

export interface Instrument {
  wave: Wave
  /** Peak level per voice. */
  gain: number
  attack: number
  decay: number
  /** 0 makes a one-shot (struck or plucked) sound that ignores the written length. */
  sustain: number
  release: number
  /** Share of the written length the note actually sounds before its release. */
  gate: number
  /** Delayed vibrato on long notes: true for the usual depth (MIX.vibrato), or a depth in cents. */
  vibrato?: boolean | number
  /** Portamento: seconds to slide in from the previous note when notes join up. */
  glide?: number
  /** Semitones added to every note it plays (a bell an octave up). */
  shift?: number
}

export const INSTRUMENTS: Record<InstrumentName, Instrument> = {
  // leads
  pulseLead: { wave: 'pulse25', gain: 0.07, attack: 0.008, decay: 0.16, sustain: 0.55, release: 0.08, gate: 0.9, vibrato: true },
  square: { wave: 'pulse50', gain: 0.055, attack: 0.006, decay: 0.18, sustain: 0.5, release: 0.08, gate: 0.88, vibrato: true },
  flute: { wave: 'triangle', gain: 0.13, attack: 0.025, decay: 0.2, sustain: 0.65, release: 0.14, gate: 0.92, vibrato: true },
  whistle: { wave: 'sine', gain: 0.1, attack: 0.03, decay: 0.15, sustain: 0.75, release: 0.12, gate: 0.9, vibrato: 14 },
  fiddle: { wave: 'pulse25', gain: 0.065, attack: 0.05, decay: 0.2, sustain: 0.75, release: 0.12, gate: 0.95, vibrato: 16 },
  reed: { wave: 'pulse12', gain: 0.066, attack: 0.03, decay: 0.15, sustain: 0.8, release: 0.1, gate: 0.92, vibrato: 10 },
  brass: { wave: 'pulse25', gain: 0.073, attack: 0.03, decay: 0.12, sustain: 0.7, release: 0.1, gate: 0.85, vibrato: true },
  muted: { wave: 'pulse12', gain: 0.078, attack: 0.012, decay: 0.25, sustain: 0.35, release: 0.1, gate: 0.85, vibrato: 12 },
  theremin: { wave: 'sine', gain: 0.1, attack: 0.09, decay: 0.2, sustain: 0.9, release: 0.25, gate: 0.97, vibrato: 32, glide: 0.11 },
  steel: { wave: 'triangle', gain: 0.11, attack: 0.012, decay: 0.5, sustain: 0.45, release: 0.2, gate: 0.95, vibrato: 12, glide: 0.07 },
  // struck and plucked (one-shots)
  vibes: { wave: 'sine', gain: 0.135, attack: 0.003, decay: 1.2, sustain: 0, release: 0.1, gate: 1 },
  celesta: { wave: 'sine', gain: 0.075, attack: 0.002, decay: 0.7, sustain: 0, release: 0.1, gate: 1, shift: 12 },
  mallet: { wave: 'triangle', gain: 0.16, attack: 0.002, decay: 0.34, sustain: 0, release: 0.05, gate: 1 },
  pluck: { wave: 'pulse25', gain: 0.07, attack: 0.002, decay: 0.38, sustain: 0, release: 0.05, gate: 1 },
  guitar: { wave: 'triangle', gain: 0.1, attack: 0.003, decay: 0.6, sustain: 0, release: 0.05, gate: 1 },
  arp: { wave: 'pulse12', gain: 0.06, attack: 0.002, decay: 0.16, sustain: 0, release: 0.04, gate: 1 },
  // chords
  keys: { wave: 'pulse12', gain: 0.035, attack: 0.004, decay: 0.24, sustain: 0.18, release: 0.06, gate: 0.85 },
  organ: { wave: 'pulse50', gain: 0.02, attack: 0.012, decay: 0.1, sustain: 0.85, release: 0.07, gate: 0.9 },
  pad: { wave: 'triangle', gain: 0.04, attack: 0.25, decay: 0.4, sustain: 0.75, release: 0.45, gate: 1 },
  // bass
  bass: { wave: 'soft', gain: 0.2, attack: 0.008, decay: 0.3, sustain: 0.55, release: 0.06, gate: 0.88 },
  upright: { wave: 'soft', gain: 0.22, attack: 0.006, decay: 0.45, sustain: 0.25, release: 0.08, gate: 0.92 },
  synthBass: { wave: 'pulse25', gain: 0.165, attack: 0.005, decay: 0.2, sustain: 0.5, release: 0.05, gate: 0.8 },
}

/** Scales a drum sound into its accented (`X`) and normal (`x`) hits. */
function accented(layers: Layer[], normal = 0.6): Record<string, Layer[]> {
  return { X: layers, x: layers.map((l) => ({ ...l, gain: l.gain * normal })) }
}

/** Each drum: hit character → layers. */
export const DRUMS: Record<DrumName, Record<string, Layer[]>> = {
  kick: accented([{ kind: 'tone', wave: 'sine', freq: 115, to: 48, glide: 0.09, attack: 0.003, decay: 0.22, gain: 0.2 }], 0.8),
  clave: accented([
    { kind: 'tone', wave: 'triangle', freq: 2400, attack: 0.001, decay: 0.07, gain: 0.05 },
    { kind: 'tone', wave: 'sine', freq: 3900, attack: 0.001, decay: 0.03, gain: 0.015 },
  ], 0.85),
  rim: accented([
    { kind: 'noise', attack: 0.001, decay: 0.035, gain: 0.07, filter: { type: 'bandpass', freq: 1800, q: 3 } },
    { kind: 'tone', wave: 'triangle', freq: 880, attack: 0.001, decay: 0.03, gain: 0.03 },
  ], 0.8),
  shaker: accented([{ kind: 'noise', attack: 0.006, decay: 0.05, gain: 0.03, filter: { type: 'highpass', freq: 6500 } }]),
  conga: {
    o: [
      { kind: 'tone', wave: 'sine', freq: 300, to: 282, glide: 0.1, attack: 0.002, decay: 0.25, gain: 0.11 },
      { kind: 'noise', attack: 0.001, decay: 0.02, gain: 0.03, filter: { type: 'bandpass', freq: 900, q: 1.5 } },
    ],
    s: [
      { kind: 'noise', attack: 0.001, decay: 0.05, gain: 0.08, filter: { type: 'bandpass', freq: 2000, q: 1.5 } },
      { kind: 'tone', wave: 'sine', freq: 380, attack: 0.001, decay: 0.06, gain: 0.05 },
    ],
    x: [{ kind: 'tone', wave: 'sine', freq: 260, attack: 0.002, decay: 0.05, gain: 0.045 }],
    // low tumba
    l: [
      { kind: 'tone', wave: 'sine', freq: 215, to: 200, glide: 0.12, attack: 0.002, decay: 0.3, gain: 0.12 },
      { kind: 'noise', attack: 0.001, decay: 0.02, gain: 0.025, filter: { type: 'bandpass', freq: 700, q: 1.5 } },
    ],
  },
  bell: accented([
    { kind: 'tone', wave: 'triangle', freq: 790, attack: 0.001, decay: 0.16, gain: 0.022 },
    { kind: 'tone', wave: 'triangle', freq: 1185, attack: 0.001, decay: 0.12, gain: 0.016 },
  ], 0.7),
  // a soft swish of brushes on a snare
  brush: accented([{ kind: 'noise', attack: 0.012, decay: 0.16, gain: 0.034, filter: { type: 'bandpass', freq: 3800, q: 0.7 } }], 0.55),
  // a soft snare; `g` is a ghost note
  snare: {
    ...accented([
      { kind: 'noise', attack: 0.002, decay: 0.13, gain: 0.05, filter: { type: 'bandpass', freq: 1900, q: 0.8 } },
      { kind: 'tone', wave: 'triangle', freq: 196, to: 170, glide: 0.06, attack: 0.002, decay: 0.07, gain: 0.04 },
    ], 0.65),
    g: [{ kind: 'noise', attack: 0.002, decay: 0.06, gain: 0.014, filter: { type: 'bandpass', freq: 2200, q: 0.8 } }],
  },
  snap: accented([
    { kind: 'noise', attack: 0.001, decay: 0.035, gain: 0.07, filter: { type: 'bandpass', freq: 2600, q: 2.5 } },
    { kind: 'tone', wave: 'sine', freq: 1750, attack: 0.001, decay: 0.018, gain: 0.018 },
  ], 0.7),
  clap: accented([
    { kind: 'noise', attack: 0.001, decay: 0.018, gain: 0.05, filter: { type: 'bandpass', freq: 1300, q: 1.2 } },
    { kind: 'noise', at: 0.011, attack: 0.001, decay: 0.018, gain: 0.05, filter: { type: 'bandpass', freq: 1200, q: 1.2 } },
    { kind: 'noise', at: 0.022, attack: 0.001, decay: 0.1, gain: 0.055, filter: { type: 'bandpass', freq: 1250, q: 1 } },
  ], 0.6),
  // closed hat; `o` open
  hat: {
    ...accented([{ kind: 'noise', attack: 0.001, decay: 0.035, gain: 0.03, filter: { type: 'highpass', freq: 7800 } }], 0.6),
    o: [{ kind: 'noise', attack: 0.002, decay: 0.2, gain: 0.024, filter: { type: 'highpass', freq: 7000 } }],
  },
  ride: accented([
    { kind: 'noise', attack: 0.001, decay: 0.4, gain: 0.016, filter: { type: 'highpass', freq: 6500 } },
    { kind: 'tone', wave: 'triangle', freq: 4970, attack: 0.001, decay: 0.3, gain: 0.006 },
    { kind: 'tone', wave: 'triangle', freq: 3380, attack: 0.001, decay: 0.22, gain: 0.005 },
  ], 0.65),
  // a scrape; `X` the long stroke
  guiro: {
    X: [
      { kind: 'noise', attack: 0.03, decay: 0.16, gain: 0.03, filter: { type: 'bandpass', freq: 3200, q: 2.5 } },
      { kind: 'noise', at: 0.04, attack: 0.02, decay: 0.1, gain: 0.02, filter: { type: 'bandpass', freq: 4200, q: 2.5 } },
    ],
    x: [{ kind: 'noise', attack: 0.008, decay: 0.06, gain: 0.026, filter: { type: 'bandpass', freq: 3400, q: 2.5 } }],
  },
  // `x` the high drum (macho), `o` the low one (hembra), `X` an accented high
  bongo: {
    X: [
      { kind: 'tone', wave: 'sine', freq: 560, to: 520, glide: 0.05, attack: 0.001, decay: 0.12, gain: 0.08 },
      { kind: 'noise', attack: 0.001, decay: 0.015, gain: 0.03, filter: { type: 'bandpass', freq: 2500, q: 1.5 } },
    ],
    x: [{ kind: 'tone', wave: 'sine', freq: 560, to: 525, glide: 0.05, attack: 0.001, decay: 0.1, gain: 0.055 }],
    o: [{ kind: 'tone', wave: 'sine', freq: 400, to: 370, glide: 0.06, attack: 0.001, decay: 0.15, gain: 0.07 }],
  },
  // a jungle tom; `o` the floor tom
  tom: {
    ...accented([{ kind: 'tone', wave: 'sine', freq: 165, to: 118, glide: 0.18, attack: 0.002, decay: 0.38, gain: 0.13 }], 0.7),
    o: [{ kind: 'tone', wave: 'sine', freq: 118, to: 84, glide: 0.2, attack: 0.002, decay: 0.45, gain: 0.14 }],
  },
  // `x` the high timbale, `o` the low one, `r` a rim click
  timbale: {
    ...accented([
      { kind: 'tone', wave: 'triangle', freq: 740, to: 700, glide: 0.08, attack: 0.001, decay: 0.2, gain: 0.04 },
      { kind: 'noise', attack: 0.001, decay: 0.05, gain: 0.03, filter: { type: 'bandpass', freq: 2800, q: 1.2 } },
    ], 0.7),
    o: [
      { kind: 'tone', wave: 'triangle', freq: 520, to: 490, glide: 0.08, attack: 0.001, decay: 0.24, gain: 0.045 },
      { kind: 'noise', attack: 0.001, decay: 0.05, gain: 0.025, filter: { type: 'bandpass', freq: 2200, q: 1.2 } },
    ],
    r: [{ kind: 'tone', wave: 'triangle', freq: 1900, attack: 0.001, decay: 0.03, gain: 0.03 }],
  },
  // a foot on timber
  stomp: accented([
    { kind: 'tone', wave: 'sine', freq: 95, to: 45, glide: 0.08, attack: 0.002, decay: 0.2, gain: 0.18 },
    { kind: 'noise', attack: 0.001, decay: 0.05, gain: 0.04, filter: { type: 'lowpass', freq: 500 } },
  ], 0.75),
  // rain on the window: droplets left (`x`), right (`o`) and a brighter one in the middle (`X`)
  drip: {
    x: [{ kind: 'tone', wave: 'sine', freq: 1250, to: 2300, glide: 0.04, attack: 0.002, decay: 0.08, gain: 0.03, pan: -0.55 }],
    o: [{ kind: 'tone', wave: 'sine', freq: 1500, to: 2700, glide: 0.035, attack: 0.002, decay: 0.07, gain: 0.026, pan: 0.6 }],
    X: [{ kind: 'tone', wave: 'sine', freq: 1900, to: 3300, glide: 0.03, attack: 0.002, decay: 0.09, gain: 0.024 }],
  },
  // the campfire: pops left (`x`), right (`o`) and a double pop (`X`)
  crackle: {
    x: [{ kind: 'noise', attack: 0.001, decay: 0.012, gain: 0.05, filter: { type: 'highpass', freq: 2600 }, pan: -0.4 }],
    o: [{ kind: 'noise', attack: 0.001, decay: 0.01, gain: 0.045, filter: { type: 'highpass', freq: 3200 }, pan: 0.45 }],
    X: [
      { kind: 'noise', attack: 0.001, decay: 0.012, gain: 0.05, filter: { type: 'highpass', freq: 2400 }, pan: 0.1 },
      { kind: 'noise', at: 0.028, attack: 0.001, decay: 0.01, gain: 0.035, filter: { type: 'highpass', freq: 3000 }, pan: 0.2 },
    ],
  },
  // space-age blips: `x` high right, `o` low left, `X` a falling zap
  ping: {
    x: [{ kind: 'tone', wave: 'sine', freq: 2093, attack: 0.002, decay: 0.32, gain: 0.022, pan: 0.5, vibrato: { rate: 9, depth: 25 } }],
    o: [{ kind: 'tone', wave: 'sine', freq: 1568, attack: 0.002, decay: 0.32, gain: 0.022, pan: -0.5, vibrato: { rate: 9, depth: 25 } }],
    X: [{ kind: 'tone', wave: 'triangle', freq: 2800, to: 700, glide: 0.18, attack: 0.002, decay: 0.22, gain: 0.018 }],
  },
}

/** Mixing and timing knobs. */
export const MIX = {
  /** Low-pass filters on each part's bus (Hz), to keep the chiptune waves gentle. */
  leadLowpass: 3200,
  counterLowpass: 3000,
  compLowpass: 2000,
  bassLowpass: 1000,
  /** Stereo place of the counter and comp buses (-1 left to 1 right); lead, bass and drums sit in the middle. */
  counterPan: 0.3,
  compPan: -0.2,
  /** Vibrato on notes at least `minSteps` long: rate (Hz), depth (cents), onset delay (s). */
  vibrato: { rate: 5.2, depth: 9, minSteps: 4, delay: 0.18 },
  /** Small random drum timing (s) and level dips, so the loop breathes. */
  humanize: { time: 0.004, gain: 0.12 },
  /** Seconds to fade in from silence, and to crossfade when switching tracks. */
  fadeIn: 1.2,
  crossfade: 1.0,
  /** Seconds for the tension layer to swell or fade most of the way. */
  tensionGlide: 1.5,
  /** Scheduler: wake-up interval (ms) and how far ahead to schedule (s), visible and hidden tab. */
  interval: 25,
  lookahead: 0.12,
  hiddenLookahead: 1.5,
}

// ── Compiling pattern data ───────────────────────────────────────────────────

export type Part = 'lead' | 'counter' | 'comp' | 'bass' | 'tensionBass'

export interface NoteEvent {
  part: Part
  instrument: InstrumentName
  midis: number[]
  /** Written length in steps. */
  steps: number
  /** Level multiplier from the section's levels. */
  gain: number
  /** For gliding instruments: the note this one slides in from. */
  from?: number
}

export interface HitEvent {
  drum: DrumName
  hit: string
  tension: boolean
  /** Level multiplier from the section's levels. */
  gain: number
}

export interface CompiledSection {
  name: string
  /** First step of the section in the compiled loop. */
  start: number
  steps: number
}

export interface CompiledTrack {
  name: TrackId
  data: TrackData
  /** Seconds per step. */
  stepDur: number
  stepsPerBar: number
  /** Steps in one pass through the form. */
  loopSteps: number
  /** The step playback returns to after the last one (where `loopFrom`'s section begins). */
  loopStart: number
  sections: CompiledSection[]
  /** What starts on each step of the form. */
  steps: { notes: NoteEvent[]; hits: HitEvent[] }[]
}

const QUALITIES: Record<string, readonly number[]> = {
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '7': [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  mMaj7: [0, 3, 7, 11],
  '9': [0, 4, 7, 10, 14],
  maj9: [0, 4, 7, 11, 14],
  m9: [0, 3, 7, 10, 14],
  '7b9': [0, 4, 7, 10, 13],
  '7sus4': [0, 5, 7, 10],
  '': [0, 4, 7],
  m: [0, 3, 7],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  aug: [0, 4, 8],
  dim: [0, 3, 6],
  add9: [0, 4, 7, 14],
}

/** Bass degrees start in the octave from C2. */
const BASS_LOW = 36
/** Counter degrees start in the octave from C4, lead degrees from C5. */
const COUNTER_LOW = 60
const LEAD_LOW = 72
/** Comp voicings sit in the octave from G3. */
const COMP_LOW = 55

interface Chord {
  /** Pitch class 0 to 11. */
  root: number
  intervals: readonly number[]
  /** Pitch class of a slash chord's bass note (G/B), else the root. */
  bass: number
}

const pitchClass = (name: string) => noteToMidi(`${name}4`) % 12

export function parseChord(symbol: string): Chord {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(symbol)
  const intervals = m ? QUALITIES[m[2]] : undefined
  if (!m || !intervals) throw new Error(`Bad chord "${symbol}"`)
  const root = pitchClass(m[1])
  return { root, intervals, bass: m[3] ? pitchClass(m[3]) : root }
}

/** Rootless close voicing (3rd, 5th, 7th and any 9th) for seventh chords, plain triad otherwise, low to high. */
function voicing(chord: Chord): number[] {
  const tones = chord.intervals.length >= 4 ? chord.intervals.slice(1) : chord.intervals
  return tones
    .map((iv) => {
      let m = chord.root + iv
      while (m < COMP_LOW) m += 12
      while (m >= COMP_LOW + 12) m -= 12
      return m
    })
    .sort((a, b) => a - b)
}

const DEGREE = /^\^?(R|[2-9])('*|,*)$/

/** A chord degree token (see the notation above) as a MIDI note, counting up from `low`. */
function degreeNote(token: string, chord: Chord, low: number, slashBass: boolean): number {
  const m = DEGREE.exec(token)
  if (!m) throw new Error(`Bad degree "${token}"`)
  const iv = chord.intervals
  const offsets: Record<string, number | undefined> = { R: 0, '2': 2, '3': iv[1], '4': 5, '5': iv[2], '6': 9, '7': iv[3] ?? 10, '8': 12, '9': 14 }
  const off = offsets[m[1]]
  if (off === undefined) throw new Error(`Bad degree "${token}"`)
  const octave = m[2].startsWith("'") ? m[2].length : -m[2].length
  if (slashBass && m[1] === 'R') return low + ((chord.bass - low + 120) % 12) + 12 * octave
  return low + ((chord.root - low + 120) % 12) + off + 12 * octave
}

/** A lead or counter token: a note name, or else a chord degree. */
function melodicNote(token: string, chord: Chord, low: number): number {
  return /^[A-G][#b]?-?\d$/.test(token) ? noteToMidi(token) : degreeNote(token, chord, low, false)
}

/** Expands `T*n` shorthand into T and its holds (or n rests for `.*n`). */
function expand(token: string): string[] {
  const m = /^(.+)\*(\d+)$/.exec(token)
  if (!m) return [token]
  const n = Number(m[2])
  if (n < 1) throw new Error(`Bad length in "${token}"`)
  if (m[1] === '.' || m[1] === '-') return Array<string>(n).fill(m[1])
  return [m[1], ...Array<string>(n - 1).fill('-')]
}

/** Splits one bar into its step tokens: space-separated for melodic lanes, one char per step for drums. */
export function barTokens(bar: string, kind: 'notes' | 'drums'): string[] {
  return kind === 'drums' ? bar.replace(/\s+/g, '').split('') : bar.trim().split(/\s+/).flatMap(expand)
}

/** Flattens a lane into step tokens after checking its shape. Empty lanes return []. */
function laneTokens(label: string, bars: readonly string[], kind: 'notes' | 'drums', perBar: number, sectionBars: number): string[] {
  if (bars.length === 0) return []
  if (sectionBars % bars.length !== 0) throw new Error(`${label}: ${bars.length} bars don't divide the ${sectionBars}-bar section`)
  const tokens = bars.flatMap((bar, i) => {
    const t = barTokens(bar, kind)
    if (t.length !== perBar) throw new Error(`${label} bar ${i + 1} has ${t.length} steps, not ${perBar}`)
    return t
  })
  if (tokens[0] === '-') throw new Error(`${label} starts with a hold`)
  return tokens
}

const isWhole = (n: number) => n > 0 && Number.isInteger(n)

/** Turns pattern data into per-step events. Throws a descriptive error on any malformed section or lane. */
export function compileTrack(name: TrackId, data: TrackData = TRACKS[name]): CompiledTrack {
  const meter = data.meter ?? DEFAULT_METER
  if (!isWhole(meter.beats) || !isWhole(meter.steps)) throw new Error(`${name}: bad meter`)
  if (!(data.bpm > 0)) throw new Error(`${name}: bad tempo`)
  if (data.form.length === 0) throw new Error(`${name}: the form has no sections`)
  const loopFrom = data.loopFrom ?? 0
  if (!Number.isInteger(loopFrom) || loopFrom < 0 || loopFrom >= data.form.length) throw new Error(`${name}: loopFrom is outside the form`)
  const perBar = meter.beats * meter.steps

  // One chord per bar of the whole form, so anticipations (^) reach across section edges.
  const barChords: Chord[] = []
  let loopBar = 0
  data.form.forEach((sec, i) => {
    if (!isWhole(sec.bars)) throw new Error(`${name} ${sec.name}: bars must be a positive whole number`)
    if (sec.chords.length === 0 || sec.bars % sec.chords.length !== 0) {
      throw new Error(`${name} ${sec.name}: ${sec.chords.length} chords don't divide the ${sec.bars}-bar section`)
    }
    if (i === loopFrom) loopBar = barChords.length
    const chords = sec.chords.map(parseChord)
    for (let b = 0; b < sec.bars; b++) barChords.push(chords[b % chords.length])
  })
  const totalBars = barChords.length
  const nextBar = (bar: number) => (bar + 1 < totalBars ? bar + 1 : loopBar)
  const loopSteps = totalBars * perBar
  const steps: CompiledTrack['steps'] = Array.from({ length: loopSteps }, () => ({ notes: [], hits: [] }))
  const sections: CompiledSection[] = []

  let firstBar = 0
  for (const sec of data.form) {
    const label = `${name} ${sec.name}`
    const start = firstBar * perBar
    const secSteps = sec.bars * perBar
    const transpose = data.transpose + (sec.transpose ?? 0)
    const lv = sec.levels ?? {}
    const barOf = (s: number) => firstBar + Math.floor(s / perBar)
    const chordFor = (s: number, token: string) => barChords[token.startsWith('^') ? nextBar(barOf(s)) : barOf(s)]

    const addLane = (lane: string, bars: readonly string[], part: Part, instrument: InstrumentName, gain: number, resolve: (token: string, s: number) => number[]) => {
      const tokens = laneTokens(`${label} ${lane}`, bars, 'notes', perBar, sec.bars)
      if (tokens.length === 0) return
      const inst = INSTRUMENTS[instrument]
      if (!inst) throw new Error(`${label} ${lane}: no instrument "${instrument}"`)
      let prevEnd = Number.NEGATIVE_INFINITY
      let prevMidi: number | undefined
      for (let s = 0; s < secSteps; s++) {
        const token = tokens[s % tokens.length]
        if (token === '.' || token === '-') continue
        let len = 1
        while (s + len < secSteps && tokens[(s + len) % tokens.length] === '-') len++
        let midis: number[]
        try {
          midis = resolve(token, s).map((m) => m + transpose + (inst.shift ?? 0))
        } catch (err) {
          throw new Error(`${label} ${lane}: ${(err as Error).message}`)
        }
        const ev: NoteEvent = { part, instrument, midis, steps: len, gain }
        if (inst.glide && midis.length === 1 && prevMidi !== undefined && prevMidi !== midis[0] && s - prevEnd <= 1) ev.from = prevMidi
        steps[start + s].notes.push(ev)
        prevEnd = s + len
        prevMidi = midis.length === 1 ? midis[0] : undefined
      }
    }

    addLane('lead', sec.lead.bars, 'lead', sec.lead.instrument, lv.lead ?? 1, (token, s) => [melodicNote(token, chordFor(s, token), LEAD_LOW)])
    if (sec.counter) {
      addLane('counter', sec.counter.bars, 'counter', sec.counter.instrument, lv.counter ?? 1, (token, s) => [melodicNote(token, chordFor(s, token), COUNTER_LOW)])
    }
    addLane('comp', sec.comp, 'comp', sec.compWith ?? 'keys', lv.comp ?? 1, (token, s) => {
      const voices = voicing(chordFor(s, token))
      if (token === 'x') return voices
      const i = Number(token) - 1
      if (!Number.isInteger(i) || i < 0 || i >= voices.length) throw new Error(`bad comp token "${token}"`)
      return [voices[i]]
    })
    const bass = (token: string, s: number) => [degreeNote(token, chordFor(s, token), BASS_LOW, true)]
    addLane('bass', sec.bass, 'bass', sec.bassWith ?? 'bass', lv.bass ?? 1, bass)
    // Without a tension bass the usual one carries on at any tension (the menu, say, if tension lingers).
    addLane('tensionBass', sec.tensionBass.length ? sec.tensionBass : sec.bass, 'tensionBass', sec.bassWith ?? 'bass', lv.bass ?? 1, bass)

    const addDrums = (lanes: DrumLanes, tension: boolean) => {
      for (const [drum, bars] of Object.entries(lanes) as [DrumName, string[] | undefined][]) {
        if (!bars) continue
        if (!DRUMS[drum]) throw new Error(`${label}: no drum "${drum}"`)
        const tokens = laneTokens(`${label} ${drum}`, bars, 'drums', perBar, sec.bars)
        for (let s = 0; tokens.length && s < secSteps; s++) {
          const hit = tokens[s % tokens.length]
          if (hit === '.') continue
          if (!DRUMS[drum][hit]) throw new Error(`${label} ${drum}: no "${hit}" hit`)
          steps[start + s].hits.push({ drum, hit, tension, gain: lv.drums ?? 1 })
        }
      }
    }
    addDrums(sec.drums, false)
    addDrums(sec.tensionDrums, true)

    sections.push({ name: sec.name, start, steps: secSteps })
    firstBar += sec.bars
  }

  return { name, data, stepDur: 60 / data.bpm / meter.steps, stepsPerBar: perBar, loopSteps, loopStart: loopBar * perBar, sections, steps }
}

/** Seconds for one pass through a track's form. */
export function formSeconds(data: TrackData): number {
  const bars = data.form.reduce((n, s) => n + s.bars, 0)
  return (bars * stepsPerBar(data) * 60) / data.bpm / (data.meter ?? DEFAULT_METER).steps
}

// ── Shared by the player and the offline renderer ────────────────────────────

/** The step after `step`, wrapping from the end of the form back to its loop point. */
export function nextStep(track: CompiledTrack, step: number): number {
  return step + 1 < track.loopSteps ? step + 1 : track.loopStart
}

/** Seconds after the step's grid time that it actually lands (the swing on odd steps). */
export function swingOffset(track: CompiledTrack, step: number): number {
  return step % 2 === 1 ? track.data.swing * track.stepDur : 0
}

/** The envelope for a note: held for its written length (times the gate), then released. */
export function noteEnv(inst: Instrument, steps: number, stepDur: number): Env {
  const dur = steps * stepDur * inst.gate
  return { attack: inst.attack, decay: inst.decay, sustain: inst.sustain, hold: Math.max(0, dur - inst.attack - inst.decay), release: inst.release }
}

/** Vibrato depth in cents for a note of this length, or 0. */
export function vibratoDepth(inst: Instrument, steps: number): number {
  if (!inst.vibrato || steps < MIX.vibrato.minSteps) return 0
  return inst.vibrato === true ? MIX.vibrato.depth : inst.vibrato
}

// ── The player ───────────────────────────────────────────────────────────────

function lookahead(): number {
  return typeof document !== 'undefined' && document.hidden ? MIX.hiddenLookahead : MIX.lookahead
}

function lowpass(ctx: AudioContext, freq: number): BiquadFilterNode {
  const f = ctx.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = freq
  return f
}

function gainNode(ctx: AudioContext, value: number): GainNode {
  const g = ctx.createGain()
  g.gain.value = value
  return g
}

/**
 * One playing track and its little mixer:
 *
 *   lead → low-pass ─────────────────────────┐
 *   counter → low-pass → pan ────────────────┤
 *   comp → low-pass → pan ───────────────────┤
 *   bass (1 - tension) ─┐                    ├─ out (fades) → music channel
 *   tension bass (t) ───┴─ low-pass ─────────┤
 *   drums ───────────────────────────────────┤
 *   tension drums (t) ───────────────────────┘
 */
class Player {
  private readonly out: GainNode
  private readonly buses: Record<Part, GainNode>
  private readonly drums: GainNode
  private readonly tensionDrums: GainNode
  private readonly lfo: OscillatorNode
  private readonly owned: AudioNode[] = []
  private timer: ReturnType<typeof setInterval> | null = null
  private step = 0
  private nextTime = 0
  /** Until this context time both bass parts and the tension drums keep playing while gains glide. */
  private fadingUntil = 0
  private disposed = false

  constructor(
    private readonly ctx: AudioContext,
    dest: AudioNode,
    readonly track: CompiledTrack,
    private tension: number,
  ) {
    const lv = track.data.levels
    this.out = gainNode(ctx, 0)
    this.out.connect(dest)
    const leadFilter = lowpass(ctx, MIX.leadLowpass)
    const counterFilter = lowpass(ctx, MIX.counterLowpass)
    const compFilter = lowpass(ctx, MIX.compLowpass)
    const bassFilter = lowpass(ctx, MIX.bassLowpass)
    this.buses = {
      lead: gainNode(ctx, lv.lead),
      counter: gainNode(ctx, lv.counter),
      comp: gainNode(ctx, lv.comp),
      bass: gainNode(ctx, lv.bass * (1 - tension)),
      tensionBass: gainNode(ctx, lv.bass * tension),
    }
    this.drums = gainNode(ctx, lv.drums)
    this.tensionDrums = gainNode(ctx, lv.drums * tension)
    const panned = (node: AudioNode, pan: number): AudioNode => {
      if (typeof ctx.createStereoPanner !== 'function') return node
      const p = ctx.createStereoPanner()
      p.pan.value = pan
      node.connect(p)
      this.owned.push(p)
      return p
    }
    this.buses.lead.connect(leadFilter).connect(this.out)
    panned(this.buses.counter.connect(counterFilter), MIX.counterPan).connect(this.out)
    panned(this.buses.comp.connect(compFilter), MIX.compPan).connect(this.out)
    this.buses.bass.connect(bassFilter)
    this.buses.tensionBass.connect(bassFilter)
    bassFilter.connect(this.out)
    this.drums.connect(this.out)
    this.tensionDrums.connect(this.out)
    this.lfo = ctx.createOscillator()
    this.lfo.frequency.value = MIX.vibrato.rate
    this.owned.push(leadFilter, counterFilter, compFilter, bassFilter, ...Object.values(this.buses), this.drums, this.tensionDrums, this.lfo)
  }

  start(fade: number): void {
    const now = this.ctx.currentTime
    this.out.gain.setValueAtTime(0, now)
    this.out.gain.setTargetAtTime(1, now, Math.max(0.01, fade / 3))
    this.lfo.start(now)
    this.nextTime = now + 0.06
    this.timer = setInterval(this.tick, MIX.interval)
    this.tick()
  }

  setTension(t: number): void {
    if (t === this.tension) return
    this.tension = t
    const now = this.ctx.currentTime
    const tc = MIX.tensionGlide / 3
    const lv = this.track.data.levels
    this.fadingUntil = now + MIX.tensionGlide * 1.5
    const glide = (g: GainNode, v: number) => {
      g.gain.cancelScheduledValues(now)
      g.gain.setTargetAtTime(v, now, tc)
    }
    glide(this.buses.bass, lv.bass * (1 - t))
    glide(this.buses.tensionBass, lv.bass * t)
    glide(this.tensionDrums, lv.drums * t)
  }

  /** Fades out over `fade` seconds, then frees everything. */
  stop(fade: number): void {
    if (this.disposed) return
    const now = this.ctx.currentTime
    this.out.gain.cancelScheduledValues(now)
    this.out.gain.setTargetAtTime(0, now, Math.max(0.003, fade / 5))
    setTimeout(() => this.dispose(), (fade * 1.5 + 0.1) * 1000)
  }

  private dispose(): void {
    if (this.disposed) return
    this.disposed = true
    if (this.timer !== null) clearInterval(this.timer)
    this.timer = null
    try {
      this.lfo.stop()
    } catch {
      // never started
    }
    this.out.disconnect()
    for (const n of this.owned) n.disconnect()
  }

  private readonly tick = (): void => {
    if (this.disposed) return
    const now = this.ctx.currentTime
    const { stepDur } = this.track
    // Fell behind (a throttled background tab, a sleeping laptop): skip ahead, don't burst.
    if (this.nextTime < now - 0.05) {
      const missed = Math.ceil((now - this.nextTime) / stepDur)
      for (let i = 0; i < missed; i++) this.step = nextStep(this.track, this.step)
      this.nextTime += missed * stepDur
    }
    const horizon = now + lookahead()
    while (this.nextTime < horizon) {
      this.scheduleStep(this.step, this.nextTime)
      this.step = nextStep(this.track, this.step)
      this.nextTime += stepDur
    }
  }

  private scheduleStep(step: number, time: number): void {
    if (!isAudible('music')) return // muted or volume 0: keep the clock, skip the notes
    const t = Math.max(this.ctx.currentTime, time + swingOffset(this.track, step))
    const fading = t < this.fadingUntil
    const wantTension = this.tension > 0.01 || fading
    const wantBase = this.tension < 0.99 || fading
    const { notes, hits } = this.track.steps[step]
    for (const n of notes) {
      if (n.part === 'tensionBass' && !wantTension) continue
      if (n.part === 'bass' && !wantBase) continue
      this.playNote(n, t)
    }
    for (const h of hits) {
      if (h.tension && !wantTension) continue
      this.playHit(h, t)
    }
  }

  private playNote(ev: NoteEvent, t: number): void {
    const { ctx } = this
    const inst = INSTRUMENTS[ev.instrument]
    const env = noteEnv(inst, ev.steps, this.track.stepDur)
    const vibrato = vibratoDepth(inst, ev.steps)
    for (const midi of ev.midis) {
      const osc = ctx.createOscillator()
      setWave(ctx, osc, inst.wave)
      if (ev.from !== undefined && inst.glide) {
        osc.frequency.setValueAtTime(midiToHz(ev.from), t)
        osc.frequency.exponentialRampToValueAtTime(midiToHz(midi), t + inst.glide)
      } else {
        osc.frequency.setValueAtTime(midiToHz(midi), t)
      }
      const amp = ctx.createGain()
      amp.gain.value = 0
      osc.connect(amp).connect(this.buses[ev.part])
      const end = applyEnv(amp.gain, t, inst.gain * ev.gain, env)
      let depth: GainNode | null = null
      if (vibrato > 0) {
        // shared LFO → this note's depth (eases in after a moment) → its detune
        depth = ctx.createGain()
        depth.gain.setValueAtTime(0, t)
        depth.gain.linearRampToValueAtTime(vibrato, t + MIX.vibrato.delay)
        this.lfo.connect(depth).connect(osc.detune)
      }
      osc.onended = () => {
        if (depth) {
          try {
            this.lfo.disconnect(depth)
          } catch {
            // already gone with the player
          }
          depth.disconnect()
        }
        osc.disconnect()
        amp.disconnect()
      }
      osc.start(t)
      osc.stop(end + 0.02)
    }
  }

  private playHit(h: HitEvent, t: number): void {
    const layers = DRUMS[h.drum][h.hit]
    const dest = h.tension ? this.tensionDrums : this.drums
    const when = Math.max(this.ctx.currentTime, t + (Math.random() * 2 - 1) * MIX.humanize.time)
    const level = (1 - Math.random() * MIX.humanize.gain) * h.gain
    for (const layer of layers) playLayer(this.ctx, dest, { ...layer, gain: layer.gain * level }, when)
  }
}

// ── Choosing tracks ──────────────────────────────────────────────────────────

/** The music setting: follow the venue ('auto'), or always play one track. */
export type MusicChoice = 'auto' | TrackId

export function isTrackId(v: unknown): v is TrackId {
  return typeof v === 'string' && (TRACK_IDS as readonly string[]).includes(v)
}

/** Every choice for a music picker, 'auto' first, with display names. */
export const MUSIC_CHOICES: readonly { id: MusicChoice; title: string }[] = [
  { id: 'auto', title: 'Follow the venue' },
  ...TRACK_IDS.map((id) => ({ id, title: TRACKS[id].title })),
]

/** A venue's two tracks. Unknown venues get the Home Game's. */
export function venueTracks(venue: string): readonly [TrackId, TrackId] {
  return (MUSIC_VENUES as readonly string[]).includes(venue) ? VENUE_TRACKS[venue as MusicVenue] : VENUE_TRACKS['home-game']
}

/**
 * The track to play at the table. A picked track always wins. 'auto' (or anything unrecognised,
 * such as an old saved setting) follows the venue, alternating its two tracks game by game:
 * pass the game's number in the night, or a random whole number for a random pick.
 */
export function chooseTrack(choice: MusicChoice | string | undefined, venue: string, game = 0): TrackId {
  if (isTrackId(choice)) return choice
  const pair = venueTracks(venue)
  const n = Number.isFinite(game) ? Math.abs(Math.trunc(game)) : 0
  return pair[n % 2]
}

/** Seconds for one pass through a track (before it loops). */
export function trackSeconds(id: TrackId): number {
  return formSeconds(TRACKS[id])
}

// ── Public API ───────────────────────────────────────────────────────────────

let player: Player | null = null
let pending: TrackId | null = null
let tension = 0
let listening = false
const compiled = new Map<TrackId, CompiledTrack>()

function compiledTrack(name: TrackId): CompiledTrack {
  let c = compiled.get(name)
  if (!c) compiled.set(name, (c = compileTrack(name)))
  return c
}

/**
 * Starts a track (crossfading from whatever is playing). If audio isn't unlocked yet, it starts as
 * soon as it is. Asking for the track that's already playing does nothing, and so does an unknown
 * name. 'table' plays TABLE_TRACK.
 */
export function startMusic(name: TrackName): void {
  const id = name === 'table' ? TABLE_TRACK : name
  if (!isTrackId(id)) return
  const out = getMusicOutput()
  if (!out) {
    pending = id
    if (!listening) {
      listening = true
      onAudioReady(() => {
        if (pending) startMusic(pending)
      })
    }
    return
  }
  pending = null
  if (player?.track.name === id) return
  const fade = player ? MIX.crossfade : MIX.fadeIn
  player?.stop(MIX.crossfade)
  player = new Player(out.ctx, out.dest, compiledTrack(id), tension)
  player.start(fade)
}

/** 0 is calm; 1 brings in the full tension layer (busier percussion and bass). Glides smoothly. */
export function setTension(level: number): void {
  tension = Number.isFinite(level) ? clamp(level, 0, 1) : 0
  player?.setTension(tension)
}

/** Fades the music out over `fadeMs` milliseconds (default 1000) and stops it. */
export function stopMusic(fadeMs = 1000): void {
  pending = null
  player?.stop(Math.max(0, fadeMs) / 1000)
  player = null
}

/** The track playing (or waiting to start), if any. */
export function currentMusic(): TrackId | null {
  return player?.track.name ?? pending
}
