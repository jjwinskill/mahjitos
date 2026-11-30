/**
 * Offline rendering: plays a compiled track into plain sample arrays without Web Audio, following
 * the live player's mix (instruments, drums, bus filters, levels, pans, swing and humanize). The
 * tests use it to measure peaks; scripts/render-music.ts uses it to write WAV previews.
 *
 * It mirrors the browser closely but not exactly: waves come from the same Fourier series, the
 * envelopes follow applyEnv segment by segment, and the filters use the Web Audio biquad formulas.
 * Everything random comes from a seeded generator, so the same options give the same samples.
 *
 * The output is the music channel's input: the track's own mix before the volume slider, the
 * master gain and the safety compressor.
 */

import { compileTrack, DRUMS, INSTRUMENTS, MIX, nextStep, noteEnv, swingOffset, vibratoDepth, type CompiledTrack, type NoteEvent, type Part, type TrackId } from './music'
import { clamp, envLength, FLOOR, isCustomWave, midiToHz, MIN_ATTACK, seededRandom, TAIL, waveCoefficients, type Env, type FilterSpec, type Layer, type Wave } from './synth'

export interface RenderOptions {
  /** Default 44100. */
  sampleRate?: number
  /** A fixed tension level, 0 to 1 (default 0). */
  tension?: number
  /** Seed for the humanize and noise (default 1). */
  seed?: number
  /** First step to render (default 0). */
  fromStep?: number
  /** Steps to render (default one pass of the form). Past the end it loops the way the player does. */
  steps?: number
  /** Seconds after the last step for notes to ring out (default 1.5). */
  tail?: number
}

export interface Rendered {
  sampleRate: number
  left: Float32Array
  right: Float32Array
}

// ── Waves ────────────────────────────────────────────────────────────────────

const TABLE = 4096
const tables = new Map<Wave, Float32Array>()

/** One cycle of a wave, normalised to a peak of 1 the way createPeriodicWave does. */
function wavetable(wave: Wave): Float32Array {
  const hit = tables.get(wave)
  if (hit) return hit
  let real: Float32Array
  let imag: Float32Array
  if (isCustomWave(wave)) {
    ;({ real, imag } = waveCoefficients(wave))
  } else {
    const n = wave === 'sine' ? 2 : 48
    real = new Float32Array(n)
    imag = new Float32Array(n)
    for (let k = 1; k < n; k++) {
      if (wave === 'sine') imag[k] = k === 1 ? 1 : 0
      else if (wave === 'triangle') imag[k] = k % 2 ? (8 * Math.sin((k * Math.PI) / 2)) / (Math.PI * k) ** 2 : 0
      else if (wave === 'square') imag[k] = k % 2 ? 4 / (Math.PI * k) : 0
      else imag[k] = (2 * (k % 2 ? 1 : -1)) / (Math.PI * k)
    }
  }
  const table = new Float32Array(TABLE + 1)
  let peak = 0
  for (let i = 0; i < TABLE; i++) {
    const x = (2 * Math.PI * i) / TABLE
    let v = 0
    for (let k = 1; k < real.length; k++) v += real[k] * Math.cos(k * x) + imag[k] * Math.sin(k * x)
    table[i] = v
    peak = Math.max(peak, Math.abs(v))
  }
  for (let i = 0; i < TABLE; i++) table[i] /= peak || 1
  table[TABLE] = table[0]
  tables.set(wave, table)
  return table
}

interface OscSpec {
  wave: Wave
  freq: number
  /** Exponential glide target, reached after `glide` seconds. */
  to?: number
  glide?: number
  detune?: number
  /** Vibrato: rate (Hz), depth (cents), seconds to ease in, and the LFO's time at the first sample. */
  vibrato?: { rate: number; depth: number; ease: number; phaseTime: number }
}

const CENT = Math.LN2 / 1200

/**
 * Runs an oscillator. Without `env` it writes `out` from the start; with `env` it multiplies by the
 * envelope and adds into `out` from `at`, in one pass (the path every note takes).
 */
function oscillate(out: Float32Array, o: OscSpec, sr: number, env?: Float32Array, at = 0): void {
  const table = wavetable(o.wave)
  const nyquist = sr * 0.45
  let f = clamp(o.freq, 1, nyquist)
  const glideN = o.to ? Math.max(1, Math.round((o.glide ?? 0) * sr)) : 0
  const mul = glideN ? Math.pow(clamp(o.to ?? f, 1, nyquist) / f, 1 / glideN) : 1
  const det = o.detune ? Math.pow(2, o.detune / 1200) : 1
  const v = o.vibrato
  const easeN = v ? Math.max(1, v.ease * sr) : 1
  // the LFO's sine, advanced by rotation rather than a Math.sin per sample
  const w = v ? (2 * Math.PI * v.rate) / sr : 0
  const [cosW, sinW] = [Math.cos(w), Math.sin(w)]
  let lfoSin = v ? Math.sin(2 * Math.PI * v.rate * v.phaseTime) : 0
  let lfoCos = v ? Math.cos(2 * Math.PI * v.rate * v.phaseTime) : 1
  const n = env ? Math.min(env.length, out.length - at) : out.length
  let phase = 0
  for (let i = 0; i < n; i++) {
    let fi = f * det
    if (v) {
      fi *= 1 + v.depth * Math.min(1, i / easeN) * lfoSin * CENT
      const next = lfoSin * cosW + lfoCos * sinW
      lfoCos = lfoCos * cosW - lfoSin * sinW
      lfoSin = next
    }
    const p = phase * TABLE
    const k = p | 0
    const s = table[k] + (table[k + 1] - table[k]) * (p - k)
    if (env) {
      if (at + i >= 0) out[at + i] += s * env[i]
    } else {
      out[i] = s
    }
    phase += fi / sr
    if (phase >= 1) phase -= Math.floor(phase)
    if (i < glideN) f *= mul
  }
}

function fillNoise(out: Float32Array, noise: Float32Array, rate: number, rnd: () => number): void {
  const len = noise.length
  let pos = rnd() * len * 0.9
  for (let i = 0; i < out.length; i++) {
    const k = pos | 0
    const a = noise[k % len]
    out[i] = a + (noise[(k + 1) % len] - a) * (pos - k)
    pos += rate
    if (pos >= len) pos -= len
  }
}

// ── Envelopes and filters ────────────────────────────────────────────────────

/** The gain curve applyEnv writes, one value per sample from the note's start. */
function envSamples(peak: number, e: Env, sr: number): Float32Array {
  const a = Math.max(MIN_ATTACK, e.attack ?? 0)
  const d = Math.max(0.005, e.decay)
  const level = Math.max(FLOOR * 2, peak)
  const s = clamp(e.sustain ?? 0, 0, 1)
  // [end time, shape, value at the end]
  const segs: [number, 'lin' | 'exp' | 'hold', number][] = [[a, 'lin', level]]
  if (s <= 0) {
    segs.push([a + d, 'exp', FLOOR], [a + d + TAIL, 'lin', 0])
  } else {
    const sLevel = Math.max(FLOOR * 2, level * s)
    const releaseAt = a + d + Math.max(0, e.hold ?? 0)
    const r = Math.max(0.01, e.release ?? 0.05)
    segs.push([a + d, 'exp', sLevel], [releaseAt, 'hold', sLevel], [releaseAt + r, 'exp', FLOOR], [releaseAt + r + TAIL, 'lin', 0])
  }
  const n = Math.ceil(segs[segs.length - 1][0] * sr) + 1
  const out = new Float32Array(n)
  let t0 = 0
  let v0 = 0
  let i = 0
  for (const [t1, shape, v1] of segs) {
    const end = Math.min(n, Math.ceil(t1 * sr))
    const span = t1 - t0
    if (shape === 'hold' || span <= 0) {
      for (; i < end; i++) out[i] = v1
    } else if (shape === 'lin') {
      for (; i < end; i++) out[i] = v0 + (v1 - v0) * ((i / sr - t0) / span)
    } else {
      const perSample = Math.pow(v1 / v0, 1 / (span * sr))
      let v = v0 * Math.pow(v1 / v0, (i / sr - t0) / span)
      for (; i < end; i++, v *= perSample) out[i] = v
    }
    t0 = t1
    v0 = v1
  }
  return out
}

/** A biquad filter with the Web Audio formulas (Q in dB for low- and high-pass, linear for band-pass). */
class Biquad {
  private b0 = 1
  private b1 = 0
  private b2 = 0
  private a1 = 0
  private a2 = 0
  private x1 = 0
  private x2 = 0
  private y1 = 0
  private y2 = 0

  constructor(
    private readonly type: BiquadFilterType,
    private readonly sr: number,
    private readonly q = 1,
  ) {}

  tune(freq: number): void {
    const w0 = (2 * Math.PI * clamp(freq, 10, this.sr * 0.45)) / this.sr
    const cos = Math.cos(w0)
    const sin = Math.sin(w0)
    let b0: number
    let b1: number
    let b2: number
    let alpha: number
    if (this.type === 'bandpass') {
      alpha = sin / (2 * this.q)
      b0 = alpha
      b1 = 0
      b2 = -alpha
    } else {
      alpha = sin / (2 * Math.pow(10, this.q / 20))
      const hp = this.type === 'highpass'
      b0 = hp ? (1 + cos) / 2 : (1 - cos) / 2
      b1 = hp ? -(1 + cos) : 1 - cos
      b2 = b0
    }
    const a0 = 1 + alpha
    this.b0 = b0 / a0
    this.b1 = b1 / a0
    this.b2 = b2 / a0
    this.a1 = (-2 * cos) / a0
    this.a2 = (1 - alpha) / a0
  }

  run(buf: Float32Array, from = 0, to = buf.length): void {
    const { b0, b1, b2, a1, a2 } = this
    let { x1, x2, y1, y2 } = this
    for (let i = from; i < to; i++) {
      const x = buf[i]
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
      x2 = x1
      x1 = x
      y2 = y1
      y1 = y
      buf[i] = y
    }
    Object.assign(this, { x1, x2, y1, y2 })
  }
}

function filterLayer(buf: Float32Array, f: FilterSpec, length: number, sr: number): void {
  const bq = new Biquad(f.type, sr, f.q)
  if (!f.to) {
    bq.tune(f.freq)
    bq.run(buf)
    return
  }
  const sweepN = Math.max(1, (f.sweep ?? length) * sr)
  const BLOCK = 32
  for (let i = 0; i < buf.length; i += BLOCK) {
    bq.tune(f.freq * Math.pow(f.to / f.freq, Math.min(1, i / sweepN)))
    bq.run(buf, i, Math.min(buf.length, i + BLOCK))
  }
}

/** Equal-power gains a StereoPannerNode gives a mono input. */
function panGains(pan: number): [number, number] {
  const x = ((clamp(pan, -1, 1) + 1) / 2) * (Math.PI / 2)
  return [Math.cos(x), Math.sin(x)]
}

function mixInto(dest: Float32Array, src: Float32Array, start: number, gain = 1): void {
  const end = Math.min(src.length, dest.length - start)
  for (let i = Math.max(0, -start); i < end; i++) dest[start + i] += src[i] * gain
}

// ── Rendering ────────────────────────────────────────────────────────────────

interface Ctx {
  sr: number
  rnd: () => number
  noise: Float32Array
}

function renderLayer(left: Float32Array, right: Float32Array, layer: Layer, t0: number, c: Ctx): void {
  if (!(layer.gain > 0)) return
  const t = t0 + Math.max(0, layer.at ?? 0)
  const length = envLength(layer)
  const env = envSamples(layer.gain, layer, c.sr)
  const buf = new Float32Array(env.length)
  if (layer.kind === 'tone') {
    oscillate(buf, {
      wave: layer.wave,
      freq: layer.freq,
      to: layer.to,
      glide: layer.glide ?? length,
      detune: layer.detune,
      vibrato: layer.vibrato ? { ...layer.vibrato, ease: 0, phaseTime: 0 } : undefined,
    }, c.sr)
  } else {
    fillNoise(buf, c.noise, layer.rate ?? 1, c.rnd)
  }
  if (layer.filter) filterLayer(buf, layer.filter, length, c.sr)
  for (let i = 0; i < buf.length; i++) buf[i] *= env[i]
  const start = Math.round(t * c.sr)
  const panTo = layer.kind === 'noise' ? layer.panTo : undefined
  if (layer.pan === undefined && panTo === undefined) {
    mixInto(left, buf, start)
    mixInto(right, buf, start)
  } else if (panTo === undefined) {
    const [l, r] = panGains(layer.pan ?? 0)
    mixInto(left, buf, start, l)
    mixInto(right, buf, start, r)
  } else {
    const from = layer.pan ?? 0
    for (let i = 0; i < buf.length && start + i < left.length; i++) {
      if (start + i < 0) continue
      const [l, r] = panGains(from + (panTo - from) * Math.min(1, i / (length * c.sr)))
      left[start + i] += buf[i] * l
      right[start + i] += buf[i] * r
    }
  }
}

function renderNote(bus: Float32Array, ev: NoteEvent, t: number, stepDur: number, c: Ctx): void {
  const inst = INSTRUMENTS[ev.instrument]
  const env = envSamples(inst.gain * ev.gain, noteEnv(inst, ev.steps, stepDur), c.sr)
  const depth = vibratoDepth(inst, ev.steps)
  const vibrato = depth > 0 ? { rate: MIX.vibrato.rate, depth, ease: MIX.vibrato.delay, phaseTime: t } : undefined
  const start = Math.round(t * c.sr)
  for (const midi of ev.midis) {
    const slide = ev.from !== undefined && inst.glide
    oscillate(bus, { wave: inst.wave, freq: midiToHz(slide ? (ev.from as number) : midi), to: slide ? midiToHz(midi) : undefined, glide: inst.glide, vibrato }, c.sr, env, start)
  }
}

/** Renders a track (by id, or already compiled) into stereo samples. */
export function renderTrack(track: CompiledTrack | TrackId, opts: RenderOptions = {}): Rendered {
  const ct = typeof track === 'string' ? compileTrack(track) : track
  const sr = opts.sampleRate ?? 44100
  const tension = clamp(opts.tension ?? 0, 0, 1)
  const rnd = seededRandom(opts.seed ?? 1)
  const count = Math.max(0, Math.floor(opts.steps ?? ct.loopSteps))
  const length = Math.ceil((count * ct.stepDur + (opts.tail ?? 1.5)) * sr)
  const noise = new Float32Array(sr)
  for (let i = 0; i < noise.length; i++) noise[i] = rnd() * 2 - 1
  const c: Ctx = { sr, rnd, noise }

  const buses: Record<Part, Float32Array> = {
    lead: new Float32Array(length),
    counter: new Float32Array(length),
    comp: new Float32Array(length),
    bass: new Float32Array(length),
    tensionBass: new Float32Array(length),
  }
  const drumsL = new Float32Array(length)
  const drumsR = new Float32Array(length)
  const tenseL = new Float32Array(length)
  const tenseR = new Float32Array(length)
  const wantTension = tension > 0.01
  const wantBase = tension < 0.99

  let step = clamp(Math.floor(opts.fromStep ?? 0), 0, ct.loopSteps - 1)
  for (let i = 0; i < count; i++) {
    const t = i * ct.stepDur + swingOffset(ct, step)
    const { notes, hits } = ct.steps[step]
    for (const n of notes) {
      if (n.part === 'tensionBass' && !wantTension) continue
      if (n.part === 'bass' && !wantBase) continue
      renderNote(buses[n.part], n, t, ct.stepDur, c)
    }
    for (const h of hits) {
      if (h.tension && !wantTension) continue
      const when = Math.max(0, t + (rnd() * 2 - 1) * MIX.humanize.time)
      const level = (1 - rnd() * MIX.humanize.gain) * h.gain
      for (const layer of DRUMS[h.drum][h.hit]) {
        renderLayer(h.tension ? tenseL : drumsL, h.tension ? tenseR : drumsR, { ...layer, gain: layer.gain * level }, when, c)
      }
    }
    step = nextStep(ct, step)
  }

  // The buses, as the player wires them.
  const lv = ct.data.levels
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  const bus = (buf: Float32Array, cutoff: number, level: number, pan?: number) => {
    const bq = new Biquad('lowpass', sr)
    bq.tune(cutoff)
    bq.run(buf)
    const [l, r] = pan === undefined ? [1, 1] : panGains(pan)
    mixInto(left, buf, 0, level * l)
    mixInto(right, buf, 0, level * r)
  }
  bus(buses.lead, MIX.leadLowpass, lv.lead)
  bus(buses.counter, MIX.counterLowpass, lv.counter, MIX.counterPan)
  bus(buses.comp, MIX.compLowpass, lv.comp, MIX.compPan)
  const bassMix = buses.bass
  for (let i = 0; i < length; i++) bassMix[i] = bassMix[i] * (1 - tension) + buses.tensionBass[i] * tension
  bus(bassMix, MIX.bassLowpass, lv.bass)
  mixInto(left, drumsL, 0, lv.drums)
  mixInto(right, drumsR, 0, lv.drums)
  mixInto(left, tenseL, 0, lv.drums * tension)
  mixInto(right, tenseR, 0, lv.drums * tension)
  return { sampleRate: sr, left, right }
}

/** The largest absolute sample in either channel. */
export function peakOf(r: Rendered): number {
  let peak = 0
  for (const ch of [r.left, r.right]) for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]))
  return peak
}

/** Root-mean-square level over both channels. */
export function rmsOf(r: Rendered): number {
  let sum = 0
  for (const ch of [r.left, r.right]) for (let i = 0; i < ch.length; i++) sum += ch[i] * ch[i]
  return Math.sqrt(sum / (r.left.length + r.right.length || 1))
}

/** A 16-bit stereo PCM WAV file, after multiplying by `gain` (samples past full scale are clipped). */
export function encodeWav(r: Rendered, gain = 1): Uint8Array {
  const frames = r.left.length
  const bytes = new Uint8Array(44 + frames * 4)
  const view = new DataView(bytes.buffer)
  const text = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i)
  }
  text(0, 'RIFF')
  view.setUint32(4, 36 + frames * 4, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 2, true) // stereo
  view.setUint32(24, r.sampleRate, true)
  view.setUint32(28, r.sampleRate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, frames * 4, true)
  for (let i = 0; i < frames; i++) {
    view.setInt16(44 + i * 4, Math.round(clamp(r.left[i] * gain, -1, 1) * 32767), true)
    view.setInt16(46 + i * 4, Math.round(clamp(r.right[i] * gain, -1, 1) * 32767), true)
  }
  return bytes
}
