/**
 * The audio engine: one lazily created AudioContext and a small mixing desk.
 *
 *   music  ─┐
 *   sfx    ─┼─ channel gain (volume) → duck gain → master (mute) → safety compressor → trim → speakers
 *   voices ─┘
 *
 * Browsers only let audio start after a user gesture, so nothing is created until unlockAudio()
 * is called from one; installAudioUnlock() wires that to every click and key press. Sounds asked
 * for before then are skipped (music waits and starts once audio is ready).
 *
 * Without Web Audio (tests, Node, very old browsers) every function quietly does nothing.
 */

import { clamp } from './synth'

export type Channel = 'music' | 'sfx' | 'voices'

/** Volume per channel, 0 to 1 each. */
export interface Volumes {
  music: number
  sfx: number
  voices: number
}

export const CHANNELS: readonly Channel[] = ['music', 'sfx', 'voices']

export const DEFAULT_VOLUMES: Readonly<Volumes> = { music: 0.6, sfx: 0.8, voices: 0.8 }

/** Master bus settings (linear gain unless noted). */
const MASTER = {
  /** Overall level into the safety compressor. Every sound is mixed to peak well below it. */
  gain: 0.8,
  /** A gentle safety net that only touches unusual pile-ups (dB, ratio, seconds). */
  compressor: { threshold: -10, knee: 8, ratio: 6, attack: 0.003, release: 0.25 },
  /** The browser's compressor adds automatic makeup gain (about +5 dB here); the trim takes it back. */
  trim: 0.58,
  /** Time constant (s) for volume and mute changes, so sliders never zipper or click. */
  smoothing: 0.02,
  /** How long (ms) after an unlock request sounds may queue before the context reports "running". */
  unlockGraceMs: 400,
}

/** Perceptual volume curve: sliders feel even when gain follows the square of the setting. */
function curve(v: number): number {
  return v * v
}

interface Graph {
  ctx: AudioContext
  master: GainNode
  channels: Record<Channel, GainNode>
  ducks: Record<Channel, GainNode>
}

let graph: Graph | null = null
let volumes: Volumes = { ...DEFAULT_VOLUMES }
let muted = false
let wasRunning = false
let unlockRequestedAt = -Infinity
const readyListeners = new Set<() => void>()

type AudioContextCtor = new (options?: AudioContextOptions) => AudioContext

function findAudioContext(): AudioContextCtor | null {
  const g = globalThis as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor }
  return g.AudioContext ?? g.webkitAudioContext ?? null
}

/** True when this environment has Web Audio at all. */
export function audioSupported(): boolean {
  return findAudioContext() !== null
}

function createGraph(): Graph | null {
  const Ctor = findAudioContext()
  if (!Ctor) return null
  let ctx: AudioContext
  try {
    ctx = new Ctor({ latencyHint: 'interactive' })
  } catch {
    return null
  }
  const comp = ctx.createDynamicsCompressor()
  const c = MASTER.compressor
  comp.threshold.value = c.threshold
  comp.knee.value = c.knee
  comp.ratio.value = c.ratio
  comp.attack.value = c.attack
  comp.release.value = c.release
  const trim = ctx.createGain()
  trim.gain.value = MASTER.trim
  const master = ctx.createGain()
  master.gain.value = muted ? 0 : MASTER.gain
  master.connect(comp)
  comp.connect(trim)
  trim.connect(ctx.destination)

  const channels = {} as Record<Channel, GainNode>
  const ducks = {} as Record<Channel, GainNode>
  for (const ch of CHANNELS) {
    const vol = ctx.createGain()
    vol.gain.value = curve(volumes[ch])
    const duck = ctx.createGain()
    vol.connect(duck)
    duck.connect(master)
    channels[ch] = vol
    ducks[ch] = duck
  }
  ctx.onstatechange = checkState
  return { ctx, master, channels, ducks }
}

function ensureGraph(): Graph | null {
  if (!graph) graph = createGraph()
  return graph
}

/** Fires ready listeners each time the context turns "running". */
function checkState(): void {
  const running = graph?.ctx.state === 'running'
  if (running && !wasRunning) {
    for (const cb of [...readyListeners]) {
      try {
        cb()
      } catch (err) {
        console.error('[audio] ready listener failed', err)
      }
    }
  }
  wasRunning = running
}

/**
 * Creates (if needed) and resumes the AudioContext. Call it from inside a user gesture such as a
 * click or key press. Resolves true once audio is running; never rejects.
 */
export function unlockAudio(): Promise<boolean> {
  const g = ensureGraph()
  if (!g) return Promise.resolve(false)
  const { ctx } = g
  if (ctx.state === 'running') {
    checkState()
    return Promise.resolve(true)
  }
  unlockRequestedAt = Date.now()
  try {
    // iOS Safari only unlocks after something actually plays inside the gesture: one silent sample.
    const blip = ctx.createBufferSource()
    blip.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    blip.connect(ctx.destination)
    blip.start(0)
  } catch {
    // Not fatal; resume() below usually suffices.
  }
  let resumed: Promise<void>
  try {
    resumed = Promise.resolve(ctx.resume())
  } catch {
    return Promise.resolve(false) // a closed context throws instead of rejecting
  }
  return resumed.then(
    () => {
      checkState()
      return ctx.state === 'running'
    },
    () => false,
  )
}

/**
 * Listens for clicks, taps and key presses on `target` (default: window) and unlocks audio on each
 * one until it's running (and again if the browser suspends it later). Returns a cleanup function.
 */
export function installAudioUnlock(target?: EventTarget): () => void {
  const t = target ?? (typeof window !== 'undefined' ? window : undefined)
  if (!t || !audioSupported()) return () => {}
  const events = ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click']
  const handler = () => {
    if (!isAudioReady()) void unlockAudio()
  }
  for (const e of events) t.addEventListener(e, handler, { capture: true, passive: true })
  return () => {
    for (const e of events) t.removeEventListener(e, handler, { capture: true })
  }
}

/** True once the AudioContext is running. */
export function isAudioReady(): boolean {
  return graph?.ctx.state === 'running'
}

/** Calls `cb` every time audio becomes ready (after the unlock, and after any later resume). */
export function onAudioReady(cb: () => void): () => void {
  readyListeners.add(cb)
  return () => readyListeners.delete(cb)
}

// ── Volume and mute ──────────────────────────────────────────────────────────

/** Sets any of the three channel volumes (0 to 1). Values outside the range are clamped. */
export function setVolumes(v: Partial<Volumes>): void {
  for (const ch of CHANNELS) {
    const value = v[ch]
    if (typeof value !== 'number' || Number.isNaN(value)) continue
    volumes[ch] = clamp(value, 0, 1)
    if (graph) {
      const p = graph.channels[ch].gain
      const now = graph.ctx.currentTime
      p.cancelScheduledValues(now)
      p.setTargetAtTime(curve(volumes[ch]), now, MASTER.smoothing)
    }
  }
}

export function getVolumes(): Volumes {
  return { ...volumes }
}

export function setMuted(m: boolean): void {
  muted = m
  if (graph) {
    const p = graph.master.gain
    const now = graph.ctx.currentTime
    p.cancelScheduledValues(now)
    p.setTargetAtTime(muted ? 0 : MASTER.gain, now, MASTER.smoothing)
  }
}

export function isMuted(): boolean {
  return muted
}

/** Flips mute; returns the new state. */
export function toggleMute(): boolean {
  setMuted(!muted)
  return muted
}

// ── For the sibling modules (sfx, voices, music) ─────────────────────────────

export interface Output {
  ctx: AudioContext
  dest: AudioNode
}

/** Running, or just asked to start inside a gesture (sounds queue for a moment rather than drop). */
function usable(g: Graph): boolean {
  const state = g.ctx.state
  return state === 'running' || (state === 'suspended' && Date.now() - unlockRequestedAt < MASTER.unlockGraceMs)
}

/** True when a channel would be heard: not muted and its volume above zero. */
export function isAudible(channel: Channel): boolean {
  return !muted && volumes[channel] > 0.001
}

/** Where to play a one-shot sound, or null when it wouldn't be heard (no audio, locked, muted, volume 0). */
export function getOutput(channel: Channel): Output | null {
  if (!graph || !usable(graph) || !isAudible(channel)) return null
  return { ctx: graph.ctx, dest: graph.channels[channel] }
}

/** The music channel whenever audio is usable, even when muted: the music clock keeps running. */
export function getMusicOutput(): Output | null {
  if (!graph || !usable(graph)) return null
  return { ctx: graph.ctx, dest: graph.channels.music }
}

/**
 * Dips a channel to `level` (0 to 1) for `seconds`, then lets it swell back. Used by fanfares to
 * push the music aside. Independent of the user's volume setting.
 */
export function duck(channel: Channel, level: number, seconds: number): void {
  if (!graph) return
  const p = graph.ducks[channel].gain
  const now = graph.ctx.currentTime
  p.cancelScheduledValues(now)
  p.setTargetAtTime(clamp(level, 0, 1), now, 0.04)
  p.setTargetAtTime(1, now + Math.max(0.1, seconds), 0.3)
}

/** Test hook: forgets the context and restores defaults. Not part of the public API. */
export function _resetAudioForTests(): void {
  graph = null
  volumes = { ...DEFAULT_VOLUMES }
  muted = false
  wasRunning = false
  unlockRequestedAt = -Infinity
}
