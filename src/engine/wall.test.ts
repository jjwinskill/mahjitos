import { describe, expect, it } from 'vitest'
import { fullSet, KINDS, TILE_COUNT, tileName } from './tiles'
import { shuffleAndDeal } from './wall'

describe('tiles', () => {
  it('has 152 tiles: 4 of each suit tile, wind and dragon, 8 flowers, 8 jokers', () => {
    const set = fullSet()
    expect(set).toHaveLength(TILE_COUNT)
    for (const kind of KINDS) {
      expect(set.filter((k) => k === kind)).toHaveLength(kind === 'F' || kind === 'J' ? 8 : 4)
    }
  })

  it('names tiles the way players say them', () => {
    expect(tileName('b2')).toBe('Two Bam')
    expect(tileName('DW')).toBe('Soap')
    expect(tileName('N')).toBe('North')
  })
})

describe('the deal', () => {
  it('gives East 14 tiles, the others 13, and leaves 99 in the wall', () => {
    const deal = shuffleAndDeal({ rng: 42 }, 2)
    expect(deal.racks.map((r) => r.length)).toEqual([13, 13, 14, 13])
    expect(deal.wall).toHaveLength(99)
    const all = [...deal.wall, ...deal.racks.flat()].sort((a, b) => a - b)
    expect(all).toEqual(Array.from({ length: TILE_COUNT }, (_, i) => i))
  })

  it('is repeatable from the same seed', () => {
    expect(shuffleAndDeal({ rng: 7 }, 0)).toEqual(shuffleAndDeal({ rng: 7 }, 0))
  })
})
