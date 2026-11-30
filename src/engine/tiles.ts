/**
 * The 152 tiles of American Mah Jongg, plus the extras some tables add (two more jokers, and blanks;
 * see rules.ts, TableRules). A tile *kind* is what the tile shows ("b2" is a Two Bam); a tile *id* is
 * one physical tile: 0-151 for the standard set, then any extra jokers, then any blanks. Words follow
 * GLOSSARY.md.
 */

export type Suit = 'bam' | 'crak' | 'dot'
export const SUITS: readonly Suit[] = ['bam', 'crak', 'dot']

export type Wind = 'N' | 'E' | 'W' | 'S'
export const WINDS: readonly Wind[] = ['N', 'E', 'W', 'S']

/** Dragon kinds: Red goes with Crak, Green with Bam, White ("Soap") with Dot. */
export type Dragon = 'DR' | 'DG' | 'DW'
export const DRAGONS: readonly Dragon[] = ['DR', 'DG', 'DW']

const SUIT_LETTER: Record<Suit, string> = { bam: 'b', crak: 'c', dot: 'd' }

/** Every tile kind a card can use, in a fixed order. Index into this with {@link kindIndex}. */
export const KINDS: readonly string[] = [
  ...SUITS.flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${SUIT_LETTER[s]}${n}`)),
  ...WINDS,
  ...DRAGONS,
  'F',
  'J',
]
export type Kind = (typeof KINDS)[number]

/** A blank: only under the blank table rule, and never part of a hand (rules.ts, TableRules). */
export const BLANK: Kind = 'X'

/**
 * Every kind a tile can be: the card's kinds, then the blank. Counts per kind (match.ts) are this
 * long, so a blank on a rack has a slot of its own that no hand ever fills.
 */
export const ALL_KINDS: readonly string[] = [...KINDS, BLANK]

export const KIND_COUNT = ALL_KINDS.length
const INDEX = new Map(ALL_KINDS.map((k, i) => [k, i]))
export const JOKER: Kind = 'J'
export const FLOWER: Kind = 'F'
export const JOKER_INDEX = INDEX.get('J')!
export const BLANK_INDEX = INDEX.get(BLANK)!

export function kindIndex(kind: Kind): number {
  const i = INDEX.get(kind)
  if (i === undefined) throw new Error(`Unknown tile kind: ${kind}`)
  return i
}

export function numberKind(suit: Suit, n: number): Kind {
  if (!Number.isInteger(n) || n < 1 || n > 9) throw new Error(`Bad tile number ${n}`)
  return `${SUIT_LETTER[suit]}${n}`
}

export function dragonOf(suit: Suit): Dragon {
  return suit === 'crak' ? 'DR' : suit === 'bam' ? 'DG' : 'DW'
}

export function suitOf(kind: Kind): Suit | null {
  switch (kind[0]) {
    case 'b':
      return 'bam'
    case 'c':
      return 'crak'
    case 'd':
      return 'dot'
    default:
      return null
  }
}

export function numberOf(kind: Kind): number | null {
  return suitOf(kind) ? Number(kind.slice(1)) : null
}

export const isJoker = (kind: Kind) => kind === 'J'
export const isBlank = (kind: Kind) => kind === BLANK

const NUMBER_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const SUIT_WORDS: Record<Suit, string> = { bam: 'Bam', crak: 'Crak', dot: 'Dot' }
const OTHER_NAMES: Record<string, string> = {
  N: 'North',
  E: 'East',
  W: 'West',
  S: 'South',
  DR: 'Red Dragon',
  DG: 'Green Dragon',
  DW: 'Soap',
  F: 'Flower',
  J: 'Joker',
  X: 'Blank',
}

/** How a tile is named aloud when discarded: "Two Bam", "North", "Soap", "Flower". */
export function tileName(kind: Kind): string {
  const suit = suitOf(kind)
  if (suit) return `${NUMBER_WORDS[numberOf(kind)!]} ${SUIT_WORDS[suit]}`
  return OTHER_NAMES[kind] ?? kind
}

/** The full standard set: 4 of each suit tile, wind and dragon, 8 flowers, 8 jokers. Index = tile id. */
export function fullSet(): Kind[] {
  const tiles: Kind[] = []
  for (const kind of KINDS) {
    const copies = kind === 'F' || kind === 'J' ? 8 : 4
    for (let i = 0; i < copies; i++) tiles.push(kind)
  }
  return tiles
}

/** Tiles in the standard set. */
export const TILE_COUNT = 152

/** How many jokers and blanks a game's set has (the standard set: 8 and 0). */
export interface Extras {
  jokers: number
  blanks: number
}

export const STANDARD_EXTRAS: Extras = { jokers: 8, blanks: 0 }

/**
 * A game's whole set, index = tile id: the standard 152, then the extra jokers (ids 152 and 153 with
 * 10 jokers), then the blanks. The standard tiles keep their ids whatever the table plays with.
 */
export function tileSet(extras: Extras = STANDARD_EXTRAS): Kind[] {
  const tiles = fullSet()
  for (let i = 8; i < extras.jokers; i++) tiles.push(JOKER)
  for (let i = 0; i < extras.blanks; i++) tiles.push(BLANK)
  return tiles
}

/** How many tiles of a kind (by index) the set has: 4, 8 flowers, and the table's jokers and blanks. */
export function copiesOf(k: number, extras: Extras = STANDARD_EXTRAS): number {
  if (k === JOKER_INDEX) return extras.jokers
  if (k === BLANK_INDEX) return extras.blanks
  return ALL_KINDS[k] === 'F' ? 8 : 4
}

/** Each standard tile id's copy number within its kind. */
const COPIES: number[] = (() => {
  const first = new Map<Kind, number>()
  return fullSet().map((kind, id) => {
    if (!first.has(kind)) first.set(kind, id)
    return id - first.get(kind)!
  })
})()

/** Which copy of its kind a standard tile is: 0-3, or 0-7 for flowers and jokers. */
export function copyOf(id: number): number {
  const copy = COPIES[id]
  if (copy === undefined) throw new Error(`No tile ${id}`)
  return copy
}

/**
 * A tile's copy number for drawing it ({@link copyOf} for the standard set). Ids past it, the extra
 * jokers and the blanks of the table rules, count on from 8: the art only varies flowers, so the
 * exact number doesn't show.
 */
export function drawnCopy(id: number): number {
  return Number.isInteger(id) && id >= TILE_COUNT ? 8 + id - TILE_COUNT : copyOf(id)
}
