import { describe, expect, it } from 'vitest'
import {
  CONSOLE,
  DISCARD_SLOTS,
  HUMAN_EXPOSURES,
  MAX_DISCARDS,
  OPPONENT_EXPOSURES,
  RACK,
  TILE_H,
  TILE_W,
  WALLS,
  discardBox,
  discardSlot,
  rackXs,
  wallLines,
  wallPointAt,
  wallTiles,
  type RackGap,
} from './layout'
import { BUBBLES, COACH_STRIP, GARY_PANEL, LAST_CALL, MY_CARD, MUTE_TABLE, SEAT_CARDS, TWIST_TAG, bubbleBox, overlaps, pileKeepOut, type Box } from '../ui/hudLayout'
import { BLANK_CHOICES, JOKER_CHOICES, setSize } from '../engine/rules'

/** Every set size the table rules make: 152 to 160 tiles. */
const SET_SIZES = [...new Set(JOKER_CHOICES.flatMap((jokers) => BLANK_CHOICES.map((blanks) => setSize({ jokers, blanks }))))]

const wallBoxes = (total: number): Box[] =>
  wallTiles(0, 0, total).map((t) => {
    const w = t.rotation ? TILE_H : TILE_W
    const h = t.rotation ? TILE_W : TILE_H
    return { x: t.x - w / 2, y: t.y - h / 2 - WALLS.layerOffset, w, h: h + WALLS.layerOffset }
  })

describe('wallTiles', () => {
  it('lays out every tile of a full wall, two per stack', () => {
    expect(wallTiles(0, 0)).toHaveLength(152)
    expect(wallTiles(0, 152)).toHaveLength(0)
  })

  it('marks side-wall tiles whose near end the next stack covers', () => {
    const tiles = wallTiles(0, 0)
    for (const t of tiles) {
      const stack = Number(t.key.split('-')[1])
      // Only the side walls overlap, and the last stack of each has nothing in front of it.
      expect(t.covered, t.key).toBe(t.rotation !== 0 && stack < WALLS.stacks - 1)
    }
  })

  it('keeps covering the stack that is being served', () => {
    // From East at seat 0 the walls serve bottom, then left (seat 3). Take the left wall's first
    // five stacks and the sixth's top tile: its bottom tile is left, under a full seventh stack.
    const gone = WALLS.stacks * 2 + 5 * 2 + 1
    const tiles = wallTiles(0, gone)
    expect(tiles.some((t) => t.key === '3-5-t')).toBe(false)
    expect(tiles.find((t) => t.key === '3-5-b')!.covered).toBe(true)
    expect(tiles.some((t) => t.key === '3-4-b')).toBe(false)
  })
})

describe('walls for every set size', () => {
  it('has every size the table rules make, from 152 to 160', () => {
    expect(SET_SIZES.sort((a, b) => a - b)).toEqual([152, 154, 156, 158, 160])
  })

  it.each(SET_SIZES)('%i tiles: two to a stack, 19 or 20 stacks a wall, every tile laid out', (total) => {
    const lines = Object.values(wallLines(total))
    expect(lines.reduce((n, l) => n + l.stacks * 2, 0)).toBe(total)
    for (const l of lines) expect([19, 20]).toContain(l.stacks)
    expect(wallTiles(0, 0, total)).toHaveLength(total)
    expect(wallTiles(2, total, total)).toHaveLength(0)
    // The last tile served is in the last wall: the one in front of East's right-hand neighbor.
    const last = wallPointAt(0, total - 1, total)
    expect(last.x).toBeCloseTo(wallLines(total).right.x + TILE_H / 2)
  })

  it.each(SET_SIZES)('%i tiles: the walls stay in the standard walls\' frame, clear of the corner tags', (total) => {
    const frame = (boxes: Box[]) => ({
      x0: Math.min(...boxes.map((b) => b.x)),
      y0: Math.min(...boxes.map((b) => b.y)),
      x1: Math.max(...boxes.map((b) => b.x + b.w)),
      y1: Math.max(...boxes.map((b) => b.y + b.h)),
    })
    const standard = frame(wallBoxes(152))
    const here = frame(wallBoxes(total))
    expect(here.x0).toBeGreaterThanOrEqual(standard.x0)
    expect(here.y0).toBeGreaterThanOrEqual(standard.y0)
    expect(here.x1).toBeLessThanOrEqual(standard.x1)
    expect(here.y1).toBeLessThanOrEqual(standard.y1)
    // The side walls end where they always did, above the coach strip's row.
    const sideBottom = Math.max(...wallTiles(0, 0, total).filter((t) => t.rotation).map((t) => t.y + TILE_W / 2))
    expect(sideBottom).toBeLessThan(COACH_STRIP.y)
    const boxes = wallBoxes(total)
    const clashes: string[] = []
    for (let i = 0; i < boxes.length; i++) {
      for (const [name, box] of [['With a Twist', TWIST_TAG], ['Last Call', LAST_CALL], ['mute', MUTE_TABLE]] as const)
        if (overlaps(boxes[i], box)) clashes.push(`${name} / wall tile ${i}`)
    }
    expect(clashes).toEqual([])
    // Walls at right angles never cross (stacks along one wall overlap by design).
    const sides = Object.entries(wallLines(total))
    const boxesOf = (side: string) => wallTiles(0, 0, total).filter((t) => (t.rotation !== 0) === (side === 'left' || side === 'right'))
    expect(sides.length).toBe(4)
    for (const a of boxesOf('top')) for (const b of boxesOf('left')) {
      const ab = { x: a.x - TILE_W / 2, y: a.y - TILE_H / 2, w: TILE_W, h: TILE_H }
      const bb = { x: b.x - TILE_H / 2, y: b.y - TILE_W / 2, w: TILE_H, h: TILE_W }
      expect(overlaps(ab, bb)).toBe(false)
    }
  })
})

describe('the discard pile', () => {
  const pile = Array.from({ length: MAX_DISCARDS }, (_, i) => discardBox(discardSlot(i)))

  it('has a slot for every discard of the longest possible game', () => {
    // Today's wall of 152 leaves 99 to discard; Q6's largest (10 jokers, 6 blanks) leaves 107.
    expect(MAX_DISCARDS).toBeGreaterThanOrEqual(152 - 53)
    expect(DISCARD_SLOTS.length).toBeGreaterThanOrEqual(MAX_DISCARDS)
    expect(new Set(DISCARD_SLOTS.map((p) => `${p.x},${p.y}`)).size).toBe(DISCARD_SLOTS.length)
  })

  it('draws its tiles about 40% bigger than the walls, in rows of fewer than the old 20', () => {
    const [a, b] = DISCARD_SLOTS
    expect(discardBox(a).w / TILE_W).toBeCloseTo(1.4)
    expect(b.x - a.x).toBeGreaterThanOrEqual(discardBox(a).w)
    expect(new Set(DISCARD_SLOTS.filter((p) => p.y === a.y).map((p) => p.x)).size).toBeLessThan(20)
  })

  it.each(SET_SIZES)('stays inside the walls, even with every wall tile of %i still standing', (total) => {
    const walls: Box[] = wallTiles(0, 0, total).map((t) => {
      const w = t.rotation ? TILE_H : TILE_W
      const h = t.rotation ? TILE_W : TILE_H
      return { x: t.x - w / 2, y: t.y - h / 2, w, h }
    })
    const clashes = pile.flatMap((p, i) => (walls.some((w) => overlaps(p, w)) ? [i] : []))
    expect(clashes).toEqual([])
  })

  it('leaves the center console clear', () => {
    expect(pile.filter((p) => overlaps(p, CONSOLE))).toEqual([])
  })

  it('stays clear of the seat cards, the corner tags, Gary and the Game Night bubbles', () => {
    const hud: [string, Box][] = [
      ['your card', MY_CARD],
      ['mute', MUTE_TABLE],
      ['With a Twist', TWIST_TAG],
      ['Last Call', LAST_CALL],
      ['Gary panel', GARY_PANEL],
      ...([1, 2, 3] as const).flatMap((s): [string, Box][] => [
        [`night seat card ${s}`, SEAT_CARDS.night[s]],
        [`lesson seat card ${s}`, SEAT_CARDS.lesson[s]],
        [`night bubble ${s}`, bubbleBox(BUBBLES.night[s])],
      ]),
    ]
    expect(pileKeepOut().length).toBeGreaterThanOrEqual(hud.length)
    const clashes = hud.flatMap(([name, box]) => pile.flatMap((p, i) => (overlaps(p, box) ? [`${name} / discard ${i}`] : [])))
    expect(clashes).toEqual([])
  })

  it('stays clear of the racks and the exposures', () => {
    const bottom = Math.max(...pile.map((p) => p.y + p.h))
    const top = Math.min(...pile.map((p) => p.y))
    const left = Math.min(...pile.map((p) => p.x))
    const right = Math.max(...pile.map((p) => p.x + p.w))
    expect(bottom).toBeLessThan(HUMAN_EXPOSURES.y)
    expect(bottom).toBeLessThan(RACK.y - RACK.lift)
    expect(top).toBeGreaterThan(OPPONENT_EXPOSURES[2].y + TILE_H)
    // Side exposures: up to a kong plus spares, six tiles wide, from the side of the table inward.
    expect(left).toBeGreaterThan(OPPONENT_EXPOSURES[3].x + 6 * 25)
    expect(right).toBeLessThan(OPPONENT_EXPOSURES[1].x - 6 * 25)
  })
})

describe('your rack', () => {
  const W = TILE_W * RACK.scale

  it('keeps 14 tiles, with every kind of gap, between the status box and the buttons', () => {
    const widest: RackGap[] = ['none', 'group', 'group', 'group', 'group', 'group', 'group', 'none', 'leftover', 'none', 'none', 'none', 'none', 'apart']
    const xs = rackXs(widest)
    expect(xs).toHaveLength(14)
    expect(xs[0] - W / 2).toBeGreaterThanOrEqual(RACK.minX)
    expect(xs[13] + W / 2).toBeLessThanOrEqual(RACK.maxX)
    // Tiles never overlap, even squeezed.
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(RACK.step)
    expect(RACK.minX).toBeGreaterThanOrEqual(MY_CARD.x + MY_CARD.w)
  })

  it('sets the drawn tile apart with a gap', () => {
    const xs = rackXs(['none', 'none', 'none', 'apart'])
    expect(xs[3] - xs[2]).toBe(RACK.step + RACK.apartGap)
    expect(xs[1] - xs[0]).toBe(RACK.step)
  })
})
