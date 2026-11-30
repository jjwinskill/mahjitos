import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { CAST } from '../cast/cast'
import { _resetAudioForTests } from './engine'
import * as audio from './index'
import {
  MUSIC_CHOICES,
  MUSIC_VENUES,
  STEPS_PER_BAR,
  TABLE_TRACK,
  TRACK_IDS,
  TRACK_LIST,
  TRACKS,
  VENUE_TRACKS,
  barTokens,
  chooseTrack,
  compileTrack,
  formSeconds,
  isTrackId,
  nextStep,
  stepsPerBar,
  trackSeconds,
  venueTracks,
  type CompiledTrack,
  type SectionData,
  type TrackId,
} from './music'
import { encodeWav, peakOf, renderTrack } from './render'
import { SFX_NAMES } from './sfx'

// ── Without Web Audio (Node) ─────────────────────────────────────────────────

describe('without Web Audio', () => {
  it('reports no support', async () => {
    expect(audio.audioSupported()).toBe(false)
    await expect(audio.unlockAudio()).resolves.toBe(false)
    expect(audio.isAudioReady()).toBe(false)
  })

  it('keeps volume and mute settings, clamped', () => {
    audio.setVolumes({ music: 0.5, sfx: 0.2, voices: 1 })
    expect(audio.getVolumes()).toEqual({ music: 0.5, sfx: 0.2, voices: 1 })
    audio.setVolumes({ music: 5, sfx: -1, voices: Number.NaN })
    expect(audio.getVolumes()).toEqual({ music: 1, sfx: 0, voices: 1 })
    audio.setVolumes({ ...audio.DEFAULT_VOLUMES })
    audio.setMuted(true)
    expect(audio.isMuted()).toBe(true)
    expect(audio.toggleMute()).toBe(false)
  })

  it('makes every call a safe no-op', () => {
    const off = audio.installAudioUnlock()
    expect(() => off()).not.toThrow()
    expect(() => audio.onAudioReady(() => {})()).not.toThrow()
    for (const name of SFX_NAMES) {
      expect(audio.playSfx(name)).toBe(0)
      expect(audio.playSfx(name, { pitch: 1.5, vary: 30, volume: 0.5, pan: -1, delay: 0.1, duration: 2 })).toBe(0)
    }
    expect(audio.babble('Bork bork!', { pitch: 1.5, rate: 1.4 })).toBe(0)
    expect(audio.babble('')).toBe(0)
    audio.startMusic('menu')
    expect(audio.currentMusic()).toBe('menu') // waiting for an unlock
    audio.startMusic('table')
    expect(audio.currentMusic()).toBe(TABLE_TRACK)
    audio.startMusic('no-such-track' as TrackId) // ignored
    expect(audio.currentMusic()).toBe(TABLE_TRACK)
    audio.startMusic('space-needle-2')
    expect(audio.currentMusic()).toBe('space-needle-2')
    audio.setTension(0.8)
    audio.setTension(Number.NaN)
    audio.stopMusic(500)
    audio.stopMusic()
    expect(audio.currentMusic()).toBeNull()
  })
})

// ── Music pattern data ───────────────────────────────────────────────────────

function lanes(sec: SectionData): { label: string; bars: string[]; kind: 'notes' | 'drums' }[] {
  return [
    { label: 'lead', bars: sec.lead.bars, kind: 'notes' },
    { label: 'counter', bars: sec.counter?.bars ?? [], kind: 'notes' },
    { label: 'comp', bars: sec.comp, kind: 'notes' },
    { label: 'bass', bars: sec.bass, kind: 'notes' },
    { label: 'tensionBass', bars: sec.tensionBass, kind: 'notes' },
    ...Object.entries(sec.drums).map(([d, bars]) => ({ label: d, bars: bars ?? [], kind: 'drums' as const })),
    ...Object.entries(sec.tensionDrums).map(([d, bars]) => ({ label: `tension ${d}`, bars: bars ?? [], kind: 'drums' as const })),
  ]
}

/** Each distinct section of a track, once. */
function distinctSections(id: TrackId): SectionData[] {
  return [...new Map(TRACKS[id].form.map((s) => [s.name, s])).values()]
}

describe('music pattern data', () => {
  for (const id of TRACK_IDS) {
    const data = TRACKS[id]
    const perBar = stepsPerBar(data)
    describe(id, () => {
      for (const sec of distinctSections(id)) {
        it(`${sec.name}: has a chord for every bar`, () => {
          expect(sec.chords.length).toBeGreaterThan(0)
          expect(sec.bars % sec.chords.length).toBe(0)
        })

        for (const lane of lanes(sec)) {
          if (lane.bars.length === 0) continue
          it(`${sec.name} ${lane.label}: every bar has ${perBar} steps and the lane loops evenly`, () => {
            expect(sec.bars % lane.bars.length).toBe(0)
            lane.bars.forEach((bar, i) => {
              expect(barTokens(bar, lane.kind).length, `${lane.label} bar ${i + 1}`).toBe(perBar)
            })
            expect(barTokens(lane.bars[0], lane.kind)[0]).not.toBe('-')
          })
        }
      }

      it('compiles into one event list per step, in sensible registers', () => {
        const c = compileTrack(id)
        expect(c.loopSteps).toBe(data.form.reduce((n, s) => n + s.bars, 0) * perBar)
        expect(c.steps).toHaveLength(c.loopSteps)
        const notes = c.steps.flatMap((s) => s.notes)
        expect(notes.filter((n) => n.part === 'lead').length).toBeGreaterThan(0)
        for (const n of notes) {
          expect(n.steps).toBeGreaterThanOrEqual(1)
          expect(n.gain).toBeGreaterThan(0)
          for (const m of n.midis) {
            if (n.part === 'lead') expect(m).toBeGreaterThanOrEqual(55)
            if (n.part === 'lead' || n.part === 'counter') expect(m).toBeLessThanOrEqual(96)
            if (n.part === 'counter' || n.part === 'comp') expect(m).toBeGreaterThanOrEqual(48)
            if (n.part === 'bass' || n.part === 'tensionBass') expect(m).toBeLessThan(60)
            if (n.part === 'bass' || n.part === 'tensionBass') expect(m).toBeGreaterThanOrEqual(28)
          }
        }
        expect(c.steps.flatMap((s) => s.hits).length).toBeGreaterThan(0)
      })

      it('loops back to its loop point after the last step', () => {
        const c = compileTrack(id)
        const loopFrom = data.loopFrom ?? 0
        expect(c.loopStart).toBe(c.sections[loopFrom].start)
        expect(nextStep(c, c.loopSteps - 1)).toBe(c.loopStart)
        expect(nextStep(c, 0)).toBe(1)
      })
    })
  }

  it('gives every in-game track a tension layer in every section, and keeps the menu whole at any tension', () => {
    for (const id of TRACK_IDS.filter((t) => t !== 'menu')) {
      for (const sec of TRACKS[id].form) {
        expect(sec.tensionBass.length, `${id} ${sec.name}`).toBeGreaterThan(0)
        expect(Object.values(sec.tensionDrums).some((bars) => bars && bars.length > 0), `${id} ${sec.name}`).toBe(true)
      }
      const tension = compileTrack(id).steps.flatMap((s) => s.hits).filter((h) => h.tension)
      expect(tension.length, id).toBeGreaterThan(0)
    }
    // The menu has no tension bass, so its bass doubles into that lane rather than dropping out.
    const menu = compileTrack('menu').steps.flatMap((s) => s.notes)
    expect(menu.filter((n) => n.part === 'tensionBass').length).toBe(menu.filter((n) => n.part === 'bass').length)
  })

  it('reads the shorthand, chord degrees, slash chords and meters', () => {
    expect(stepsPerBar(TRACKS.menu)).toBe(STEPS_PER_BAR)
    expect(stepsPerBar(TRACKS['rainier-lodge-1'])).toBe(12) // 3/4
    expect(stepsPerBar(TRACKS['night-lounge-1'])).toBe(12) // 12/8
    expect(barTokens('E5*3 .*2 C5', 'notes')).toEqual(['E5', '-', '-', '.', '.', 'C5'])
    expect(barTokens('x... X.x.', 'drums')).toEqual(['x', '.', '.', '.', 'X', '.', 'x', '.'])
    const sec: SectionData = {
      name: 'A',
      bars: 2,
      chords: ['G/B', 'D7'],
      lead: { instrument: 'flute', bars: ['R*4 3*4 5*4 7*4'] },
      counter: { instrument: 'vibes', bars: ["R*4 3'*4 5,*4 ^R*4"] },
      comp: ['x*16'],
      bass: ['R*8 ^R*8'],
      tensionBass: [],
      drums: {},
      tensionDrums: {},
    }
    const c = compileTrack('menu', { ...TRACKS.menu, form: [sec], loopFrom: 0 })
    const notes = (part: string) => c.steps.flatMap((s) => s.notes).filter((n) => n.part === part)
    expect(notes('lead').slice(0, 4).map((n) => n.midis[0])).toEqual([79, 83, 86, 89]) // G5 B5 D6 F6 (the 7 of a triad is the flat seventh)
    expect(notes('counter').slice(0, 4).map((n) => n.midis[0])).toEqual([67, 83, 62, 62]) // G4, B5, D4, then the next bar's root D4
    expect(notes('bass').slice(0, 2).map((n) => n.midis[0])).toEqual([47, 38]) // B2 under G/B, then D2 ahead of the D7
    expect(notes('comp')[0].midis).toEqual([55, 59, 62]) // G/B voiced as a triad up from G3
  })

  it('rejects malformed patterns with a clear error', () => {
    const base = TRACKS.menu
    const sec = base.form[1]
    const with1 = (changes: Partial<SectionData>) => compileTrack('menu', { ...base, form: [{ ...sec, ...changes }], loopFrom: 0 })
    expect(() => with1({ bass: ['R - - - - - 5 - 5 - - - - - .'] })).toThrow(/15 steps/)
    expect(() => with1({ comp: ['x . . . . . . . . . . . . . . .', 'x . . . . . . . . . . . . . . .', 'x . . . . . . . . . . . . . . .'] })).toThrow(/divide/)
    expect(() => with1({ bass: ['- - - - - - 5 - 5 - - - - - . .'] })).toThrow(/hold/)
    expect(() => with1({ chords: ['Cmaj13', 'G7'] })).toThrow(/chord/)
    expect(() => with1({ drums: { conga: ['q...............'] } })).toThrow(/no "q" hit/)
    expect(() => with1({ bass: ['R*8 Q*8'] })).toThrow(/degree/)
    expect(() => with1({ lead: { instrument: 'flute', bars: ['E5*0 .*16'] } })).toThrow(/length/)
    expect(() => compileTrack('menu', { ...base, form: [] })).toThrow(/no sections/)
    expect(() => compileTrack('menu', { ...base, loopFrom: 99 })).toThrow(/loopFrom/)
  })
})

// ── The twelve tracks ────────────────────────────────────────────────────────

/** The lead line as (step, pitch) pairs. */
function leadLine(c: CompiledTrack): string[] {
  return c.steps.flatMap((s, i) => s.notes.filter((n) => n.part === 'lead').map((n) => `${i}:${n.midis[0]}`))
}

describe('the twelve tracks', () => {
  it('lists twelve tracks with unique display names, for the picker', () => {
    expect(TRACK_IDS).toHaveLength(12)
    expect(new Set(TRACK_IDS).size).toBe(12)
    expect(TRACK_LIST.map((t) => t.id)).toEqual([...TRACK_IDS])
    expect(new Set(TRACK_LIST.map((t) => t.title)).size).toBe(12)
    for (const t of TRACK_LIST) {
      expect(t.title.length, t.id).toBeGreaterThan(0)
      expect(t.blurb.length, t.id).toBeGreaterThan(0)
    }
    expect(MUSIC_CHOICES[0].id).toBe('auto')
    expect(MUSIC_CHOICES.slice(1).map((c) => c.id)).toEqual([...TRACK_IDS])
  })

  it('runs every track for 2 to 3 minutes before it loops', () => {
    for (const id of TRACK_IDS) {
      const seconds = trackSeconds(id)
      expect(seconds, id).toBeGreaterThanOrEqual(120)
      expect(seconds, id).toBeLessThanOrEqual(180)
      const c = compileTrack(id)
      expect(c.loopSteps * c.stepDur).toBeCloseTo(seconds, 6)
      expect(formSeconds(TRACKS[id])).toBe(seconds)
    }
  })

  it('gives every track an A and a B section that differ, and at least two distinct sections', () => {
    for (const id of TRACK_IDS) {
      const c = compileTrack(id)
      const names = [...new Set(c.sections.map((s) => s.name))]
      expect(names.length, id).toBeGreaterThanOrEqual(2)
      const a = TRACKS[id].form.find((s) => s.name === 'A')
      const b = TRACKS[id].form.find((s) => s.name === 'B')
      expect(a, id).toBeDefined()
      expect(b, id).toBeDefined()
      expect(JSON.stringify([b?.chords, b?.lead.bars]), id).not.toBe(JSON.stringify([a?.chords, a?.lead.bars]))
      // the sections really sound different: no two distinct sections compile to the same events
      const sounds = new Set(c.sections.map((s) => JSON.stringify(c.steps.slice(s.start, s.start + s.steps))))
      expect(sounds.size, id).toBe(new Set(c.sections.map((s) => s.name)).size)
    }
  })

  it('makes all twelve different from one another', () => {
    const lines = TRACK_IDS.map((id) => new Set(leadLine(compileTrack(id))))
    for (let i = 0; i < TRACK_IDS.length; i++) {
      for (let j = i + 1; j < TRACK_IDS.length; j++) {
        const [a, b] = [lines[i], lines[j]]
        const shared = [...a].filter((x) => b.has(x)).length
        expect(shared / Math.min(a.size, b.size), `${TRACK_IDS[i]} vs ${TRACK_IDS[j]}`).toBeLessThan(0.2)
      }
    }
    const signatures = TRACK_IDS.map((id) => {
      const d = TRACKS[id]
      return JSON.stringify([d.bpm, d.meter ?? null, d.form.find((s) => s.name === 'A')?.chords])
    })
    expect(new Set(signatures).size).toBe(12)
  })

  it('compiles the same way every time', () => {
    for (const id of TRACK_IDS) expect(compileTrack(id)).toEqual(compileTrack(id))
  })

  it('gives each venue two tracks of its own, and plays a Home Game track for "table"', () => {
    const venueTrackIds = MUSIC_VENUES.flatMap((v) => VENUE_TRACKS[v])
    expect(new Set(venueTrackIds).size).toBe(10)
    expect(TRACK_IDS.filter((id) => !venueTrackIds.includes(id))).toEqual(['menu', 'lessons'])
    for (const v of MUSIC_VENUES) {
      for (const id of VENUE_TRACKS[v]) {
        expect(id.startsWith(v), `${v}: ${id}`).toBe(true)
        expect(TRACK_LIST.find((t) => t.id === id)?.venue).toBe(v)
      }
    }
    expect(TRACK_LIST.find((t) => t.id === 'menu')?.venue).toBeNull()
    expect(VENUE_TRACKS['home-game']).toContain(TABLE_TRACK)
  })

  it('chooses the table music: a picked track wins, otherwise the venue alternates game by game', () => {
    expect(chooseTrack('night-lounge-2', 'rainier-lodge', 3)).toBe('night-lounge-2')
    expect(chooseTrack('auto', 'rainier-lodge', 0)).toBe('rainier-lodge-1')
    expect(chooseTrack('auto', 'rainier-lodge', 1)).toBe('rainier-lodge-2')
    expect(chooseTrack('auto', 'rainier-lodge', 2)).toBe('rainier-lodge-1')
    expect(chooseTrack(undefined, 'space-needle')).toBe('space-needle-1')
    expect(chooseTrack('disco', 'havana-patio', 1)).toBe('havana-patio-2') // an old or unknown setting follows the venue
    expect(chooseTrack('auto', 'the-moon', 1)).toBe('home-game-2') // unknown venues get the Home Game's
    expect(chooseTrack('auto', 'night-lounge', -3)).toBe('night-lounge-2')
    expect(chooseTrack('auto', 'night-lounge', Number.NaN)).toBe('night-lounge-1')
    expect(chooseTrack('auto', 'night-lounge', 2.7)).toBe('night-lounge-1')
    expect(venueTracks('the-moon')).toEqual(VENUE_TRACKS['home-game'])
    expect(isTrackId('menu')).toBe(true)
    expect(isTrackId('table')).toBe(false)
    expect(isTrackId(7)).toBe(false)
  })
})

// ── Offline rendering ────────────────────────────────────────────────────────

describe('offline rendering', () => {
  it('renders the same samples every time for the same seed', () => {
    const c = compileTrack('havana-patio-1')
    const opts = { sampleRate: 8000, steps: c.stepsPerBar * 6, fromStep: c.sections[1].start, tension: 0.5, tail: 0.3 }
    const a = renderTrack(c, opts)
    const b = renderTrack(c, opts)
    expect(Array.from(a.left)).toEqual(Array.from(b.left))
    expect(Array.from(a.right)).toEqual(Array.from(b.right))
    expect(peakOf(a)).toBeGreaterThan(0.01)
    const other = renderTrack(c, { ...opts, seed: 2 })
    expect(Array.from(other.left)).not.toEqual(Array.from(a.left)) // the humanize really is random per seed
  })

  it('keeps every track well below clipping, calm or at full tension', () => {
    // The track's own mix feeds the music channel; with the slider at full and the master gain (0.8)
    // it stays under 0.56 (about -5 dBFS), and at the default volume it never reaches the safety
    // compressor (-10 dBFS).
    // Each distinct section once is enough: a repeat differs only in its humanize.
    for (const id of TRACK_IDS) {
      const c = compileTrack(id)
      const firsts = [...new Map(c.sections.map((s) => [s.name, s] as const)).values()].filter((s, i, all) => all.findIndex((o) => o.name === s.name) === i)
      for (const tension of [0, 1]) {
        let peak = 0
        for (const s of firsts) peak = Math.max(peak, peakOf(renderTrack(c, { sampleRate: 12000, tension, fromStep: s.start, steps: s.steps, tail: 0.6 })))
        expect(peak, `${id} at tension ${tension}`).toBeLessThan(0.7)
        expect(peak, `${id} at tension ${tension}`).toBeGreaterThan(0.1)
      }
    }
  }, 30_000)

  it('writes a valid 16-bit stereo WAV', () => {
    const left = new Float32Array([0, 0.5, -0.5, 2])
    const right = new Float32Array([0, -1, 1, -2])
    const wav = encodeWav({ sampleRate: 22050, left, right })
    const view = new DataView(wav.buffer)
    const text = (at: number) => String.fromCharCode(...wav.slice(at, at + 4))
    expect([text(0), text(8), text(12), text(36)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data'])
    expect(view.getUint32(4, true)).toBe(wav.length - 8)
    expect(view.getUint16(22, true)).toBe(2)
    expect(view.getUint32(24, true)).toBe(22050)
    expect(view.getUint32(40, true)).toBe(16)
    expect(view.getInt16(44 + 4, true)).toBe(16384) // 0.5 left
    expect(view.getInt16(44 + 12, true)).toBe(32767) // clipped
    expect(view.getInt16(44 + 14, true)).toBe(-32767)
  })
})

// ── Voices ───────────────────────────────────────────────────────────────────

describe('babble syllables', () => {
  it('counts about one syllable per few letters, fewer for emoji lines', () => {
    expect(audio.syllableCount('')).toBe(0)
    expect(audio.syllableCount('   ')).toBe(0)
    expect(audio.syllableCount('Bork!')).toBe(2)
    expect(audio.syllableCount('Good game, everyone. Genuinely.')).toBeGreaterThan(5)
    expect(audio.syllableCount('🍹🀄😤🔥🐶👀')).toBeLessThanOrEqual(3)
    expect(audio.syllableCount('?!')).toBe(1)
    expect(audio.isEmojiLine('🍹🀄')).toBe(true)
    expect(audio.isEmojiLine('hoo 🦉')).toBe(false)
    expect(audio.syllableCount('这张牌我要了')).toBe(4) // Han characters count double
    expect(audio.syllableCount('a'.repeat(500))).toBeLessThanOrEqual(14)
  })
})

// ── With a fake AudioContext ─────────────────────────────────────────────────
// A strict stand-in that throws where browsers throw (or would misbehave): non-finite values,
// negative times, exponential ramps to zero, double starts, stop before start.

const NYQUIST = 24000

class FakeParam {
  value: number
  max: number
  constructor(
    value: number,
    private readonly label: string,
    private readonly limit = Number.POSITIVE_INFINITY,
  ) {
    this.value = value
    this.max = value
  }
  private check(v: number, t: number): void {
    if (!Number.isFinite(v)) throw new TypeError(`${this.label}: non-finite value ${v}`)
    if (!Number.isFinite(t) || t < 0) throw new RangeError(`${this.label}: bad time ${t}`)
    if (v > this.limit) throw new RangeError(`${this.label}: ${v} is over ${this.limit}`)
    this.max = Math.max(this.max, v)
  }
  setValueAtTime(v: number, t: number) {
    this.check(v, t)
    return this
  }
  linearRampToValueAtTime(v: number, t: number) {
    this.check(v, t)
    return this
  }
  exponentialRampToValueAtTime(v: number, t: number) {
    if (!(v > 0)) throw new RangeError(`${this.label}: exponential ramp to ${v}`)
    this.check(v, t)
    return this
  }
  setTargetAtTime(v: number, t: number, timeConstant: number) {
    if (!(timeConstant >= 0)) throw new RangeError(`${this.label}: bad time constant ${timeConstant}`)
    this.check(v, t)
    return this
  }
  cancelScheduledValues(t: number) {
    this.check(0, t)
    return this
  }
}

class FakeNode {
  /** True once this node drives an AudioParam (an LFO depth, not an audio level). */
  modulator = false
  constructor(readonly ctx: FakeAudioContext) {}
  connect<T>(dest: T): T {
    if (dest instanceof FakeParam) this.modulator = true
    return dest
  }
  disconnect(_target?: unknown): void {}
}

class FakeGain extends FakeNode {
  readonly gain = new FakeParam(1, 'gain')
  constructor(ctx: FakeAudioContext) {
    super(ctx)
    ctx.gains.push(this)
  }
}

class FakeSource extends FakeNode {
  started?: number
  stopped?: number
  onended: (() => void) | null = null
  constructor(ctx: FakeAudioContext) {
    super(ctx)
    ctx.sources.push(this)
  }
  start(when = 0, _offset?: number): void {
    if (this.started !== undefined) throw new Error('InvalidStateError: started twice')
    if (!Number.isFinite(when) || when < 0) throw new RangeError(`start(${when})`)
    this.started = when
  }
  stop(when = 0): void {
    if (this.started === undefined) throw new Error('InvalidStateError: stop before start')
    if (!Number.isFinite(when) || when < 0) throw new RangeError(`stop(${when})`)
    this.stopped = when
    setTimeout(() => this.onended?.(), Math.max(0, when - this.ctx.currentTime) * 1000 + 1)
  }
}

class FakeOscillator extends FakeSource {
  type: OscillatorType = 'sine'
  readonly frequency = new FakeParam(440, 'osc.frequency', NYQUIST)
  readonly detune = new FakeParam(0, 'osc.detune')
  setPeriodicWave(_wave: unknown): void {
    this.type = 'custom'
  }
}

class FakeBuffer {
  readonly numberOfChannels = 1
  constructor(
    readonly length: number,
    readonly sampleRate: number,
  ) {}
  get duration(): number {
    return this.length / this.sampleRate
  }
  getChannelData(_channel: number): Float32Array {
    return new Float32Array(this.length)
  }
}

class FakeBufferSource extends FakeSource {
  buffer: FakeBuffer | null = null
  loop = false
  readonly playbackRate = new FakeParam(1, 'playbackRate')
}

class FakeFilter extends FakeNode {
  type: BiquadFilterType = 'lowpass'
  readonly frequency = new FakeParam(350, 'filter.frequency', NYQUIST)
  readonly Q = new FakeParam(1, 'filter.Q')
  readonly gain = new FakeParam(0, 'filter.gain')
}

class FakePanner extends FakeNode {
  readonly pan = new FakeParam(0, 'pan', 1)
}

class FakeCompressor extends FakeNode {
  readonly threshold = new FakeParam(-24, 'threshold')
  readonly knee = new FakeParam(30, 'knee')
  readonly ratio = new FakeParam(12, 'ratio')
  readonly attack = new FakeParam(0.003, 'attack')
  readonly release = new FakeParam(0.25, 'release')
}

class FakeAudioContext {
  static last: FakeAudioContext | null = null
  readonly sampleRate = 48000
  state: 'suspended' | 'running' | 'closed' = 'suspended'
  onstatechange: (() => void) | null = null
  readonly destination = new FakeNode(this)
  readonly gains: FakeGain[] = []
  readonly sources: FakeSource[] = []
  private readonly born = Date.now()
  constructor(_options?: unknown) {
    FakeAudioContext.last = this
  }
  get currentTime(): number {
    return Math.max(0, (Date.now() - this.born) / 1000)
  }
  resume(): Promise<void> {
    this.state = 'running'
    this.onstatechange?.()
    return Promise.resolve()
  }
  createGain() {
    return new FakeGain(this)
  }
  createOscillator() {
    return new FakeOscillator(this)
  }
  createBufferSource() {
    return new FakeBufferSource(this)
  }
  createBiquadFilter() {
    return new FakeFilter(this)
  }
  createStereoPanner() {
    return new FakePanner(this)
  }
  createDynamicsCompressor() {
    return new FakeCompressor(this)
  }
  createBuffer(_channels: number, length: number, sampleRate: number) {
    return new FakeBuffer(length, sampleRate)
  }
  createPeriodicWave(real: Float32Array, imag: Float32Array) {
    if (real.length !== imag.length) throw new Error('IndexSizeError: real and imag lengths differ')
    return {}
  }
}

function fakeCtx(): FakeAudioContext {
  const ctx = FakeAudioContext.last
  if (!ctx) throw new Error('no fake context yet')
  return ctx
}

/** Every audio-level gain (not LFO depths) stays at or below unity. */
function expectLevelsUnderUnity(ctx: FakeAudioContext): void {
  for (const g of ctx.gains) if (!g.modulator) expect(g.gain.max).toBeLessThanOrEqual(1)
}

/** Every oscillator and looping noise source is told when to stop: nothing drones forever. */
function expectEverySourceStops(ctx: FakeAudioContext): void {
  for (const s of ctx.sources) {
    const loops = s instanceof FakeOscillator || (s instanceof FakeBufferSource && s.loop)
    if (loops && s.started !== undefined) expect(s.stopped).toBeTypeOf('number')
  }
}

describe('with a fake AudioContext', () => {
  beforeAll(() => {
    vi.useFakeTimers()
    _resetAudioForTests()
    ;(globalThis as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext
  })

  afterAll(() => {
    audio.stopMusic(0)
    vi.advanceTimersByTime(1000)
    vi.useRealTimers()
    Reflect.deleteProperty(globalThis, 'AudioContext')
    _resetAudioForTests()
  })

  it('waits for the first gesture, then unlocks and starts pending music', async () => {
    expect(audio.audioSupported()).toBe(true)
    audio.startMusic('menu')
    expect(audio.isAudioReady()).toBe(false)
    expect(audio.currentMusic()).toBe('menu')
    const target = new EventTarget()
    const off = audio.installAudioUnlock(target)
    target.dispatchEvent(new Event('pointerdown'))
    await Promise.resolve()
    expect(audio.isAudioReady()).toBe(true)
    off()
    const ctx = fakeCtx()
    const before = ctx.sources.length
    vi.advanceTimersByTime(2000)
    expect(ctx.sources.length).toBeGreaterThan(before)
    audio.stopMusic(0)
    vi.advanceTimersByTime(500)
  })

  it('plays every sound effect with valid automation and sane levels', () => {
    const ctx = fakeCtx()
    for (const name of SFX_NAMES) {
      expect(audio.playSfx(name), name).toBeGreaterThan(0)
      vi.advanceTimersByTime(40)
      expect(audio.playSfx(name, { pitch: 1.8, vary: 0, volume: 0.7, pan: 0.6, duration: 2.5 }), name).toBeGreaterThan(0)
      vi.advanceTimersByTime(40)
      expect(audio.playSfx(name, { pitch: 0.5, pan: -1, delay: 0.2, duration: 0.5 }), name).toBeGreaterThan(0)
      vi.advanceTimersByTime(40)
    }
    vi.advanceTimersByTime(5000)
    expectLevelsUnderUnity(ctx)
    expectEverySourceStops(ctx)
  })

  it('stretches the table sounds to a requested duration', () => {
    for (const name of ['shuffle', 'wallRise', 'dice'] as const) {
      const short = audio.playSfx(name, { duration: 0.6 })
      vi.advanceTimersByTime(40)
      const long = audio.playSfx(name, { duration: 3 })
      vi.advanceTimersByTime(40)
      expect(long, name).toBeGreaterThan(short)
    }
  })

  it('drops a repeat of the same sound a split second later', () => {
    expect(audio.playSfx('tick')).toBeGreaterThan(0)
    expect(audio.playSfx('tick')).toBe(0)
    vi.advanceTimersByTime(100)
    expect(audio.playSfx('tick')).toBeGreaterThan(0)
  })

  it('shrugs off nonsense options', () => {
    vi.advanceTimersByTime(100)
    const nan = Number.NaN
    for (const name of SFX_NAMES) {
      expect(() => audio.playSfx(name, { pitch: nan, vary: nan, volume: nan, pan: nan, delay: nan, duration: nan }), name).not.toThrow()
    }
    vi.advanceTimersByTime(100)
    for (const name of SFX_NAMES) {
      expect(() => audio.playSfx(name, { pitch: -3, vary: 5000, volume: 9, pan: 7, delay: -1, duration: -2 }), name).not.toThrow()
    }
    expect(() => audio.babble('hi', { pitch: nan, rate: 0 })).not.toThrow()
    vi.advanceTimersByTime(3000)
    expectLevelsUnderUnity(fakeCtx())
  })

  it('stays silent when muted or at zero volume', () => {
    vi.advanceTimersByTime(100)
    audio.setMuted(true)
    expect(audio.playSfx('uiTap')).toBe(0)
    expect(audio.babble('hoo hoo', { pitch: 0.8, rate: 0.7 })).toBe(0)
    audio.setMuted(false)
    audio.setVolumes({ sfx: 0, voices: 0 })
    expect(audio.playSfx('uiTap')).toBe(0)
    expect(audio.babble('hoo hoo', { pitch: 0.8, rate: 0.7 })).toBe(0)
    audio.setVolumes({ ...audio.DEFAULT_VOLUMES })
    expect(audio.playSfx('uiTap')).toBeGreaterThan(0)
  })

  it('babbles in every cast voice, shorter for emoji lines', () => {
    const ctx = fakeCtx()
    for (const c of CAST) {
      const words = audio.babble('I will take that tile, thank you.', c.voice)
      expect(words, c.id).toBeGreaterThan(0)
      vi.advanceTimersByTime(Math.ceil(words * 1000) + 100)
      const emoji = audio.babble('🍹🀄😤🔥', c.voice)
      expect(emoji, c.id).toBeGreaterThan(0)
      expect(emoji, c.id).toBeLessThan(words)
      vi.advanceTimersByTime(Math.ceil(emoji * 1000) + 100)
    }
    // Slow, low voices take longer than quick, high ones.
    const shell = audio.babble('Slow and steady wins.', { pitch: 0.6, rate: 0.6 })
    vi.advanceTimersByTime(3000)
    const pip = audio.babble('Slow and steady wins.', { pitch: 2, rate: 1.6 })
    expect(shell).toBeGreaterThan(pip)
    vi.advanceTimersByTime(3000)
    expectLevelsUnderUnity(ctx)
    expectEverySourceStops(ctx)
  })

  it('caps overlapping babble', () => {
    const results = [1, 2, 3, 4].map(() => audio.babble('la la la la la', { pitch: 1, rate: 1 }))
    expect(results.slice(0, 3).every((d) => d > 0)).toBe(true)
    expect(results[3]).toBe(0)
    vi.advanceTimersByTime(3000)
    expect(audio.babble('la la', { pitch: 1, rate: 1 })).toBeGreaterThan(0)
    vi.advanceTimersByTime(3000)
  })

  it('schedules music ahead, swells the tension layer, and stops cleanly', () => {
    const ctx = fakeCtx()
    audio.setTension(0)
    audio.startMusic('table')
    expect(audio.currentMusic()).toBe(TABLE_TRACK)
    vi.advanceTimersByTime(500)

    let mark = ctx.sources.length
    vi.advanceTimersByTime(8000)
    const calm = ctx.sources.length - mark

    audio.setTension(1)
    vi.advanceTimersByTime(3000) // let the glide finish
    mark = ctx.sources.length
    vi.advanceTimersByTime(8000)
    const tense = ctx.sources.length - mark
    expect(tense).toBeGreaterThan(calm * 1.3)

    // Same loop again: no restart. Another loop: crossfade.
    audio.startMusic('table')
    audio.startMusic('menu')
    expect(audio.currentMusic()).toBe('menu')
    vi.advanceTimersByTime(3000)

    audio.stopMusic(500)
    expect(audio.currentMusic()).toBeNull()
    vi.advanceTimersByTime(2000)
    mark = ctx.sources.length
    vi.advanceTimersByTime(3000)
    expect(ctx.sources.length).toBe(mark) // scheduler stopped
    expectLevelsUnderUnity(ctx)
    expectEverySourceStops(ctx)
  })

  it('skips ahead instead of bursting after the clock jumps', () => {
    const ctx = fakeCtx()
    audio.setTension(0)
    audio.startMusic('table')
    vi.advanceTimersByTime(1000)
    vi.setSystemTime(Date.now() + 20_000) // 20 s pass with no timer callbacks (a sleeping laptop)
    const mark = ctx.sources.length
    vi.advanceTimersByTime(30)
    // 20 s of music would be hundreds of sources; a catch-up schedules only the next lookahead window.
    expect(ctx.sources.length - mark).toBeLessThan(40)
    audio.stopMusic(0)
    vi.advanceTimersByTime(500)
  })

  it('plays every track all the way through and round its loop with valid automation', () => {
    const ctx = fakeCtx()
    audio.setTension(0.5) // both bass lanes and the tension drums play
    for (const id of TRACK_IDS) {
      audio.startMusic(id)
      expect(audio.currentMusic()).toBe(id)
      const before = ctx.sources.length
      const c = compileTrack(id)
      const ms = Math.ceil((c.loopSteps + c.stepsPerBar * 2) * c.stepDur * 1000) // a full pass and into the loop
      for (let t = 0; t < ms; t += 1000) vi.advanceTimersByTime(1000)
      expect(ctx.sources.length - before, id).toBeGreaterThan(c.loopSteps / 4)
    }
    audio.stopMusic(0)
    audio.setTension(0)
    vi.advanceTimersByTime(3000)
    expectLevelsUnderUnity(ctx)
    expectEverySourceStops(ctx)
  })

  it('keeps the music clock running but silent while muted', () => {
    const ctx = fakeCtx()
    audio.startMusic('menu')
    vi.advanceTimersByTime(500)
    audio.setMuted(true)
    vi.advanceTimersByTime(200) // let notes scheduled before the mute pass
    const mark = ctx.sources.length
    vi.advanceTimersByTime(4000)
    expect(ctx.sources.length).toBe(mark)
    audio.setMuted(false)
    vi.advanceTimersByTime(2000)
    expect(ctx.sources.length).toBeGreaterThan(mark)
    audio.stopMusic(0)
    vi.advanceTimersByTime(500)
  })
})
