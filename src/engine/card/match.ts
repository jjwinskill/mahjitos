import { JOKER_INDEX, KIND_COUNT } from '../tiles'
import type { ConcreteHand } from './expand'

/** An exposure as the matcher sees it: `size` tiles of one kind, `jokers` of them jokers. */
export interface ExposureShape {
  kind: number
  size: number
  jokers: number
}

/** Concealed tiles as counts per kind (index from tiles.ts); jokers counted at JOKER_INDEX. */
export type Counts = Int8Array

export function emptyCounts(): Counts {
  return new Int8Array(KIND_COUNT)
}

/**
 * How many joker-able units of this kind and exact size the hand has. Exposures must each take
 * a distinct unit of the same kind and size, and such units are interchangeable, so fitting
 * exposures is just counting.
 */
function unitsOf(hand: ConcreteHand, kind: number, size: number): number {
  let n = 0
  for (const u of hand.units) if (u.jokers && u.kind === kind && u.count === size) n++
  return n
}

function fits(hand: ConcreteHand, exposures: readonly ExposureShape[]): boolean {
  for (let i = 0; i < exposures.length; i++) {
    const e = exposures[i]
    let same = 0
    for (let j = 0; j <= i; j++) if (exposures[j].kind === e.kind && exposures[j].size === e.size) same++
    if (same > unitsOf(hand, e.kind, e.size)) return false
  }
  return true
}

/** The joker-able slots left once the exposures take their units, or null if they don't fit. */
function exposureFit(hand: ConcreteHand, exposures: readonly ExposureShape[]): Int8Array | null {
  if (exposures.length === 0) return hand.flex
  if (hand.concealed || !fits(hand, exposures)) return null
  const flex = Int8Array.from(hand.flex)
  for (const e of exposures) flex[e.kind] -= e.size
  return flex
}

/** Kept as a one-or-none iterator for the callers below. */
function* exposureFits(hand: ConcreteHand, exposures: readonly ExposureShape[]): Generator<Int8Array> {
  const flex = exposureFit(hand, exposures)
  if (flex) yield flex
}

/** True if the exposures could all be part of this hand (ignoring what's still needed). */
export function exposuresFit(hand: ConcreteHand, exposures: readonly ExposureShape[]): boolean {
  if (exposures.length === 0) return true
  return !hand.concealed && fits(hand, exposures)
}

/** Is concealed + exposures exactly this hand (Mah Jongg)? Concealed must hold the other tiles. */
export function isMahjongg(
  hand: ConcreteHand,
  concealed: Counts,
  exposures: readonly ExposureShape[],
): boolean {
  const flex = exposureFit(hand, exposures)
  if (!flex) return false
  let openFlex = 0
  for (let k = 0; k < KIND_COUNT; k++) {
    if (k === JOKER_INDEX) continue
    const n = concealed[k]
    const fixed = hand.fixed[k]
    if (n < fixed || n > fixed + flex[k]) return false
    openFlex += flex[k] - (n - fixed)
  }
  return openFlex === concealed[JOKER_INDEX]
}

export interface Analysis {
  /** Tiles still needed to complete the hand; Infinity if it can't be completed. */
  away: number
  /** Concealed tiles this hand uses, per kind (jokers at JOKER_INDEX). Everything else can go. */
  keep: Int8Array
  /** Per kind: naturals still needed for singles/pairs (no joker can help). */
  needNatural: Int8Array
  /** Per kind: slots still open in joker-able groups (a natural or a joker fills them). */
  needAny: Int8Array
}

/**
 * How far concealed + exposures are from this hand. `unseen` (optional) is, per kind, how many
 * tiles this player hasn't seen anywhere; a hand needing more of a kind than could still turn up
 * is impossible.
 */
export function analyze(
  hand: ConcreteHand,
  concealed: Counts,
  exposures: readonly ExposureShape[],
  unseen?: Counts,
): Analysis {
  const best: Analysis = {
    away: Infinity,
    keep: new Int8Array(KIND_COUNT),
    needNatural: new Int8Array(KIND_COUNT),
    needAny: new Int8Array(KIND_COUNT),
  }
  if (exposures.length > 0 && hand.concealed) return best
  const jokers = concealed[JOKER_INDEX]
  const exposedTiles = exposures.reduce((n, e) => n + e.size, 0)

  for (const flex of exposureFits(hand, exposures)) {
    const keep = new Int8Array(KIND_COUNT)
    const needNatural = new Int8Array(KIND_COUNT)
    const needAny = new Int8Array(KIND_COUNT)
    let used = 0
    let openFlex = 0
    for (let k = 0; k < KIND_COUNT; k++) {
      if (k === JOKER_INDEX) continue
      const fixed = hand.fixed[k]
      const n = Math.min(concealed[k], fixed + flex[k])
      keep[k] = n
      used += n
      needNatural[k] = Math.max(0, fixed - n)
      const flexFilled = Math.max(0, n - fixed)
      needAny[k] = flex[k] - flexFilled
      openFlex += needAny[k]
    }
    const jokersUsed = Math.min(jokers, openFlex)
    keep[JOKER_INDEX] = jokersUsed
    used += jokersUsed
    // Jokers fill the open joker-able slots; report what's left after them.
    let jokersLeft = jokersUsed
    for (let k = 0; k < KIND_COUNT && jokersLeft > 0; k++) {
      const take = Math.min(jokersLeft, needAny[k])
      needAny[k] -= take
      jokersLeft -= take
    }
    let away = 14 - exposedTiles - used
    if (unseen && away > 0) {
      let anyShort = 0
      let unseenNaturalsForFlex = 0
      for (let k = 0; k < KIND_COUNT; k++) {
        // Kinds the hand doesn't use (the blank, for one) need nothing, so they're skipped, as in distance.
        if (k === JOKER_INDEX || (hand.fixed[k] === 0 && flex[k] === 0)) continue
        if (needNatural[k] > unseen[k]) away = Infinity
        anyShort += needAny[k]
        unseenNaturalsForFlex += Math.min(needAny[k], Math.max(0, unseen[k] - needNatural[k]))
      }
      if (anyShort > unseenNaturalsForFlex + unseen[JOKER_INDEX]) away = Infinity
    }
    if (away < best.away) {
      best.away = away
      best.keep = keep
      best.needNatural = needNatural
      best.needAny = needAny
    }
  }
  return best
}

/**
 * Just the tiles-away number from {@link analyze}, without allocating (for hot loops in the
 * opponents). Same rules, same `unseen` handling.
 */
export function distance(
  hand: ConcreteHand,
  concealed: Counts,
  exposures: readonly ExposureShape[],
  unseen?: Counts,
): number {
  if (exposures.length > 0) return analyze(hand, concealed, exposures, unseen).away
  const jokers = concealed[JOKER_INDEX]
  let used = 0
  let openFlex = 0
  let impossible = false
  let flexShort = 0
  let flexAvailable = 0
  for (let k = 0; k < KIND_COUNT; k++) {
    if (k === JOKER_INDEX) continue
    const fixed = hand.fixed[k]
    const flex = hand.flex[k]
    if (fixed === 0 && flex === 0) continue
    const n = Math.min(concealed[k], fixed + flex)
    used += n
    const needNatural = fixed > n ? fixed - n : 0
    const needAny = flex - (n > fixed ? n - fixed : 0)
    openFlex += needAny
    if (unseen) {
      if (needNatural > unseen[k]) impossible = true
      const spare = unseen[k] - needNatural
      flexAvailable += spare > 0 ? Math.min(needAny, spare) : 0
    }
  }
  const jokersUsed = Math.min(jokers, openFlex)
  used += jokersUsed
  const away = 14 - used
  if (unseen && away > 0) {
    flexShort = openFlex - jokersUsed
    if (impossible || flexShort > flexAvailable + unseen[JOKER_INDEX]) return Infinity
  }
  return away
}

/** Counts per kind from a list of kind indexes. */
export function countKinds(kinds: Iterable<number>): Counts {
  const c = emptyCounts()
  for (const k of kinds) c[k]++
  return c
}
