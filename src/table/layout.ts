import { leftOf, rightOf, type Seat } from '../engine/seats'
import type { SeatView } from '../engine/game/view'
import { TILE_COUNT } from '../engine/tiles'
import { pileKeepOut, type Box } from '../ui/hudLayout'

export interface Point {
  x: number
  y: number
}

/**
 * Where everything sits on the 1280 x 720 stage. Tile art is 24 x 32; the human rack draws it
 * at 2x, everything else at 1x. Seat 0 is the human at the bottom; 1 right, 2 across, 3 left.
 */
export const TILE_W = 24
export const TILE_H = 32

export const RACK = {
  scale: 2,
  step: 50,
  y: 604,
  centerX: 600,
  lift: 14,
  /** Extra space before the drawn tile and the Charleston group, which sit apart on the right. */
  apartGap: 22,
  /** After a hand sort: between the hand's groups, and before the leftover tiles. */
  groupGap: 8,
  leftoverGap: 22,
  /** The rack never grows past this (the status box on the left, the buttons on the right). */
  minX: 250,
  maxX: 1016,
}

export type { RackGap } from '../game/rackOrder'
import type { RackGap } from '../game/rackOrder'

/**
 * Where each tile on your rack sits (its center x), given the space before each one. Centered on
 * RACK.centerX; if the gaps would push it past RACK.minX or RACK.maxX they shrink, then it slides.
 */
export function rackXs(gaps: RackGap[]): number[] {
  const W = TILE_W * RACK.scale
  const size: Record<RackGap, number> = { none: 0, group: RACK.groupGap, leftover: RACK.leftoverGap, apart: RACK.apartGap }
  const tiles = gaps.length ? gaps.length * RACK.step - (RACK.step - W) : 0
  const extra = gaps.reduce((n, g) => n + size[g], 0)
  const room = RACK.maxX - RACK.minX
  const squeeze = extra > 0 && tiles + extra > room ? Math.max(0, (room - tiles) / extra) : 1
  const width = tiles + extra * squeeze
  const left = Math.min(RACK.maxX - width, Math.max(RACK.minX, RACK.centerX - width / 2))
  const xs: number[] = []
  let x = left
  gaps.forEach((g, i) => {
    if (i > 0) x += RACK.step
    x += size[g] * squeeze
    xs.push(x + W / 2)
  })
  return xs
}

export const HUMAN_EXPOSURES = { x: 330, y: 556, step: 25, groupGap: 10 }

/**
 * The discard pile, inside the walls: tiles 40% bigger than the walls', in rows of 18. Slots that
 * would sit on the center console or under a seat card or speech bubble stay empty (DISCARD_SLOTS).
 */
export const DISCARDS = { scale: 1.4, x: 342, y: 150, cols: 18, rows: 7, step: 35, rowStep: 45 }

/** The longest game's pile: the largest wall (10 jokers and 6 blanks, 160 tiles) less the 53 dealt. */
export const MAX_DISCARDS = 107

/** The automatic table's console in the middle (TableConsole), with a little room around it. */
export const CONSOLE: Box = { x: 640 - 46, y: 340 - 48, w: 92, h: 92 }

/** A tile's box in the pile, from its center. */
export function discardBox(p: Point): Box {
  const w = TILE_W * DISCARDS.scale
  const h = TILE_H * DISCARDS.scale
  return { x: p.x - w / 2, y: p.y - h / 2, w, h }
}

function overlapsBox(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/**
 * Every slot of the pile in filling order, skipping the console and the HUD: left to right, top to
 * bottom from the second row, and the top row last (seat cards and bubbles leave it short).
 */
export const DISCARD_SLOTS: Point[] = (() => {
  const keepOut = [CONSOLE, ...pileKeepOut()]
  const out: Point[] = []
  for (const r of [...Array.from({ length: DISCARDS.rows - 1 }, (_, i) => i + 1), 0])
    for (let c = 0; c < DISCARDS.cols; c++) {
      const p = {
        x: DISCARDS.x + c * DISCARDS.step + (TILE_W * DISCARDS.scale) / 2,
        y: DISCARDS.y + r * DISCARDS.rowStep + (TILE_H * DISCARDS.scale) / 2,
      }
      if (!keepOut.some((k) => overlapsBox(discardBox(p), k))) out.push(p)
    }
  return out
})()

/** Where the i-th discard sits (its center). Past the last slot (never in a real game) tiles stack on the first rows. */
export function discardSlot(i: number): Point {
  const p = DISCARD_SLOTS[i % DISCARD_SLOTS.length]
  const layer = Math.floor(i / DISCARD_SLOTS.length)
  return { x: p.x + layer * 4, y: p.y - layer * 4 }
}

/** Face-down racks of the opponents. */
export const OPPONENT_RACKS: Record<1 | 2 | 3, { x: number; y: number; dx: number; dy: number; rotation: number }> = {
  2: { x: 0, y: 8, dx: 26, dy: 0, rotation: 0 },
  1: { x: 1236, y: 0, dx: 0, dy: 26, rotation: -Math.PI / 2 },
  3: { x: 44, y: 0, dx: 0, dy: 26, rotation: Math.PI / 2 },
}

/** Exposures stay upright for everyone so they're easy to read. Groups lay out as rows. */
export const OPPONENT_EXPOSURES: Record<1 | 2 | 3, { x: number; y: number; align: 'center' | 'left' | 'right'; rowStep: number }> = {
  2: { x: 640, y: 48, align: 'center', rowStep: 0 },
  1: { x: 1206, y: 180, align: 'right', rowStep: 40 },
  3: { x: 74, y: 180, align: 'left', rowStep: 40 },
}

/** The four walls, as rows of two-tile stacks around the discards (19 a wall for the standard 152). */
export const WALLS = {
  stacks: 19,
  top: { x: 412, y: 104, dx: 24, dy: 0, rotation: 0 },
  bottom: { x: 412, y: 476, dx: 24, dy: 0, rotation: 0 },
  left: { x: 300, y: 138, dx: 0, dy: 18, rotation: Math.PI / 2 },
  right: { x: 980, y: 138, dx: 0, dy: 18, rotation: Math.PI / 2 },
  layerOffset: 5,
}

/**
 * Whether a side-wall tile has its near end under the next stack, so it should be drawn with the
 * covered back (tileBackCovered). Side walls space their stacks 18px apart, closer than a tile
 * turned a quarter is tall (24px): a stack's top tile shows its first 18 rows when the next stack
 * still has its top tile, and a lone bottom tile does the same under a lone bottom tile.
 */
export function coveredInWall(rotation: number, layer: 'top' | 'bottom', next: { top: boolean; bottom: boolean }): boolean {
  if (!rotation) return false
  return layer === 'top' ? next.top : next.top || next.bottom
}

export interface WallTile {
  key: string
  x: number
  y: number
  rotation: number
  covered: boolean
}

export type WallSide = 'bottom' | 'right' | 'top' | 'left'

export interface WallLine {
  stacks: number
  x: number
  y: number
  dx: number
  dy: number
  rotation: number
}

/**
 * The walls for a set of `total` tiles. The standard 152 make four walls of 19 stacks; the extra
 * jokers and blanks of the table rules (up to 160 tiles) add a stack to the bottom wall, then the
 * top, the right and the left, as tables lay them out. A longer top or bottom wall starts half a
 * tile further left, so it stays centered; a longer side wall starts a stack higher, so its end
 * stays clear of the coach strip under the bottom wall.
 */
export function wallLines(total = TILE_COUNT): Record<WallSide, WallLine> {
  const extra = Math.max(0, Math.ceil(total / 2) - 4 * WALLS.stacks)
  const order: WallSide[] = ['bottom', 'top', 'right', 'left']
  const out = {} as Record<WallSide, WallLine>
  for (const side of order) {
    const base = WALLS[side]
    const more = Math.floor(extra / 4) + (order.indexOf(side) < extra % 4 ? 1 : 0)
    out[side] = {
      stacks: WALLS.stacks + more,
      x: base.rotation ? base.x : base.x - (more * base.dx) / 2,
      y: base.rotation ? base.y - more * base.dy : base.y,
      dx: base.dx,
      dy: base.dy,
      rotation: base.rotation,
    }
  }
  return out
}

/** Every tile still in the walls, in drawing order, once `gone` tiles have left them. */
export function wallTiles(east: Seat, gone: number, total = TILE_COUNT): WallTile[] {
  const out: WallTile[] = []
  const lines = wallLines(total)
  let base = 0
  for (const seat of wallOrder(east)) {
    const wall = lines[wallOfSeat(seat)]
    // Tiles leave from the start of the serving order, top layer of each stack first.
    const start = base
    base += wall.stacks * 2
    const present = (stack: number) => ({
      top: stack < wall.stacks && start + stack * 2 >= gone,
      bottom: stack < wall.stacks && start + stack * 2 + 1 >= gone,
    })
    for (let stack = 0; stack < wall.stacks; stack++) {
      const here = present(stack)
      const next = present(stack + 1)
      const x = wall.x + stack * wall.dx + (wall.rotation ? TILE_H / 2 : TILE_W / 2)
      const y = wall.y + stack * wall.dy + (wall.rotation ? TILE_W / 2 : TILE_H / 2)
      if (here.bottom) out.push({ key: `${seat}-${stack}-b`, x, y, rotation: wall.rotation, covered: coveredInWall(wall.rotation, 'bottom', next) })
      if (here.top) out.push({ key: `${seat}-${stack}-t`, x, y: y - WALLS.layerOffset, rotation: wall.rotation, covered: coveredInWall(wall.rotation, 'top', next) })
    }
  }
  return out
}

/** Which wall is in front of which seat. */
export function wallOfSeat(seat: Seat): WallSide {
  return (['bottom', 'right', 'top', 'left'] as const)[seat]
}

/** Walls are served clockwise from East: East's own, then the one to East's left, and so on. */
export function wallOrder(east: Seat): Seat[] {
  return [east, leftOf(east), leftOf(leftOf(east)), rightOf(east)]
}

/** Where each seat's tiles come from when they throw or lay them down: the middle of their rack. */
export const SEAT_ORIGIN: Record<Seat, Point> = {
  0: { x: 600, y: 636 },
  1: { x: 1236, y: 340 },
  2: { x: 640, y: 24 },
  3: { x: 44, y: 340 },
}

/** The stage position of the next stack the wall serves from (where a pick comes from). */
export function wallPoint(view: SeatView): Point {
  const total = view.tileCount ?? TILE_COUNT
  return wallPointAt(view.east, Math.max(0, total - view.wallCount - 1), total)
}

/** The stage position of the stack holding the `gone`-th tile in serving order. */
export function wallPointAt(east: Seat, gone: number, total = TILE_COUNT): Point {
  const lines = wallLines(total)
  const order = wallOrder(east).map((seat) => lines[wallOfSeat(seat)])
  let stack = Math.floor(gone / 2)
  let wallIndex = 0
  while (wallIndex < 3 && stack >= order[wallIndex].stacks) stack -= order[wallIndex++].stacks
  const wall = order[wallIndex]
  return {
    x: wall.x + stack * wall.dx + (wall.rotation ? TILE_H / 2 : TILE_W / 2),
    y: wall.y + stack * wall.dy + (wall.rotation ? TILE_W / 2 : TILE_H / 2),
  }
}

