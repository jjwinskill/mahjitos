import { describe, expect, it } from 'vitest'
import { fixtureCard as card, playState } from '../engine/game/fixtures'
import { viewFor, viewShapes } from '../engine/game/view'
import { KINDS, type Kind } from '../engine/tiles'
import { closestHands } from './coach'
import {
  LEFTOVER,
  dealtRack,
  handLayout,
  handWords,
  placeTile,
  rackGaps,
  rackTiles,
  sortByHand,
  sortBySuit,
  syncRack,
  type RackState,
} from './rackOrder'

/** Tiles numbered from 1 in the order given, and a lookup from id to kind. */
function tilesOf(kinds: Kind[]) {
  const tiles = kinds.map((kind, i) => ({ id: i + 1, kind }))
  const kindOf = (id: number) => tiles[id - 1].kind
  return { tiles, kindOf, ids: tiles.map((t) => t.id) }
}

const kindsIn = (ids: number[], kindOf: (id: number) => Kind) => ids.map(kindOf)

describe('sorting by suit', () => {
  it('deals in suit order: Bams, Craks, Dots by number, then winds, dragons, flowers, jokers', () => {
    const { ids, kindOf } = tilesOf(['c3', 'b1', 'J', 'N', 'b9', 'F', 'DR', 'd5'])
    const rack = dealtRack(ids, kindOf)
    expect(kindsIn(rack.order, kindOf)).toEqual(['b1', 'b9', 'c3', 'd5', 'N', 'DR', 'F', 'J'])
    expect(rack.sort).toBe('suit')
  })

  it('sorts every tile, the ones sitting apart included', () => {
    const { ids, kindOf } = tilesOf(['d5', 'b1', 'c3', 'b2', 'N'])
    let rack = dealtRack(ids.slice(0, 2), kindOf)
    rack = syncRack(rack, ids.slice(0, 4), kindOf, { received: [3, 4] })
    rack = syncRack(rack, ids, kindOf, { drew: 5, settleIncoming: true })
    rack = placeTile(rack, 1, 0)
    const sorted = sortBySuit(rack, kindOf)
    expect(kindsIn(sorted.order, kindOf)).toEqual(['b1', 'b2', 'c3', 'd5', 'N'])
    expect(sorted).toMatchObject({ drawn: null, incoming: [], placed: [], groups: {}, sort: 'suit' })
  })
})

describe('a hand sort', () => {
  // Year #1 is 2026:a 222:b 666:c DDDD:a: a group of four singles, two pungs and a kong.
  const year = card.hands.find((h) => h.section === 'Year')!
  const unitKinds = year.units.map((u) => KINDS[u.kind] as Kind)
  const [two, soap, , six, b2, c6, dragon] = [unitKinds[0], unitKinds[1], unitKinds[2], unitKinds[3], unitKinds[4], unitKinds[5], unitKinds[6]]

  it('splits the hand along its printed groups', () => {
    expect(handWords(card, year)).toEqual([4, 3, 3, 4])
  })

  it("lays out the hand's groups in card order, with the leftovers in suit order on the right", () => {
    // Held: the year's 2, 0 and 6, two of the second suit's 2s, a joker, one dragon, and three strays.
    const { tiles, kindOf } = tilesOf(['N', dragon, six, b2, 'J', two, 'F', soap, b2, 'b9'])
    const layout = handLayout(year, tiles, [], handWords(card, year))
    expect(layout.groups.map((g) => kindsIn(g, kindOf))).toEqual([[two, soap, six], [b2, b2, 'J'], [dragon]])
    expect(kindsIn(layout.leftovers, kindOf)).toEqual(['b9', 'N', 'F'])
  })

  it('puts jokers only in groups jokers may fill, first come first served in card order', () => {
    const { tiles, kindOf } = tilesOf(['J', 'J', two, c6])
    const layout = handLayout(year, tiles, [], handWords(card, year))
    // The singles group takes no joker; the 222 pung takes both, so the 666 pung has only its natural.
    expect(layout.groups.map((g) => kindsIn(g, kindOf))).toEqual([[two], ['J', 'J'], [c6]])
    expect(layout.leftovers).toEqual([])
  })

  it('keeps spare jokers with the hand, never with the likely discards', () => {
    const { tiles, kindOf } = tilesOf(['J', 'J', 'J', 'J', 'J', 'J', 'J', 'J', 'J', 'J', 'J', two])
    const layout = handLayout(year, tiles, [], handWords(card, year))
    expect(kindsIn(layout.leftovers, kindOf)).toEqual([])
    expect(layout.groups.flat()).toHaveLength(12)
  })

  it('skips a group your exposure already made', () => {
    const { tiles, kindOf } = tilesOf([b2, two, c6])
    const exposed = [{ kind: year.units[4].kind, size: 3, jokers: 0 }]
    const layout = handLayout(year, tiles, exposed, handWords(card, year))
    expect(layout.groups.map((g) => kindsIn(g, kindOf))).toEqual([[two], [c6]])
    expect(kindsIn(layout.leftovers, kindOf)).toEqual([b2])
  })

  it("uses exactly the tiles the Coach counts toward each closest hand", () => {
    const s = playState([['b1', 'b2', 'b2', 'b3', 'b3', 'b3', 'J', 'F', 'F', 'N', 'E', 'c7', 'd9'], [], [], []], { turn: 1 })
    const view = viewFor(s, 0)
    const hands = closestHands(card, view, 3)
    expect(hands.length).toBeGreaterThan(0)
    for (const c of hands) {
      const layout = handLayout(c.hand, view.rack, viewShapes(view), handWords(card, c.hand))
      expect(layout.groups.flat().length, c.hand.id).toBe(14 - c.away)
      expect(layout.groups.flat().length + layout.leftovers.length).toBe(view.rack.length)
    }
  })

  it('sets the leftovers apart, with a smaller space between groups', () => {
    const { tiles } = tilesOf(['N', six, two, 'J', b2])
    const rack = sortByHand(handLayout(year, tiles, [], handWords(card, year)))
    expect(rack.sort).toBe('hand')
    expect(rackGaps(rack)).toEqual(['none', 'none', 'group', 'none', 'leftover'])
    expect(rack.groups[1]).toBe(LEFTOVER)
  })
})

describe('when new tiles join', () => {
  const { ids, kindOf } = tilesOf(['b1', 'b5', 'c3', 'd2', 'd8', 'N', 'b3', 'd5', 'F', 'b9'])

  it('slots a tile you leave alone into suit order after a suit sort', () => {
    const rack = syncRack(dealtRack(ids.slice(0, 6), kindOf), ids.slice(0, 7), kindOf)
    expect(kindsIn(rack.order, kindOf)).toEqual(['b1', 'b3', 'b5', 'c3', 'd2', 'd8', 'N'])
  })

  it("never moves a tile you placed yourself", () => {
    // Drag the 8 Dot to the far left and the 1 Bam to the far right, then two tiles join.
    let rack = dealtRack(ids.slice(0, 6), kindOf)
    rack = placeTile(rack, 5, 0)
    rack = placeTile(rack, 1, 99)
    rack = syncRack(rack, [...ids.slice(0, 6), 7, 8], kindOf)
    expect(kindsIn(rack.order, kindOf)).toEqual(['d8', 'b3', 'b5', 'c3', 'd2', 'd5', 'N', 'b1'])
  })

  it('puts tiles you leave alone at the right end after a hand sort', () => {
    const year = card.hands.find((h) => h.section === 'Year')!
    let rack = sortByHand(handLayout(year, ids.slice(0, 6).map((id) => ({ id, kind: kindOf(id) }))))
    const before = [...rack.order]
    rack = syncRack(rack, [...ids.slice(0, 6), 9, 7], kindOf)
    expect(rack.order.slice(0, 6)).toEqual(before)
    expect(kindsIn(rack.order.slice(6), kindOf)).toEqual(['b3', 'F'])
    expect(rack.groups[7]).toBe(LEFTOVER)
  })

  it('drops tiles that left, along with what it knew about them', () => {
    let rack = placeTile(dealtRack(ids.slice(0, 4), kindOf), 3, 0)
    rack = syncRack(rack, [1, 2, 4], kindOf)
    expect(rack.order).toEqual([1, 2, 4])
    expect(rack.placed).toEqual([])
  })
})

describe('the drawn tile', () => {
  const { ids, kindOf } = tilesOf(['b1', 'c3', 'd2', 'b2'])
  const start = (): RackState => syncRack(dealtRack(ids.slice(0, 3), kindOf), ids, kindOf, { drew: 4 })

  it('sits apart at the right end', () => {
    const rack = start()
    expect(rack.drawn).toBe(4)
    expect(rack.order).not.toContain(4)
    expect(rackTiles(rack)).toEqual([1, 2, 3, 4])
    expect(rackGaps(rack)).toEqual(['none', 'none', 'none', 'apart'])
  })

  it('can be thrown straight from there', () => {
    const rack = syncRack(start(), ids.slice(0, 3), kindOf, { settleDrawn: true })
    expect(rack.drawn).toBeNull()
    expect(rack.order).toEqual([1, 2, 3])
  })

  it('joins by your last sort when you throw something else', () => {
    const rack = syncRack(start(), [1, 3, 4], kindOf, { settleDrawn: true })
    expect(rack.drawn).toBeNull()
    expect(kindsIn(rack.order, kindOf)).toEqual(['b1', 'b2', 'd2'])
  })

  it('can be dragged into place', () => {
    const rack = placeTile(start(), 4, 0)
    expect(rack.drawn).toBeNull()
    expect(rack.order).toEqual([4, 1, 2, 3])
    expect(rack.placed).toEqual([4])
  })
})

describe('the Charleston group', () => {
  const { ids, kindOf } = tilesOf(['b1', 'b4', 'c3', 'd2', 'N', 'F', 'c9', 'd7', 'b6', 'DG', 'S'])
  const dealt = dealtRack(ids.slice(0, 5), kindOf)
  // Pass 3 tiles (b1, b4, c3) and receive F, c9, d7.
  const afterFirst = syncRack(dealt, [4, 5, 6, 7, 8], kindOf, { received: [6, 7, 8] })

  it('sits apart as its own group of three', () => {
    expect(afterFirst.order).toEqual([4, 5])
    expect(afterFirst.incoming).toEqual([6, 7, 8])
    expect(rackGaps(afterFirst)).toEqual(['none', 'none', 'apart', 'none', 'none'])
  })

  it('can be passed straight on, and the rest stay in the group', () => {
    const passed = syncRack(afterFirst, [4, 5, 8], kindOf)
    expect(passed.incoming).toEqual([8])
    expect(passed.order).toEqual([4, 5])
  })

  it('joins the rack when the next pass brings a new group', () => {
    // Pass d2, F, c9; receive b6, DG, S. The d7 left behind joins in suit order.
    const next = syncRack(afterFirst, [5, 8, 9, 10, 11], kindOf, { received: [9, 10, 11] })
    expect(kindsIn(next.order, kindOf)).toEqual(['d7', 'N'])
    expect(next.incoming).toEqual([9, 10, 11])
  })

  it('joins the rack once play gets going', () => {
    const settled = syncRack(afterFirst, [4, 5, 6, 7, 8], kindOf, { settleIncoming: true })
    expect(kindsIn(settled.order, kindOf)).toEqual(['c9', 'd2', 'd7', 'N', 'F'])
    expect(settled.incoming).toEqual([])
  })

  it('lets you drag a tile out of the group into the rack', () => {
    const placed = placeTile(afterFirst, 7, 0)
    expect(placed.order).toEqual([7, 4, 5])
    expect(placed.incoming).toEqual([6, 8])
  })
})
