import { describe, expect, it } from 'vitest'
import { KINDS, type Kind } from '../engine/tiles'
import type { PixelImage } from './pixels'
import { pipsOf } from './suits'
import { suitLayer, tileFace } from './tileArt'
import {
  ARCADE,
  BIGFOOT,
  CLASSIC,
  EMERALD_CITY,
  EVERGREEN,
  FIRST_JOKERLESS,
  FRAZZLE,
  GOLD,
  GREENHOUSE,
  IKE,
  KAPOW,
  LENIN,
  MAHJITOS,
  NEON,
  ORBIT,
  PEPPERMINT,
  STARRY_NIGHT,
  TEN_MAHJONGGS,
  TROLL,
  VIZIGE,
  type TileSet,
} from './tileSets'

// Tile sets, part 2b (docs/plan-qol.md, Q9 and Q10; QoL round 7): the milestone and achievement
// sets get suits and honors of their own, and the seven newcomers get signature sets. The shared
// readability tests (tileArt.test.ts) cover pips, contrast and backs for every set; these check
// that each of the fourteen really draws its own, and that no two look alike.

const MILESTONE_AND_ACHIEVEMENT = [FIRST_JOKERLESS, TEN_MAHJONGGS, GOLD, PEPPERMINT, ARCADE, GREENHOUSE, STARRY_NIGHT]
const NEWCOMERS = [VIZIGE, TROLL, BIGFOOT, FRAZZLE, IKE, KAPOW, LENIN]
const FOURTEEN = [...MILESTONE_AND_ACHIEVEMENT, ...NEWCOMERS]
const STYLE_SETS = [CLASSIC, MAHJITOS, EVERGREEN, EMERALD_CITY, NEON, ORBIT]

const DRAWN = KINDS.filter((k) => k !== 'F' && k !== 'J')
const PIP_KINDS = KINDS.filter((k) => pipsOf(k).length > 0 && k !== 'd1')
const CRAKS = KINDS.filter((k) => k.startsWith('c'))
const WINDS: Kind[] = ['N', 'E', 'W', 'S']

function maskOf(img: PixelImage): boolean[] {
  return Array.from({ length: img.w * img.h }, (_, i) => img.data[i * 4 + 3] > 0)
}

/** Shared pixels over pixels in either (0 to 1): 1 means the same shape. */
function overlap(a: boolean[], b: boolean[]): number {
  let both = 0
  let either = 0
  a.forEach((v, i) => {
    if (v && b[i]) both++
    if (v || b[i]) either++
  })
  return either ? both / either : 0
}

const masks = new Map<string, boolean[]>()
const mask = (set: TileSet, kind: Kind) => {
  const key = `${set.id}:${kind}`
  if (!masks.has(key)) masks.set(key, maskOf(suitLayer(kind, set)))
  return masks.get(key)!
}
const meanOverlap = (a: TileSet, b: TileSet, kinds: readonly Kind[]) =>
  kinds.reduce((sum, k) => sum + overlap(mask(a, k), mask(b, k)), 0) / kinds.length

/** Each of the fourteen against every other one of them and against the six style sets. */
const PAIRS = FOURTEEN.flatMap((a, i) => [...FOURTEEN.slice(i + 1), ...STYLE_SETS].map((b) => [`${a.id} / ${b.id}`, a, b] as const))

describe('the milestone, achievement and newcomer sets', () => {
  it.each(FOURTEEN.map((s) => [s.id, s] as const))('%s draws its own suits and honors', (_, set) => {
    const hooks = Object.keys(set.suits ?? {})
    for (const hook of ['bam', 'crak', 'dot', 'dragon', 'oneBam', 'wind']) expect(hooks, hook).toContain(hook)
    // Every suit tile, wind and dragon differs from what Classic's drawings make in the same colors.
    const plain: TileSet = { ...set, suits: undefined }
    for (const kind of DRAWN) expect(suitLayer(kind, set).data.join(','), kind).not.toBe(suitLayer(kind, plain).data.join(','))
  })

  it.each(PAIRS)("%s don't draw nearly the same pips", (_, a, b) => {
    expect(meanOverlap(a, b, PIP_KINDS)).toBeLessThan(0.85)
  })

  it.each(PAIRS)('%s draw their own pictures, Craks, winds and dragons', (_, a, b) => {
    for (const kind of ['b1', 'd1', 'DR', 'DG', 'DW'] as const) expect(overlap(mask(a, kind), mask(b, kind)), kind).toBeLessThan(0.8)
    expect(meanOverlap(a, b, CRAKS), 'Craks').toBeLessThan(0.8)
    expect(meanOverlap(a, b, WINDS), 'winds').toBeLessThan(0.8)
  })
})

describe("the newcomers' signature sets", () => {
  it('are named for the newcomers and earned by finishing a Game Night ahead of them', () => {
    expect(NEWCOMERS.map((s) => [s.id, s.name])).toEqual([
      ['vizige', 'Vizige'],
      ['troll', 'The Troll'],
      ['bigfoot', 'The Bigfoot'],
      ['frazzle', 'Dr. Frazzle Heron'],
      ['ike', 'Ike Isotope'],
      ['kapow', 'Captain Kapow'],
      ['lenin', 'Comrade Lenin'],
    ])
    for (const set of NEWCOMERS) expect(set.unlock).toEqual({ kind: 'beat', character: set.id })
  })

  it('each have a material of their own, under the glyphs', () => {
    const textures = NEWCOMERS.map((s) => s.faceTexture)
    expect(new Set(textures).size).toBe(NEWCOMERS.length)
    for (const set of NEWCOMERS) {
      const bare: TileSet = { ...set, id: `${set.id}-bare`, faceTexture: undefined }
      expect(tileFace('d5', set).data.join(','), set.id).not.toBe(tileFace('d5', bare).data.join(','))
    }
  })

  it('draw their joker, flower and back by name, like every built-in set', () => {
    for (const set of NEWCOMERS) {
      expect(typeof set.joker, set.id).toBe('string')
      expect(typeof set.flower, set.id).toBe('string')
      expect(typeof set.backMotif, set.id).toBe('string')
    }
  })
})
