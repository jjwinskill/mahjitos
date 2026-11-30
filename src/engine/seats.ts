/**
 * Seats around the table, numbered counterclockwise as seen from above: 0 is the bottom of the
 * screen, 1 is on 0's right, 2 across, 3 on 0's left. Play passes to the right (0 -> 1 -> 2 -> 3),
 * which is counterclockwise, as in the League's rules.
 */
export type Seat = 0 | 1 | 2 | 3
export const SEATS: readonly Seat[] = [0, 1, 2, 3]

export const rightOf = (s: Seat): Seat => ((s + 1) % 4) as Seat
export const acrossFrom = (s: Seat): Seat => ((s + 2) % 4) as Seat
export const leftOf = (s: Seat): Seat => ((s + 3) % 4) as Seat

/** Seats in turn order after `from`, not including `from`. */
export function seatsAfter(from: Seat): Seat[] {
  return [rightOf(from), acrossFrom(from), leftOf(from)]
}

/** How many turns after `from` the seat `to` comes (1 to 3). */
export function turnDistance(from: Seat, to: Seat): number {
  return (to - from + 4) % 4
}
