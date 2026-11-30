/**
 * The title intro's sting: a 16-bit action-game boot-up made from the game's own chiptune voices.
 * Beam zaps and glass clinks as the mojitos drop in, a charge-up whine under the ribbons, a slam
 * (noise burst, kick and a chord stab), then a short heroic riff (C minor, A-flat, B-flat, landing on
 * a bright C major) at 150 BPM. The menu music, also in C, fades in as that last chord rings out.
 *
 * The cue times come from the intro's timing table (src/game/intro.ts), so picture and sound share
 * one clock. Effects go to the effects channel and the riff to the music channel, so each follows
 * its own volume slider.
 */

import { getOutput, type Channel } from './engine'
import { hz, playLayers, type Layer, type ToneLayer } from './synth'

export interface StingCues {
  beams: readonly number[]
  fall: number
  ribbons: number
  slam: number
  glint: number
  twist: number
  blips: readonly number[]
}

/** Eighth notes at 150 BPM. */
const EIGHTH = 0.2

function note(name: string, at: number, length: number, gain: number, wave: ToneLayer['wave'] = 'pulse25'): Layer {
  return { kind: 'tone', wave, freq: hz(name), at, attack: 0.004, decay: 0.05, sustain: 0.7, hold: Math.max(0, length - 0.1), release: 0.05, gain }
}

function kick(at: number, gain = 0.4): Layer {
  return { kind: 'tone', wave: 'sine', freq: 160, to: 45, glide: 0.12, at, attack: 0.001, decay: 0.3, gain }
}

function snare(at: number): Layer[] {
  return [
    { kind: 'noise', at, attack: 0.001, decay: 0.13, gain: 0.14, filter: { type: 'bandpass', freq: 1900, q: 0.8 } },
    { kind: 'tone', wave: 'triangle', freq: 190, to: 150, glide: 0.05, at, attack: 0.001, decay: 0.07, gain: 0.1 },
  ]
}

export function introStingLayers(c: StingCues): { sfx: Layer[]; music: Layer[] } {
  const sfx: Layer[] = []
  const music: Layer[] = []

  // The beams drop (a falling zap), and each glass lands with a clink, panned to its side.
  c.beams.forEach((at, i) => {
    const pan = i === 0 ? -0.5 : 0.5
    const land = at + c.fall
    sfx.push(
      { kind: 'tone', wave: 'pulse25', freq: 1600, to: 260, glide: 0.13, at, attack: 0.002, decay: 0.15, gain: 0.15, pan },
      { kind: 'noise', at, attack: 0.001, decay: 0.05, gain: 0.05, pan, filter: { type: 'highpass', freq: 4000 } },
      { kind: 'tone', wave: 'sine', freq: 2637, at: land, attack: 0.001, decay: 0.35, gain: 0.1, pan },
      { kind: 'tone', wave: 'sine', freq: 3951, at: land, attack: 0.001, decay: 0.2, gain: 0.06, pan },
      { kind: 'tone', wave: 'sine', freq: 5920, at: land, attack: 0.001, decay: 0.1, gain: 0.035, pan },
      { kind: 'noise', at: land, attack: 0.001, decay: 0.02, gain: 0.05, pan, filter: { type: 'bandpass', freq: 6000, q: 2 } },
    )
  })

  // The charge-up: a whine that climbs two octaves while its wobble speeds up, ending at the slam.
  const half = (c.slam - c.ribbons) / 2
  sfx.push(
    { kind: 'tone', wave: 'pulse12', freq: 220, to: 880, glide: half, at: c.ribbons, attack: 0.06, decay: 0.05, sustain: 1, hold: half - 0.08, release: 0.04, gain: 0.06, vibrato: { rate: 9, depth: 35 } },
    { kind: 'tone', wave: 'pulse12', freq: 880, to: 1760, glide: half, at: c.ribbons + half, attack: 0.01, decay: 0.05, sustain: 1, hold: half - 0.08, release: 0.02, gain: 0.05, vibrato: { rate: 18, depth: 50 } },
    { kind: 'tone', wave: 'square', freq: 110, to: 440, glide: half * 2, at: c.ribbons, attack: 0.1, decay: 0.05, sustain: 1, hold: half * 2 - 0.17, release: 0.02, gain: 0.025 },
  )

  // The slam: a burst of noise closing down, a kick, and a C major stab.
  sfx.push(
    { kind: 'noise', at: c.slam, attack: 0.001, decay: 0.5, gain: 0.26, rate: 0.7, filter: { type: 'lowpass', freq: 7000, to: 300, sweep: 0.45 } },
    kick(c.slam, 0.45),
  )
  ;(['C3', 'G3', 'C4', 'E4'] as const).forEach((n, i) =>
    sfx.push({ kind: 'tone', wave: 'sawtooth', freq: hz(n), detune: i % 2 ? 8 : -8, at: c.slam, attack: 0.003, decay: 0.5, gain: 0.05, filter: { type: 'lowpass', freq: 3200, to: 700, sweep: 0.4 } }),
  )

  // The glint: a quick sparkle up the C major chord.
  ;(['C6', 'E6', 'G6', 'C7'] as const).forEach((n, i) =>
    sfx.push({ kind: 'tone', wave: 'triangle', freq: hz(n), at: c.glint + i * 0.035, attack: 0.002, decay: 0.14, gain: 0.06 }),
  )

  // The tagline types on in soft blips, and "twist" gets a little boing.
  for (const at of c.blips) sfx.push({ kind: 'tone', wave: 'square', freq: 1320, at, attack: 0.001, decay: 0.03, gain: 0.022, filter: { type: 'lowpass', freq: 5000 } })
  sfx.push({ kind: 'tone', wave: 'triangle', freq: 440, to: 990, glide: 0.09, at: c.twist, attack: 0.005, decay: 0.3, gain: 0.07, vibrato: { rate: 10, depth: 70 } })

  // The riff: seven eighths over C, A-flat and B-flat, landing early on C major (a rock push).
  const r = c.slam + EIGHTH
  const lead: [string, number][] = [['G4', 1], ['C5', 1], ['D5', 1], ['Eb5', 2], ['D5', 1], ['Bb4', 1]]
  let t = r
  for (const [n, len] of lead) {
    music.push(note(n, t, len * EIGHTH, 0.08))
    t += len * EIGHTH
  }
  const land = t
  const bass = ['C2', 'C2', 'C2', 'Ab1', 'Ab1', 'Bb1', 'Bb1']
  bass.forEach((n, i) => music.push(note(n, r + i * EIGHTH, EIGHTH, 0.2, 'triangle')))
  const power: [string, string, number][] = [['C3', 'G3', 0], ['Ab2', 'Eb3', 3], ['Bb2', 'F3', 5]]
  for (const [lo, hi, step] of power) {
    for (const n of [lo, hi]) music.push({ kind: 'tone', wave: 'sawtooth', freq: hz(n), at: r + step * EIGHTH, attack: 0.004, decay: 0.3, gain: 0.035, filter: { type: 'lowpass', freq: 1800 } })
  }
  music.push(kick(r, 0.32), kick(r + 4 * EIGHTH, 0.32), ...snare(r + 2 * EIGHTH), ...snare(r + 6 * EIGHTH))
  for (let i = 0; i < 7; i++) music.push({ kind: 'noise', at: r + i * EIGHTH, attack: 0.001, decay: 0.03, gain: 0.025, filter: { type: 'highpass', freq: 8000 } })

  // The landing: a crash and a ringing C major chord that hands over to the menu music.
  music.push(
    kick(land, 0.36),
    { kind: 'noise', at: land, attack: 0.002, decay: 1.1, gain: 0.07, filter: { type: 'highpass', freq: 5000 } },
    { kind: 'tone', wave: 'pulse25', freq: hz('E5'), at: land, attack: 0.004, decay: 0.3, sustain: 0.6, hold: 0.4, release: 0.5, gain: 0.07, vibrato: { rate: 6, depth: 15 } },
    { kind: 'tone', wave: 'triangle', freq: hz('C2'), at: land, attack: 0.004, decay: 0.5, sustain: 0.5, hold: 0.3, release: 0.5, gain: 0.2 },
  )
  for (const n of ['C4', 'E4', 'G4', 'C5']) {
    music.push({ kind: 'tone', wave: 'square', freq: hz(n), at: land, attack: 0.005, decay: 0.4, sustain: 0.45, hold: 0.3, release: 0.6, gain: 0.03, filter: { type: 'lowpass', freq: 2500 } })
  }

  return { sfx, music }
}

/**
 * Plays the sting now. Returns a function that fades it out at once (for a skip). Does nothing
 * where sound is locked, muted or turned down.
 */
export function playIntroSting(c: StingCues): () => void {
  const layers = introStingLayers(c)
  const buses: GainNode[] = []
  for (const channel of ['sfx', 'music'] as Channel[]) {
    const out = getOutput(channel)
    if (!out) continue
    const bus = out.ctx.createGain()
    bus.connect(out.dest)
    playLayers(out.ctx, bus, channel === 'sfx' ? layers.sfx : layers.music, out.ctx.currentTime + 0.02)
    buses.push(bus)
  }
  return () => {
    for (const bus of buses) {
      bus.gain.setTargetAtTime(0, bus.context.currentTime, 0.03)
      setTimeout(() => bus.disconnect(), 400)
    }
  }
}

/** The "Press start" confirm: two quick rising blips. */
export function playPressStart(): void {
  const out = getOutput('sfx')
  if (!out) return
  playLayers(
    out.ctx,
    out.dest,
    [
      { kind: 'tone', wave: 'pulse25', freq: hz('E6'), at: 0, attack: 0.002, decay: 0.07, gain: 0.11 },
      { kind: 'tone', wave: 'pulse25', freq: hz('A6'), at: 0.06, attack: 0.002, decay: 0.12, gain: 0.11 },
    ],
    out.ctx.currentTime,
  )
}
