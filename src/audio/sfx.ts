/**
 * Sound effects: crisp, tactile, never loud. Every sound is a list of synth layers (see synth.ts)
 * built from the small tables below, so tuning one means changing numbers, not code.
 *
 * The building blocks:
 * - **clack**: a tile meeting a tile or the table. A band-passed noise click, a tiny pitched ring,
 *   and (for firm placements) a low thump of the table.
 * - **clink**: struck glass or ice: a few inharmonic sine partials with their own decays.
 *   The mojito touch is a faint ice clink layered on some actions (`ice` in a definition).
 * - **melody**: short note rows for the fanfares and chirps.
 * - Generators (shuffle, wallRise, dice) that lay out many small hits from a parameter table and can
 *   stretch to a requested duration, so they line up with the table animation.
 *
 * Levels: layer gains are linear peaks into the effects channel. Most sounds peak around 0.2 to 0.4,
 * which sits far below clipping after the channel volume and master gain.
 */

import { duck, getOutput } from './engine'
import { cents, clamp, hz, pick, playLayer, rand, type FilterSpec, type Layer, type Wave } from './synth'

export type SfxName =
  // tiles and play
  | 'select'
  | 'deselect'
  | 'discard'
  | 'pick'
  | 'pass'
  | 'receive'
  // calls
  | 'call'
  | 'expose'
  | 'jokerSwap'
  | 'mahjongg'
  // end of game
  | 'wallGame'
  | 'deadHand'
  // the automatic table
  | 'shuffle'
  | 'wallRise'
  | 'dice'
  // interface
  | 'glassClink'
  | 'uiTap'
  | 'uiBack'
  | 'tick'
  | 'toast'
  // characters and rewards
  | 'whine'
  | 'bark'
  | 'unlock'
  // finales
  | 'sadTrombone'
  | 'pour'
  | 'wind'

export interface SfxOptions {
  /** Pitch multiplier: 1 as designed, 2 an octave up. A rising `tick` countdown, say. */
  pitch?: number
  /** Random pitch spread in cents (±), replacing the sound's own default; 0 for none. */
  vary?: number
  /** Extra volume scale, 0 to 1. */
  volume?: number
  /** Stereo position, -1 (left) to 1 (right), e.g. toward the seat that acted. */
  pan?: number
  /** Seconds from now before the sound starts. */
  delay?: number
  /** Target length in seconds for the timed table sounds (shuffle, wallRise, dice). */
  duration?: number
}

interface SfxDef {
  /** Overall level multiplier. */
  gain: number
  /** Default random pitch spread in cents, so repeats never sound identical. */
  vary: number
  /** Chance (0 to 1) of a faint ice clink on top: the mojito touch. */
  ice?: number
  /** When the ice clink lands (seconds). */
  iceAt?: number
  /** Duck the music to this level while the sound plays (fanfares). */
  duck?: number
  /** Fixed layers, or a builder for sounds with randomness or a stretchable duration. */
  layers: readonly Layer[] | ((duration?: number) => Layer[])
}

// ── Building blocks ──────────────────────────────────────────────────────────

interface ClackSpec {
  at?: number
  /** Centre (Hz) of the band-passed noise click. */
  click: number
  /** Click resonance (default 1.3); higher is more pitched. */
  q?: number
  /** Seconds for the click to die away. */
  snap: number
  /** The tile's tiny pitched resonance (Hz). */
  ring: number
  ringDecay: number
  /** Ring level relative to the click (default 0.45). */
  ringGain?: number
  /** Table thump (Hz); absent for a light tap. */
  body?: number
  /** Thump level relative to the click (default 0.6). */
  bodyGain?: number
  gain: number
}

function clack(c: ClackSpec): Layer[] {
  const at = c.at ?? 0
  const layers: Layer[] = [
    { kind: 'noise', at, attack: 0.001, decay: c.snap, gain: c.gain, filter: { type: 'bandpass', freq: c.click, q: c.q ?? 1.3 } },
    { kind: 'tone', wave: 'sine', freq: c.ring, at, attack: 0.001, decay: c.ringDecay, gain: c.gain * (c.ringGain ?? 0.45) },
  ]
  if (c.body) {
    layers.push({
      kind: 'tone',
      wave: 'sine',
      freq: c.body,
      to: c.body * 0.62,
      glide: 0.06,
      at,
      attack: 0.002,
      decay: 0.09,
      gain: c.gain * (c.bodyGain ?? 0.6),
    })
  }
  return layers
}

/** [frequency ratio, relative level, decay seconds] for one partial of struck glass or ice. */
type Overtone = readonly [ratio: number, level: number, decay: number]

interface ClinkSpec {
  at?: number
  /** Lowest partial (Hz). */
  freq: number
  partials: readonly Overtone[]
  /** Level of the tiny contact tick (high-passed noise), relative. */
  tick?: number
  gain: number
}

function clink(c: ClinkSpec): Layer[] {
  const at = c.at ?? 0
  const layers: Layer[] = c.partials.map(([ratio, level, decay]) => ({
    kind: 'tone' as const,
    wave: 'sine' as const,
    freq: c.freq * ratio,
    at,
    attack: 0.001,
    decay,
    gain: c.gain * level,
  }))
  if (c.tick) {
    layers.push({ kind: 'noise', at, attack: 0.001, decay: 0.012, gain: c.gain * c.tick, filter: { type: 'highpass', freq: 5000 } })
  }
  return layers
}

/** Ice cube against glass: small, bright and inharmonic. Pitch wanders a little each time. */
const ICE: ClinkSpec = {
  freq: 2950,
  partials: [
    [1, 1, 0.22],
    [1.48, 0.6, 0.16],
    [2.31, 0.35, 0.1],
    [3.1, 0.2, 0.07],
  ],
  tick: 0.5,
  gain: 0.045,
}
const ICE_WANDER = [0.92, 1.08] as const

function ice(at = 0, level = 1): Layer[] {
  return clink({ ...ICE, at, freq: ICE.freq * rand(ICE_WANDER[0], ICE_WANDER[1]), gain: ICE.gain * level })
}

/** A tumbler: the partial ratios of a free bar (1, 2.756, 5.404) ring long and sweet. */
const GLASS: ClinkSpec = {
  freq: 1870,
  partials: [
    [1, 1, 1.6],
    [2.756, 0.4, 0.9],
    [5.404, 0.14, 0.45],
  ],
  tick: 0.35,
  gain: 0.075,
}
/** The second glass in a toast: a minor third up, a hair later, a little softer. */
const TOAST_PARTNER = { ratio: 1.19, delay: 0.004, level: 0.7 }

function glasses(at = 0, level = 1): Layer[] {
  return [
    ...clink({ ...GLASS, at, gain: GLASS.gain * level }),
    ...clink({
      ...GLASS,
      at: at + TOAST_PARTNER.delay,
      freq: GLASS.freq * TOAST_PARTNER.ratio,
      gain: GLASS.gain * level * TOAST_PARTNER.level,
    }),
  ]
}

/** [start seconds, note, length seconds, optional note to glide down/up to]. */
type NoteRow = readonly [at: number, note: string, dur: number, glideTo?: string]

interface Voice {
  wave: Wave
  gain: number
  attack: number
  decay: number
  /** 0 for plucked notes; above 0 holds the note for its full length. */
  sustain: number
  release: number
  filter?: FilterSpec
}

function melody(rows: readonly NoteRow[], v: Voice, at0 = 0): Layer[] {
  return rows.map(([at, note, dur, glideTo]) => ({
    kind: 'tone' as const,
    wave: v.wave,
    freq: hz(note),
    to: glideTo ? hz(glideTo) : undefined,
    glide: dur,
    at: at0 + at,
    attack: v.attack,
    decay: v.decay,
    sustain: v.sustain,
    hold: Math.max(0, dur - v.attack - v.decay),
    release: v.release,
    gain: v.gain,
    filter: v.filter,
  }))
}

// ── Voices for the little tunes ──────────────────────────────────────────────

/** Two-note triangle chirp for calls. */
const CHIRP: Voice = { wave: 'triangle', gain: 0.085, attack: 0.004, decay: 0.05, sustain: 0.5, release: 0.08 }
/** Tiny pulse blips for the joker swap. */
const BLIP: Voice = { wave: 'pulse25', gain: 0.04, attack: 0.003, decay: 0.04, sustain: 0.4, release: 0.04, filter: { type: 'lowpass', freq: 4500 } }
const FANFARE_LEAD: Voice = { wave: 'pulse25', gain: 0.07, attack: 0.005, decay: 0.08, sustain: 0.65, release: 0.12, filter: { type: 'lowpass', freq: 3800 } }
const FANFARE_HARMONY: Voice = { wave: 'triangle', gain: 0.08, attack: 0.006, decay: 0.08, sustain: 0.6, release: 0.14 }
const FANFARE_BASS: Voice = { wave: 'triangle', gain: 0.12, attack: 0.008, decay: 0.1, sustain: 0.6, release: 0.14 }
const SPARKLE: Voice = { wave: 'sine', gain: 0.03, attack: 0.002, decay: 0.22, sustain: 0, release: 0.05 }
const SIGH_LEAD: Voice = { wave: 'triangle', gain: 0.1, attack: 0.01, decay: 0.1, sustain: 0.7, release: 0.25, filter: { type: 'lowpass', freq: 2200 } }
const SIGH_UNDER: Voice = { ...SIGH_LEAD, gain: 0.065 }
const UNLOCK_ARP: Voice = { wave: 'pulse25', gain: 0.065, attack: 0.003, decay: 0.12, sustain: 0, release: 0.05, filter: { type: 'lowpass', freq: 5000 } }

// ── Tunes and sequences ──────────────────────────────────────────────────────

/** Mah Jongg! A quick "ta-da-da-DAAA, da-DAAA" in C, then a toast and a sparkle. */
const FANFARE = {
  lead: [
    [0, 'G5', 0.08],
    [0.09, 'C6', 0.08],
    [0.18, 'E6', 0.08],
    [0.27, 'G6', 0.2],
    [0.5, 'E6', 0.08],
    [0.59, 'G6', 0.6],
  ],
  harmony: [
    [0.27, 'C6', 0.2],
    [0.5, 'C6', 0.08],
    [0.59, 'E6', 0.6],
  ],
  bass: [
    [0, 'C4', 0.24],
    [0.27, 'G3', 0.2],
    [0.59, 'C4', 0.6],
  ],
  sparkle: [
    [0.78, 'C7', 0.06],
    [0.83, 'E7', 0.06],
    [0.88, 'G7', 0.06],
    [0.93, 'C8', 0.2],
  ],
  glassAt: 0.6,
} satisfies Record<string, readonly NoteRow[] | number>

/** Wall game: a soft, deflating cadence; the last chord sags a semitone, plus a little sigh of air. */
const WALL_GAME = {
  lead: [
    [0, 'E5', 0.16],
    [0.2, 'D5', 0.16],
    [0.42, 'B4', 0.7, 'A#4'],
  ],
  under: [
    [0, 'G4', 0.16],
    [0.2, 'F4', 0.16],
    [0.42, 'D4', 0.7, 'C#4'],
  ],
} satisfies Record<string, readonly NoteRow[]>

/** New character or tile set: a bright arpeggio, a toast, and random twinkles. */
const UNLOCK = {
  arpeggio: [
    [0, 'C6', 0.07],
    [0.06, 'E6', 0.07],
    [0.12, 'G6', 0.07],
    [0.18, 'C7', 0.07],
    [0.24, 'E7', 0.3],
  ] as readonly NoteRow[],
  twinkleNotes: ['C7', 'D7', 'E7', 'G7', 'A7', 'C8'],
  twinkles: 7,
  twinkleStart: 0.3,
  twinkleGap: 0.085,
  glassAt: 0.3,
}

/** Cocktail shaker: alternating strokes, each a swish plus ice cubes hitting the tin as it turns. */
const SHAKER = {
  /** Natural length (s); `duration` stretches the number of strokes. */
  length: 1.4,
  /** Seconds per stroke (one way). */
  stroke: 0.14,
  /** Strokes to fade in and out over. */
  fade: 2,
  /** The return stroke is a little lighter. */
  backStroke: 0.7,
  swish: { freq: 4800, q: 0.9, attack: 0.03, decay: 0.16, gain: 0.07 },
  /** Ice hits: narrow band-passed noise reads as little pitched ticks. */
  cubes: { lo: 2600, hi: 6400, q: 8, decay: 0.03, gain: 0.3, min: 3, max: 5, spread: 0.04 },
  /** A faint ring of the tin at the end of each stroke. */
  tin: { lo: 4200, hi: 5600, decay: 0.06, gain: 0.012 },
}

/** The walls rising: a motor hum under four quick cascades of clacks, then a lock-in thump. */
const WALL_RISE = {
  /** Natural length (s); `duration` stretches everything. */
  length: 1.5,
  walls: 4,
  perWall: 6,
  clackGap: 0.034,
  /** Seconds kept at the end for the lock-in thump. */
  lockRoom: 0.25,
  /** Each clack rings a touch higher than the last; each wall starts a step higher. */
  ring: 1850,
  ringStep: 1.035,
  clickBase: 2600,
  clickStep: 80,
  clackGain: 0.12,
  hum: { wave: 'soft' as Wave, freq: 98, gain: 0.05, noise: 0.04, lowpass: 450 },
  lock: { click: 2400, ring: 1700, body: 130, gain: 0.28 },
}

/** Dice tumbling under a glass dome: a press, two dice bouncing faster and softer, the dome ringing. */
const DICE = {
  /** Natural length (s); `duration` stretches the timing. */
  length: 0.65,
  press: { body: 260, noise: 1200, gain: 0.22 },
  dome: { freq: 1150, partials: [[1, 1, 0.5], [2.76, 0.3, 0.25]] as readonly Overtone[], gain: 0.03, every: 3 },
  dice: 2,
  bounces: 7,
  start: 0.06,
  stagger: 0.025,
  firstGap: 0.13,
  gapRatio: 0.82,
  gainRatio: 0.8,
  click: [3600, 4800] as const,
  ring: [3000, 3900] as const,
  gain: 0.2,
}

function shuffleLayers(duration = SHAKER.length): Layer[] {
  const s = SHAKER
  const strokes = Math.max(3, Math.round(duration / s.stroke))
  const layers: Layer[] = []
  for (let i = 0; i < strokes; i++) {
    const t = i * s.stroke
    const swell = Math.min(1, (i + 1) / s.fade, (strokes - i) / s.fade)
    const force = (i % 2 === 0 ? 1 : s.backStroke) * swell
    layers.push({
      kind: 'noise',
      at: t,
      attack: s.swish.attack,
      decay: s.swish.decay,
      gain: s.swish.gain * force,
      filter: { type: 'bandpass', freq: s.swish.freq * (i % 2 === 0 ? 1 : 0.85), q: s.swish.q },
    })
    const cubes = s.cubes.min + Math.floor(Math.random() * (s.cubes.max - s.cubes.min + 1))
    for (let k = 0; k < cubes; k++) {
      layers.push({
        kind: 'noise',
        at: t + s.stroke * 0.55 + rand(0, s.cubes.spread),
        attack: 0.001,
        decay: s.cubes.decay,
        gain: s.cubes.gain * force * rand(0.5, 1),
        filter: { type: 'bandpass', freq: rand(s.cubes.lo, s.cubes.hi), q: s.cubes.q },
      })
    }
    layers.push({ kind: 'tone', wave: 'sine', freq: rand(s.tin.lo, s.tin.hi), at: t + s.stroke * 0.6, attack: 0.001, decay: s.tin.decay, gain: s.tin.gain * force })
  }
  return layers
}

function wallRiseLayers(duration = WALL_RISE.length): Layer[] {
  const w = WALL_RISE
  const scale = clamp(duration / w.length, 0.3, 4)
  const total = w.length * scale
  const wallGap = (total - w.lockRoom * scale) / w.walls
  const layers: Layer[] = []
  const humEnv = { attack: 0.25 * scale, decay: 0.05, sustain: 1, hold: Math.max(0, total - 0.6 * scale), release: 0.3 * scale }
  layers.push({ kind: 'tone', wave: w.hum.wave, freq: w.hum.freq, gain: w.hum.gain, filter: { type: 'lowpass', freq: w.hum.lowpass }, ...humEnv })
  layers.push({ kind: 'noise', gain: w.hum.noise, filter: { type: 'lowpass', freq: w.hum.lowpass * 0.8 }, ...humEnv })
  for (let wall = 0; wall < w.walls; wall++) {
    for (let k = 0; k < w.perWall; k++) {
      layers.push(
        ...clack({
          at: 0.1 * scale + wall * wallGap + k * w.clackGap * scale,
          click: w.clickBase + k * w.clickStep,
          snap: 0.02,
          ring: w.ring * Math.pow(w.ringStep, k + wall),
          ringDecay: 0.035,
          gain: w.clackGain * rand(0.8, 1.1),
        }),
      )
    }
  }
  layers.push(...clack({ at: total - w.lockRoom * scale * 0.6, click: w.lock.click, snap: 0.04, ring: w.lock.ring, ringDecay: 0.06, body: w.lock.body, bodyGain: 0.8, gain: w.lock.gain }))
  return layers
}

function diceLayers(duration = DICE.length): Layer[] {
  const d = DICE
  const scale = clamp(duration / d.length, 0.3, 4)
  const layers: Layer[] = [
    { kind: 'tone', wave: 'sine', freq: d.press.body, to: d.press.body * 0.62, glide: 0.06, attack: 0.002, decay: 0.08, gain: d.press.gain },
    { kind: 'noise', attack: 0.001, decay: 0.03, gain: d.press.gain * 0.45, filter: { type: 'bandpass', freq: d.press.noise, q: 1.2 } },
    ...clink({ at: 0.01, freq: d.dome.freq, partials: d.dome.partials, gain: d.dome.gain * 1.4 }),
  ]
  for (let die = 0; die < d.dice; die++) {
    let t = d.start + die * d.stagger
    let gap = d.firstGap * rand(0.85, 1.15)
    let gain = d.gain * rand(0.85, 1)
    for (let b = 0; b < d.bounces; b++) {
      layers.push(...clack({ at: t * scale, click: rand(d.click[0], d.click[1]), q: 2, snap: 0.018, ring: rand(d.ring[0], d.ring[1]), ringDecay: 0.03, ringGain: 0.6, gain }))
      if (b % d.dome.every === 0) {
        layers.push(...clink({ at: t * scale, freq: d.dome.freq * rand(0.98, 1.02), partials: d.dome.partials, gain: d.dome.gain * (gain / d.gain) }))
      }
      t += gap
      gap *= d.gapRatio
      gain *= d.gainRatio
    }
  }
  return layers
}

function unlockLayers(): Layer[] {
  const u = UNLOCK
  const twinkles: NoteRow[] = []
  for (let i = 0; i < u.twinkles; i++) {
    twinkles.push([u.twinkleStart + i * u.twinkleGap + rand(-0.02, 0.02), pick(u.twinkleNotes), 0.05])
  }
  return [
    ...melody(u.arpeggio, UNLOCK_ARP),
    ...melody(twinkles, SPARKLE),
    { kind: 'noise', at: 0.05, attack: 0.3, decay: 0.7, gain: 0.025, filter: { type: 'highpass', freq: 7000 } },
    ...glasses(u.glassAt, 0.6),
  ]
}

function knock(at: number): Layer[] {
  return [
    { kind: 'noise', at, attack: 0.001, decay: 0.05, gain: 0.3, filter: { type: 'lowpass', freq: 800 } },
    { kind: 'tone', wave: 'sine', freq: 160, to: 100, glide: 0.06, at, attack: 0.002, decay: 0.12, gain: 0.24 },
  ]
}

/** Someone else won: wah, wah, wah, waaah (a muted pixel trombone). */
const TROMBONE: Voice = { wave: 'sawtooth', gain: 0.05, attack: 0.03, decay: 0.08, sustain: 0.75, release: 0.18, filter: { type: 'lowpass', freq: 1300, q: 1.2 } }
const SAD_TROMBONE: readonly NoteRow[] = [
  [0, 'G4', 0.32, 'F#4'],
  [0.38, 'F#4', 0.32, 'F4'],
  [0.76, 'F4', 0.32, 'E4'],
  [1.14, 'E4', 1.1, 'C#4'],
]

// ── The sounds ───────────────────────────────────────────────────────────────

export const SFX: Record<SfxName, SfxDef> = {
  // Finales
  sadTrombone: {
    gain: 1,
    vary: 0,
    duck: 0.4,
    layers: [...melody(SAD_TROMBONE, TROMBONE), ...melody(SAD_TROMBONE.map(([a, n, d, g]) => [a + 0.01, n, d, g] as const), { ...TROMBONE, wave: 'square', gain: 0.018 })],
  },
  pour: {
    gain: 1,
    vary: 30,
    layers: [
      // the pour: a gurgle that rises as the glass fills
      { kind: 'noise', at: 0, attack: 0.08, decay: 1.3, gain: 0.07, filter: { type: 'bandpass', freq: 500, to: 1900, sweep: 1.3, q: 3 } },
      { kind: 'noise', at: 0.05, attack: 0.1, decay: 1.1, gain: 0.03, filter: { type: 'lowpass', freq: 900 } },
      // ice plops in
      ...ice(1.25, 1),
      ...ice(1.42, 0.8),
      { kind: 'tone', wave: 'sine', freq: 880, to: 520, glide: 0.08, at: 1.3, attack: 0.002, decay: 0.12, gain: 0.05 },
    ],
  },
  wind: {
    gain: 1,
    vary: 40,
    layers: [
      { kind: 'noise', at: 0, attack: 0.6, decay: 2.2, gain: 0.06, filter: { type: 'bandpass', freq: 400, to: 1100, sweep: 1.4, q: 2 } },
      { kind: 'noise', at: 0.9, attack: 0.5, decay: 1.6, gain: 0.04, filter: { type: 'bandpass', freq: 900, to: 300, sweep: 1.5, q: 2 } },
    ],
  },
  // Tiles and play
  select: {
    gain: 1,
    vary: 45,
    layers: [
      ...clack({ click: 3400, q: 1.6, snap: 0.025, ring: 2350, ringDecay: 0.05, gain: 0.3 }),
      { kind: 'tone', wave: 'sine', freq: 1568, to: 1865, glide: 0.04, at: 0.006, attack: 0.003, decay: 0.07, gain: 0.06 },
    ],
  },
  deselect: {
    gain: 1,
    vary: 45,
    layers: [
      ...clack({ click: 2700, q: 1.4, snap: 0.022, ring: 1975, ringDecay: 0.045, gain: 0.24 }),
      { kind: 'tone', wave: 'sine', freq: 1397, to: 1175, glide: 0.05, at: 0.004, attack: 0.003, decay: 0.07, gain: 0.05 },
    ],
  },
  discard: {
    gain: 1,
    vary: 70,
    ice: 0.3,
    iceAt: 0.03,
    layers: [
      ...clack({ click: 2500, q: 1.1, snap: 0.04, ring: 2050, ringDecay: 0.08, ringGain: 0.5, body: 210, bodyGain: 0.7, gain: 0.34 }),
      // the tile settles with a tiny second tap
      ...clack({ at: 0.05, click: 3100, snap: 0.018, ring: 2300, ringDecay: 0.03, gain: 0.09 }),
    ],
  },
  pick: {
    gain: 1,
    vary: 60,
    layers: [
      // a short slide off the wall, then the tile lands in the rack
      { kind: 'noise', attack: 0.02, decay: 0.07, gain: 0.06, filter: { type: 'bandpass', freq: 1300, to: 2800, sweep: 0.07, q: 1.2 } },
      ...clack({ at: 0.055, click: 3100, q: 1.5, snap: 0.025, ring: 2500, ringDecay: 0.05, gain: 0.26 }),
    ],
  },
  pass: {
    gain: 1,
    vary: 80,
    layers: [
      // three tiles gathered, then a whoosh across the table
      ...[0, 0.03, 0.06].flatMap((at, i) => clack({ at, click: 3000 + i * 120, snap: 0.018, ring: 2300 + i * 90, ringDecay: 0.03, gain: 0.1 })),
      { kind: 'noise', at: 0.05, attack: 0.14, decay: 0.32, gain: 0.14, filter: { type: 'bandpass', freq: 450, to: 2400, sweep: 0.3, q: 0.9 }, pan: -0.35, panTo: 0.35 },
    ],
  },
  receive: {
    gain: 1,
    vary: 50,
    ice: 0.5,
    iceAt: 0.16,
    layers: [0, 0.06, 0.12].flatMap((at, i) =>
      clack({ at, click: 2900 + i * 150, snap: 0.025, ring: 2200 * Math.pow(1.06, i), ringDecay: 0.05, gain: 0.2 + i * 0.02 }),
    ),
  },

  // Calls
  call: {
    gain: 1,
    vary: 25,
    ice: 1,
    iceAt: 0.1,
    layers: [
      ...clack({ click: 2800, snap: 0.03, ring: 2200, ringDecay: 0.06, body: 240, bodyGain: 0.5, gain: 0.3 }),
      ...melody(
        [
          [0.01, 'E6', 0.05],
          [0.075, 'B6', 0.09],
        ],
        CHIRP,
      ),
    ],
  },
  expose: {
    gain: 1,
    vary: 40,
    ice: 1,
    iceAt: 0.15,
    layers: [0, 0.045, 0.09].flatMap((at, i) =>
      clack({ at, click: 2600 + i * 200, snap: 0.03, ring: 2050 * Math.pow(1.12, i), ringDecay: 0.06, body: 200 + i * 20, bodyGain: 0.45, gain: 0.26 }),
    ),
  },
  jokerSwap: {
    gain: 1,
    vary: 20,
    layers: [
      ...clack({ click: 3000, snap: 0.025, ring: 2400, ringDecay: 0.05, gain: 0.24 }),
      ...melody(
        [
          [0.03, 'C6', 0.03],
          [0.065, 'E6', 0.03],
          [0.1, 'G6', 0.03],
          [0.135, 'C7', 0.05],
        ],
        BLIP,
      ),
      ...clack({ at: 0.19, click: 3300, snap: 0.025, ring: 2600, ringDecay: 0.05, gain: 0.26 }),
      { kind: 'tone', wave: 'sine', freq: hz('G7'), at: 0.2, attack: 0.003, decay: 0.35, gain: 0.025 },
    ],
  },
  mahjongg: {
    gain: 1,
    vary: 0,
    duck: 0.35,
    layers: [
      ...melody(FANFARE.lead, FANFARE_LEAD),
      ...melody(FANFARE.harmony, FANFARE_HARMONY),
      ...melody(FANFARE.bass, FANFARE_BASS),
      ...melody(FANFARE.sparkle, SPARKLE),
      ...glasses(FANFARE.glassAt),
    ],
  },

  // End of game
  wallGame: {
    gain: 1,
    vary: 0,
    duck: 0.5,
    layers: [
      ...melody(WALL_GAME.lead, SIGH_LEAD),
      ...melody(WALL_GAME.under, SIGH_UNDER),
      { kind: 'noise', at: 0.45, attack: 0.06, decay: 0.6, gain: 0.05, filter: { type: 'lowpass', freq: 1000, to: 220, sweep: 0.6, q: 0.7 } },
    ],
  },
  deadHand: {
    gain: 1,
    vary: 20,
    layers: [
      ...knock(0),
      ...knock(0.13),
      { kind: 'tone', wave: 'triangle', freq: hz('A#3'), to: hz('F3'), glide: 0.3, at: 0.26, attack: 0.012, decay: 0.12, sustain: 0.6, hold: 0.12, release: 0.18, gain: 0.12, filter: { type: 'lowpass', freq: 900 } },
    ],
  },

  // The automatic table
  shuffle: { gain: 1, vary: 0, layers: shuffleLayers },
  wallRise: { gain: 1, vary: 30, layers: wallRiseLayers },
  dice: { gain: 1, vary: 0, layers: diceLayers },

  // Interface
  glassClink: { gain: 1, vary: 40, layers: glasses() },
  uiTap: {
    gain: 1,
    vary: 30,
    layers: [
      { kind: 'noise', attack: 0.001, decay: 0.012, gain: 0.1, filter: { type: 'highpass', freq: 3500 } },
      { kind: 'tone', wave: 'sine', freq: 1250, to: 1180, glide: 0.03, attack: 0.002, decay: 0.06, gain: 0.13 },
    ],
  },
  uiBack: {
    gain: 1,
    vary: 30,
    layers: [
      { kind: 'noise', attack: 0.001, decay: 0.012, gain: 0.08, filter: { type: 'highpass', freq: 2500 } },
      { kind: 'tone', wave: 'sine', freq: 820, to: 620, glide: 0.05, attack: 0.002, decay: 0.08, gain: 0.13 },
    ],
  },
  tick: {
    gain: 1,
    vary: 0,
    layers: [
      { kind: 'tone', wave: 'sine', freq: 1760, attack: 0.001, decay: 0.035, gain: 0.09 },
      { kind: 'noise', attack: 0.001, decay: 0.01, gain: 0.07, filter: { type: 'bandpass', freq: 4000, q: 2 } },
    ],
  },
  toast: {
    gain: 1,
    vary: 20,
    ice: 1,
    iceAt: 0.06,
    layers: [
      // a bubbly "bloop" up an octave
      { kind: 'tone', wave: 'sine', freq: 620, to: 1240, glide: 0.06, attack: 0.004, decay: 0.16, gain: 0.14 },
      { kind: 'tone', wave: 'triangle', freq: 1240, at: 0.07, attack: 0.003, decay: 0.2, gain: 0.05 },
    ],
  },

  // Characters and rewards
  whine: {
    gain: 1,
    vary: 60,
    layers: [
      // Web's hearing aid: a thin squeal that climbs and wobbles...
      { kind: 'tone', wave: 'sine', freq: 1650, to: 2450, glide: 0.5, attack: 0.12, decay: 0.12, sustain: 0.8, hold: 0.28, release: 0.08, gain: 0.06, vibrato: { rate: 7, depth: 25 } },
      // ...beating against a steadier twin, like real feedback...
      { kind: 'tone', wave: 'sine', freq: 1657, to: 2461, glide: 0.5, attack: 0.15, decay: 0.12, sustain: 0.8, hold: 0.25, release: 0.08, gain: 0.024 },
      // ...until he flicks it off: "boop".
      { kind: 'tone', wave: 'sine', freq: 1300, to: 650, glide: 0.06, at: 0.62, attack: 0.003, decay: 0.08, gain: 0.04 },
    ],
  },
  bark: {
    gain: 1,
    vary: 90,
    layers: [
      // Archie: a short, bright "arf": a pitched yap that drops fast...
      { kind: 'tone', wave: 'square', freq: 620, to: 380, glide: 0.09, attack: 0.004, decay: 0.07, sustain: 0.3, hold: 0.02, release: 0.05, gain: 0.05, filter: { type: 'bandpass', freq: 1100, q: 1.4 } },
      // ...over a puff of breathy noise for the bark's bite.
      { kind: 'noise', attack: 0.002, decay: 0.06, gain: 0.05, filter: { type: 'bandpass', freq: 1500, q: 0.9 } },
    ],
  },
  unlock: { gain: 1, vary: 0, duck: 0.4, layers: unlockLayers },
}

export const SFX_NAMES = Object.keys(SFX) as SfxName[]

/** Repeats of the same sound closer together than this (s) are dropped, so pile-ups never get loud. */
const MIN_GAP = 0.02
/** A few ms of headroom so the first envelope event is never in the past. */
const START_PAD = 0.005

const lastStart = new Map<SfxName, number>()

/** A finite number, or the fallback: a NaN reaching an AudioParam throws in browsers. */
function num(v: number | undefined, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback
}

/**
 * Plays a sound effect. Returns its length in seconds, or 0 when nothing played (no audio yet,
 * muted, effects volume at 0, or the same sound a split second ago).
 */
export function playSfx(name: SfxName, opts: SfxOptions = {}): number {
  const def = SFX[name]
  const out = getOutput('sfx')
  if (!def || !out) return 0
  const { ctx, dest } = out
  const now = ctx.currentTime
  const t0 = now + START_PAD + Math.max(0, num(opts.delay, 0))
  const prev = lastStart.get(name)
  if (prev !== undefined && Math.abs(t0 - prev) < MIN_GAP) return 0
  lastStart.set(name, t0)

  const spread = num(opts.vary, def.vary)
  const pitch = clamp(num(opts.pitch, 1) * cents((Math.random() * 2 - 1) * spread), 0.25, 4)
  const duration = num(opts.duration, 0) > 0 ? opts.duration : undefined
  const layers = typeof def.layers === 'function' ? def.layers(duration) : def.layers
  const iceLayers = def.ice && Math.random() < def.ice ? ice(def.iceAt ?? 0) : []

  const level = ctx.createGain()
  level.gain.value = clamp(def.gain * num(opts.volume, 1), 0, 1)
  let tail: AudioNode = level
  let panner: StereoPannerNode | null = null
  if (opts.pan !== undefined && Number.isFinite(opts.pan) && typeof ctx.createStereoPanner === 'function') {
    panner = ctx.createStereoPanner()
    panner.pan.value = clamp(opts.pan, -1, 1)
    level.connect(panner)
    tail = panner
  }
  tail.connect(dest)

  let end = t0
  for (const layer of layers) end = Math.max(end, playLayer(ctx, level, layer, t0, pitch))
  for (const layer of iceLayers) end = Math.max(end, playLayer(ctx, level, layer, t0))
  const length = end - now
  if (def.duck !== undefined) duck('music', def.duck, length)

  setTimeout(() => {
    level.disconnect()
    panner?.disconnect()
  }, length * 1000 + 250)
  return length
}
