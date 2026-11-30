import { describe, expect, it } from 'vitest'
import { JOKER_INDEX, kindIndex } from '../tiles'
import { CardError, expandVariant, loadCard, type ConcreteHand } from './expand'
import { analyze, countKinds, exposuresFit, isMahjongg } from './match'
import type { CardFile } from './types'

const testCard: CardFile = {
  id: 'test',
  name: 'Test Card',
  year: 2026,
  publisher: 'Test',
  ruleSet: 'big-card',
  sections: [
    {
      name: 'Like',
      lines: [
        {
          line: 1,
          value: 25,
          variants: [{ groups: ['FF', 'xxx:a', 'xxx:b', 'xxxx:c', 'DD:a'], vars: { x: { numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9] } } }],
        },
      ],
    },
    {
      name: 'Run',
      lines: [{ line: 1, value: 25, variants: [{ groups: ['11:a', '222:a', '3333:a', '444:a', '55:a'], run: true }] }],
    },
    {
      name: 'Winds',
      lines: [{ line: 1, value: 30, concealed: true, variants: [{ groups: ['NEWS', '111:a', '222:a', '333:a', 'F'] }] }],
    },
    {
      name: 'Quints',
      lines: [{ line: 1, value: 45, variants: [{ groups: ['11111:a', '22222:a', 'FFFF'] }] }],
    },
  ],
}

const card = loadCard(testCard)
const handsIn = (section: string) => card.hands.filter((h) => h.section === section)

/** The tiles of a concrete hand with naturals everywhere they can go, jokers only where needed. */
function naturalRack(hand: ConcreteHand): number[] {
  const tiles: number[] = []
  for (const u of hand.units) {
    const naturals = Math.min(u.count, u.jokers ? 4 : u.count)
    for (let i = 0; i < u.count; i++) tiles.push(i < naturals ? u.kind : JOKER_INDEX)
  }
  return tiles
}

describe('card expansion', () => {
  it('expands like-number hands across numbers and suits', () => {
    // 9 numbers x 6 ways to assign three colors to three suits
    expect(handsIn('Like')).toHaveLength(54)
  })

  it('expands runs across every legal shift and suit', () => {
    // 1-5 shifts to 5-9: 5 positions x 3 suits
    expect(handsIn('Run')).toHaveLength(15)
  })

  it('treats mixed words as visual groups without jokers', () => {
    const winds = handsIn('Winds')[0]
    const north = winds.units.find((u) => u.kind === kindIndex('N'))!
    expect(north).toEqual({ kind: kindIndex('N'), count: 1, jokers: false })
  })

  it('rejects hands that are not 14 tiles', () => {
    expect(() =>
      loadCard({ ...testCard, sections: [{ name: 'Bad', lines: [{ line: 1, value: 25, variants: [{ groups: ['FF', '111:a'] }] }] }] }),
    ).toThrow(CardError)
  })

  it('rejects undeclared variables', () => {
    expect(() => expandVariant({ groups: ['yyy:a'] }, 'test')).toThrow(/undeclared/)
  })
})

describe('Mah Jongg matching', () => {
  it('recognizes every concrete hand built from its own tiles', () => {
    for (const hand of card.hands) {
      expect(isMahjongg(hand, countKinds(naturalRack(hand)), []), hand.id).toBe(true)
    }
  })

  it('lets jokers fill pungs but not pairs', () => {
    const hand = handsIn('Like')[0]
    const tiles = naturalRack(hand)
    const pungTile = hand.units.find((u) => u.count === 3)!.kind
    const pairTile = hand.units.find((u) => u.count === 2 && !u.jokers)!.kind
    const withJokerInPung = [...tiles]
    withJokerInPung[withJokerInPung.indexOf(pungTile)] = JOKER_INDEX
    expect(isMahjongg(hand, countKinds(withJokerInPung), [])).toBe(true)
    const withJokerInPair = [...tiles]
    withJokerInPair[withJokerInPair.indexOf(pairTile)] = JOKER_INDEX
    expect(isMahjongg(hand, countKinds(withJokerInPair), [])).toBe(false)
  })

  it('needs jokers to make a quint', () => {
    const hand = handsIn('Quints')[0]
    const tiles = naturalRack(hand)
    expect(tiles.filter((t) => t === JOKER_INDEX)).toHaveLength(2)
    expect(isMahjongg(hand, countKinds(tiles), [])).toBe(true)
  })

  it('matches with an exposure taking its unit', () => {
    const hand = handsIn('Like')[0]
    const pung = hand.units.find((u) => u.count === 3)!
    const rest = naturalRack(hand)
    for (let i = 0; i < 3; i++) rest.splice(rest.indexOf(pung.kind), 1)
    const exposure = { kind: pung.kind, size: 3, jokers: 1 }
    expect(isMahjongg(hand, countKinds(rest), [exposure])).toBe(true)
    // A kong exposure can't stand in for a pung.
    expect(exposuresFit(hand, [{ kind: pung.kind, size: 4, jokers: 0 }])).toBe(false)
  })

  it('never lets a concealed hand have exposures', () => {
    const hand = handsIn('Winds')[0]
    const pung = hand.units.find((u) => u.count === 3)!
    expect(exposuresFit(hand, [{ kind: pung.kind, size: 3, jokers: 0 }])).toBe(false)
  })
})

describe('tiles away', () => {
  it('counts the missing tiles and what is needed', () => {
    const hand = handsIn('Run')[0]
    const tiles = naturalRack(hand)
    const missing = tiles.pop()!
    const result = analyze(hand, countKinds(tiles), [])
    expect(result.away).toBe(1)
    expect(result.needNatural[missing] + result.needAny[missing]).toBe(1)
  })

  it('counts jokers toward open pung slots', () => {
    const hand = handsIn('Like')[0]
    const tiles = naturalRack(hand)
    const pung = hand.units.find((u) => u.count === 3)!.kind
    tiles.splice(tiles.indexOf(pung), 1)
    expect(analyze(hand, countKinds([...tiles, JOKER_INDEX]), []).away).toBe(0)
  })

  it('marks a hand impossible when a needed single is all used up', () => {
    const hand = handsIn('Winds')[0]
    const tiles = naturalRack(hand).filter((k) => k !== kindIndex('N'))
    const unseen = new Int8Array(40).fill(4)
    unseen[kindIndex('N')] = 0
    expect(analyze(hand, countKinds(tiles), [], unseen).away).toBe(Infinity)
  })
})

describe('distance (fast tiles-away)', () => {
  it('agrees with analyze on every hand for random racks', async () => {
    const { distance } = await import('./match')
    let seed = 3
    const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
    for (let trial = 0; trial < 200; trial++) {
      const tiles = Array.from({ length: 13 }, () => Math.floor(rand() * 36))
      const counts = countKinds(tiles)
      const unseen = new Int8Array(36).fill(3)
      for (const h of card.hands) {
        expect(distance(h, counts, [])).toBe(analyze(h, counts, []).away)
        expect(distance(h, counts, [], unseen)).toBe(analyze(h, counts, [], unseen).away)
      }
    }
  })
})
