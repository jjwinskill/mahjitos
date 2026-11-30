/**
 * The little synth kit behind every Mahjitos sound. Internal to src/audio (not re-exported).
 *
 * Sounds are lists of **layers**: one oscillator or one noise burst each, shaped by an envelope
 * and an optional filter. Tweaking a sound means editing numbers in a table, not code.
 *
 * Rules that keep everything click-free:
 * - every layer starts at 0 and ramps to its peak over at least MIN_ATTACK seconds;
 * - decays are exponential down to FLOOR (-80 dB), then a 5 ms linear step to true zero;
 * - a source stops only after its envelope has reached silence.
 *
 * A note on `decay`: it's the time to fade all the way to -80 dB, so a sound *feels* about
 * a third to half as long as its decay number.
 */

/** Built-in oscillator shapes plus four custom chiptune waves (built once per context). */
export type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth' | 'pulse50' | 'pulse25' | 'pulse12' | 'soft'

/** The custom waves, drawn from a few harmonics so they stay gentle. */
export type CustomWave = 'pulse50' | 'pulse25' | 'pulse12' | 'soft'

export interface FilterSpec {
  type: BiquadFilterType
  /** Cutoff or centre frequency (Hz). Scaled with the sound's pitch. */
  freq: number
  /** Optional sweep target (Hz), reached exponentially over `sweep` seconds. */
  to?: number
  sweep?: number
  /** Resonance; the browser's default (about 1) when absent. */
  q?: number
}

export interface Env {
  /** Seconds from silence to peak (never below MIN_ATTACK). */
  attack?: number
  /** Seconds from peak down to the sustain level, or to silence when there's no sustain. */
  decay: number
  /** Sustain level as a fraction of the peak; 0 or absent makes a one-shot pluck. */
  sustain?: number
  /** Seconds held at the sustain level before the release. */
  hold?: number
  /** Seconds from the sustain level to silence. */
  release?: number
}

interface LayerBase extends Env {
  /** Start offset in seconds from the sound's start. */
  at?: number
  /** Peak level (linear gain). */
  gain: number
  /** Stereo position, -1 (left) to 1 (right). */
  pan?: number
  filter?: FilterSpec
}

export interface ToneLayer extends LayerBase {
  kind: 'tone'
  wave: Wave
  /** Starting frequency (Hz). */
  freq: number
  /** Optional glide target (Hz), reached exponentially over `glide` seconds. */
  to?: number
  glide?: number
  /** Fixed detune in cents. */
  detune?: number
  /** Pitch wobble: rate in Hz, depth in cents. */
  vibrato?: { rate: number; depth: number }
}

export interface NoiseLayer extends LayerBase {
  kind: 'noise'
  /** Playback rate of the white-noise buffer; below 1 darkens it. */
  rate?: number
  /** Optional pan sweep target, reached linearly over the layer's length. */
  panTo?: number
}

export type Layer = ToneLayer | NoiseLayer

/** Shortest attack allowed, in seconds; anything faster can click. */
export const MIN_ATTACK = 0.0015
/** The level treated as silence (-80 dB). Exponential ramps can't reach 0. */
export const FLOOR = 1e-4
/** Final linear step from FLOOR to true zero. */
export const TAIL = 0.005

// ── Small helpers ────────────────────────────────────────────────────────────

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** Frequency ratio for a number of cents (100 cents = 1 semitone). */
export function cents(c: number): number {
  return Math.pow(2, c / 1200)
}

/** Frequency ratio for a number of semitones. */
export function semis(s: number): number {
  return Math.pow(2, s / 12)
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

const PITCH_CLASS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** "C5" → 72, "F#4" → 66, "Bb3" → 58. Throws on anything else. */
export function noteToMidi(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name)
  if (!m) throw new Error(`Bad note name "${name}"`)
  const accidental = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0
  return 12 * (Number(m[3]) + 1) + PITCH_CLASS[m[1]] + accidental
}

/** Frequency of a note name, e.g. hz('A4') === 440. */
export function hz(name: string): number {
  return midiToHz(noteToMidi(name))
}

/** A random number in [lo, hi). */
export function rand(lo: number, hi: number, rnd: () => number = Math.random): number {
  return lo + (hi - lo) * rnd()
}

export function pick<T>(items: readonly T[], rnd: () => number = Math.random): T {
  return items[Math.floor(rnd() * items.length) % items.length]
}

/** 32-bit FNV-1a hash, for seeding. */
export function hashString(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Mulberry32: a tiny seeded random generator returning [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ── Waves and noise (cached per context) ─────────────────────────────────────

const waveCache = new WeakMap<BaseAudioContext, Map<Wave, PeriodicWave>>()
const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>()

/** Harmonics in the pulse waves; fewer is gentler. */
const PULSE_HARMONICS = 20
/** The "soft" wave: a sine with a little growl, so bass notes carry on laptop speakers. */
const SOFT_PARTIALS = [1, 0.5, 0.22, 0.1, 0.05]

/** Fourier coefficients (cosine `real`, sine `imag`) of a custom wave, as given to createPeriodicWave. */
export function waveCoefficients(wave: CustomWave): { real: Float32Array; imag: Float32Array } {
  const size = PULSE_HARMONICS + 1
  const real = new Float32Array(size)
  const imag = new Float32Array(size)
  if (wave === 'soft') {
    SOFT_PARTIALS.forEach((amp, i) => (imag[i + 1] = amp))
  } else {
    // Fourier series of a pulse that's high for `duty` of each cycle.
    const duty = wave === 'pulse50' ? 0.5 : wave === 'pulse25' ? 0.25 : 0.125
    for (let n = 1; n < size; n++) {
      real[n] = Math.sin(2 * Math.PI * n * duty) / (Math.PI * n)
      imag[n] = (1 - Math.cos(2 * Math.PI * n * duty)) / (Math.PI * n)
    }
  }
  return { real, imag }
}

export function isCustomWave(wave: Wave): wave is CustomWave {
  return wave === 'pulse50' || wave === 'pulse25' || wave === 'pulse12' || wave === 'soft'
}

function customWave(ctx: BaseAudioContext, wave: CustomWave): PeriodicWave {
  let cache = waveCache.get(ctx)
  if (!cache) waveCache.set(ctx, (cache = new Map()))
  const hit = cache.get(wave)
  if (hit) return hit
  const { real, imag } = waveCoefficients(wave)
  const pw = ctx.createPeriodicWave(real, imag)
  cache.set(wave, pw)
  return pw
}

export function setWave(ctx: BaseAudioContext, osc: OscillatorNode, wave: Wave): void {
  if (isCustomWave(wave)) osc.setPeriodicWave(customWave(ctx, wave))
  else osc.type = wave
}

/** One second of white noise, shared by every noise layer (each starts at a random offset). */
export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buf = noiseCache.get(ctx)
  if (!buf) {
    buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    noiseCache.set(ctx, buf)
  }
  return buf
}

// ── Envelopes and layers ─────────────────────────────────────────────────────

/** Total length of an envelope in seconds (attack + decay + hold + release, as applied). */
export function envLength(e: Env): number {
  const a = Math.max(MIN_ATTACK, e.attack ?? 0)
  const d = Math.max(0.005, e.decay)
  if (!e.sustain || e.sustain <= 0) return a + d + TAIL
  return a + d + Math.max(0, e.hold ?? 0) + Math.max(0.01, e.release ?? 0.05) + TAIL
}

/**
 * Writes an envelope onto a gain AudioParam starting at time `t`, peaking at `peak`.
 * Returns the time the envelope reaches true silence.
 */
export function applyEnv(p: AudioParam, t: number, peak: number, e: Env): number {
  const a = Math.max(MIN_ATTACK, e.attack ?? 0)
  const d = Math.max(0.005, e.decay)
  const level = Math.max(FLOOR * 2, peak)
  p.setValueAtTime(0, t)
  p.linearRampToValueAtTime(level, t + a)
  const s = clamp(e.sustain ?? 0, 0, 1)
  if (s <= 0) {
    p.exponentialRampToValueAtTime(FLOOR, t + a + d)
    p.linearRampToValueAtTime(0, t + a + d + TAIL)
    return t + a + d + TAIL
  }
  const sLevel = Math.max(FLOOR * 2, level * s)
  p.exponentialRampToValueAtTime(sLevel, t + a + d)
  const releaseAt = t + a + d + Math.max(0, e.hold ?? 0)
  const r = Math.max(0.01, e.release ?? 0.05)
  p.setValueAtTime(sLevel, releaseAt)
  p.exponentialRampToValueAtTime(FLOOR, releaseAt + r)
  p.linearRampToValueAtTime(0, releaseAt + r + TAIL)
  return releaseAt + r + TAIL
}

function makeFilter(ctx: BaseAudioContext, f: FilterSpec, t: number, pitch: number, length: number): BiquadFilterNode {
  const nyquist = ctx.sampleRate * 0.45
  const node = ctx.createBiquadFilter()
  node.type = f.type
  node.frequency.setValueAtTime(clamp(f.freq * pitch, 20, nyquist), t)
  if (f.to) node.frequency.exponentialRampToValueAtTime(clamp(f.to * pitch, 20, nyquist), t + (f.sweep ?? length))
  if (f.q !== undefined) node.Q.setValueAtTime(f.q, t)
  return node
}

/**
 * Plays one layer into `dest`, starting at context time `t0` (plus the layer's `at`), with every
 * frequency multiplied by `pitch`. Returns the time it falls silent. Nodes disconnect themselves.
 */
export function playLayer(ctx: BaseAudioContext, dest: AudioNode, layer: Layer, t0: number, pitch = 1): number {
  if (!(layer.gain > 0)) return t0
  const t = t0 + Math.max(0, layer.at ?? 0)
  const length = envLength(layer)
  const nyquist = ctx.sampleRate * 0.45
  const nodes: AudioNode[] = []
  let source: AudioScheduledSourceNode
  let startSource: () => void
  let vibrato: OscillatorNode | null = null

  if (layer.kind === 'tone') {
    const osc = ctx.createOscillator()
    setWave(ctx, osc, layer.wave)
    osc.frequency.setValueAtTime(clamp(layer.freq * pitch, 1, nyquist), t)
    if (layer.to) {
      osc.frequency.exponentialRampToValueAtTime(clamp(layer.to * pitch, 1, nyquist), t + (layer.glide ?? length))
    }
    if (layer.detune) osc.detune.setValueAtTime(layer.detune, t)
    if (layer.vibrato) {
      vibrato = ctx.createOscillator()
      vibrato.frequency.setValueAtTime(layer.vibrato.rate, t)
      const depth = ctx.createGain()
      depth.gain.setValueAtTime(layer.vibrato.depth, t)
      vibrato.connect(depth).connect(osc.detune)
      nodes.push(vibrato, depth)
    }
    source = osc
    startSource = () => osc.start(t)
  } else {
    const noise = ctx.createBufferSource()
    const buffer = noiseBuffer(ctx)
    noise.buffer = buffer
    noise.loop = true
    if (layer.rate) noise.playbackRate.setValueAtTime(layer.rate, t)
    source = noise
    startSource = () => noise.start(t, Math.random() * buffer.duration * 0.9)
  }
  nodes.push(source)

  let tail: AudioNode = source
  if (layer.filter) {
    const f = makeFilter(ctx, layer.filter, t, pitch, length)
    tail.connect(f)
    tail = f
    nodes.push(f)
  }
  const amp = ctx.createGain()
  amp.gain.value = 0
  tail.connect(amp)
  tail = amp
  nodes.push(amp)

  const panTo = layer.kind === 'noise' ? layer.panTo : undefined
  if ((layer.pan !== undefined || panTo !== undefined) && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner()
    panner.pan.setValueAtTime(clamp(layer.pan ?? 0, -1, 1), t)
    if (panTo !== undefined) panner.pan.linearRampToValueAtTime(clamp(panTo, -1, 1), t + length)
    tail.connect(panner)
    tail = panner
    nodes.push(panner)
  }
  tail.connect(dest)

  const end = applyEnv(amp.gain, t, layer.gain, layer)
  startSource()
  source.stop(end + 0.02)
  if (vibrato) {
    vibrato.start(t)
    vibrato.stop(end + 0.02)
  }
  source.onended = () => {
    for (const n of nodes) n.disconnect()
  }
  return end
}

/** Plays a list of layers; returns the time the last one falls silent. */
export function playLayers(ctx: BaseAudioContext, dest: AudioNode, layers: readonly Layer[], t0: number, pitch = 1): number {
  let end = t0
  for (const layer of layers) end = Math.max(end, playLayer(ctx, dest, layer, t0, pitch))
  return end
}
