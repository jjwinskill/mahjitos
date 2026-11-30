import { rollDie, shuffle, type RngHolder } from './rng'
import { rightOf, type Seat } from './seats'
import { TILE_COUNT } from './tiles'

export interface Deal {
  /** Tile ids still in the wall, in the order they will be picked. */
  wall: number[]
  /** Concealed tile ids for each seat: East gets 14, the others 13. */
  racks: number[][]
  /** East's dice roll for breaking the wall (for the table animation). */
  dice: [number, number]
}

/**
 * Shuffles every tile (152, or more with the extra jokers and blanks some tables add) and deals
 * them as the League describes: East takes 4, then each player to the right takes 4, three times
 * round; then East takes 2 and the others 1 each. The wall keeps the rest, so extra tiles make it
 * longer. The physical wall layout is only for animation; picking order is what the rules need.
 */
export function shuffleAndDeal(holder: RngHolder, east: Seat, tileCount = TILE_COUNT): Deal {
  const wall = shuffle(
    holder,
    Array.from({ length: tileCount }, (_, i) => i),
  )
  const dice: [number, number] = [rollDie(holder), rollDie(holder)]
  const racks: number[][] = [[], [], [], []]
  const order: Seat[] = [east, rightOf(east), rightOf(rightOf(east)), rightOf(rightOf(rightOf(east)))]
  let next = 0
  const take = (seat: Seat, n: number) => {
    racks[seat].push(...wall.slice(next, next + n))
    next += n
  }
  for (let round = 0; round < 3; round++) for (const seat of order) take(seat, 4)
  take(order[0], 2)
  for (const seat of order.slice(1)) take(seat, 1)
  return { wall: wall.slice(next), racks, dice }
}
