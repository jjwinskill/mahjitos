/**
 * Seeded random numbers (mulberry32). The state is a plain number so it lives inside the
 * serializable game state: the same seed replays the same game.
 */
export interface RngHolder {
  rng: number
}

/** Returns a float in [0, 1) and advances the holder's state. */
export function nextFloat(holder: RngHolder): number {
  let t = (holder.rng = (holder.rng + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Integer in [0, n). */
export function nextInt(holder: RngHolder, n: number): number {
  return Math.floor(nextFloat(holder) * n)
}

export function pick<T>(holder: RngHolder, items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick from empty list')
  return items[nextInt(holder, items.length)]
}

/** Fisher-Yates shuffle in place. */
export function shuffle<T>(holder: RngHolder, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = nextInt(holder, i + 1)
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

export function rollDie(holder: RngHolder): number {
  return 1 + nextInt(holder, 6)
}

/** A fresh seed from the clock and Math.random, for new games. */
export function freshSeed(): number {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) | 0
}
