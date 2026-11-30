import type { ConcreteHand } from './card/expand'
import type { CardFile, RuleSetId } from './card/types'
import { SEATS, type Seat } from './seats'

/**
 * Scoring and table rules a card is played with. Values are the card's points; in money mode a
 * point is a cent. See docs/research/american-mahjong.md sections 1 and 4.
 */
export interface RuleSet {
  id: RuleSetId
  name: string
  /** Jumbo Card: a hand not marked C, won with no exposures, earns this bonus (added before multiplying). */
  concealedBonus: number
  /** Jumbo Card: throwing the winning tile to a hand with 3+ exposures means paying for the table (4x). */
  payForTableAtThreeExposures: boolean
  /** Which winning hands get the jokerless doubling (and the jokerless points bonus). */
  jokerlessEligible: (hand: ConcreteHand) => boolean
  /** Points scoring (docs/plan-qol.md, Q6): what a game adds to each seat's points. */
  points: PointsRules
}

/**
 * Points scoring. The winner scores the hand's value (with any concealed bonus) plus the bonuses;
 * the player who threw the winning tile loses a penalty that grows with the winner's exposures; a
 * wall game gives every live player a flat score. Nobody else gains or loses anything.
 */
export interface PointsRules {
  selfPick: number
  jokerless: number
  /** What the thrower of the winning tile loses, by the winner's exposures: [0 or 1, 2, 3 or more]. */
  discarder: [number, number, number]
  /** Each live (not dead) player's score on a wall game. */
  wallGame: number
}

export const BIG_CARD_RULES: RuleSet = {
  id: 'big-card',
  name: 'Jumbo Card rules',
  concealedBonus: 10,
  payForTableAtThreeExposures: true,
  jokerlessEligible: (hand) => !hand.concealed,
  // The Mahjong Line's points mode (docs/research/american-mahjong.md section 1).
  points: { selfPick: 10, jokerless: 20, discarder: [10, 20, 25], wallGame: 10 },
}

export const LEAGUE_RULES: RuleSet = {
  id: 'league',
  name: 'Guild Card rules',
  concealedBonus: 0,
  payForTableAtThreeExposures: false,
  // Singles and Pairs hands have the bonus built into their value.
  jokerlessEligible: (hand) => !/singles/i.test(hand.section),
  // Common tournament values (docs/research/table-culture.md section 1, Mah Jongg Fever's column).
  points: { selfPick: 10, jokerless: 10, discarder: [0, 10, 25], wallGame: 10 },
}

export function ruleSet(id: RuleSetId): RuleSet {
  return id === 'league' ? LEAGUE_RULES : BIG_CARD_RULES
}

export type WinHow = 'discard' | 'self' | 'heavenly'

export interface WinContext {
  hand: ConcreteHand
  winner: Seat
  how: WinHow
  discarder?: Seat
  exposureCount: number
  jokerless: boolean
}

/** The hand's value after any bonus, before multipliers. */
export function baseValue(rules: RuleSet, ctx: WinContext): number {
  const bonus = !ctx.hand.concealed && ctx.exposureCount === 0 ? rules.concealedBonus : 0
  return ctx.hand.value + bonus
}

/** Net money change per seat (winner positive). Dead players still pay. */
export function payments(rules: RuleSet, ctx: WinContext): number[] {
  const base = baseValue(rules, ctx)
  const mult = ctx.jokerless && rules.jokerlessEligible(ctx.hand) ? 2 : 1
  const owed = [0, 0, 0, 0]
  for (const seat of SEATS) {
    if (seat === ctx.winner) continue
    if (ctx.how === 'discard') {
      if (seat === ctx.discarder) {
        owed[seat] = (rules.payForTableAtThreeExposures && ctx.exposureCount >= 3 ? 4 : 2) * base * mult
      } else {
        owed[seat] = rules.payForTableAtThreeExposures && ctx.exposureCount >= 3 ? 0 : base * mult
      }
    } else {
      owed[seat] = 2 * base * mult
    }
  }
  const net = owed.map((o) => (o === 0 ? 0 : -o))
  net[ctx.winner] = owed.reduce((a, b) => a + b, 0)
  return net
}

/** Each seat's points for a won game (winner positive; only the thrower of the winning tile loses). */
export function winPoints(rules: RuleSet, ctx: WinContext): number[] {
  const p = rules.points
  const out = [0, 0, 0, 0]
  let score = baseValue(rules, ctx)
  if (ctx.how !== 'discard') score += p.selfPick
  if (ctx.jokerless && rules.jokerlessEligible(ctx.hand)) score += p.jokerless
  out[ctx.winner] = score
  if (ctx.how === 'discard' && ctx.discarder !== undefined) {
    const penalty = p.discarder[ctx.exposureCount >= 3 ? 2 : ctx.exposureCount === 2 ? 1 : 0]
    out[ctx.discarder] = penalty ? -penalty : 0
  }
  return out
}

/** Each seat's points for a wall game: the flat score for every live hand, 0 for a dead one. */
export function wallGamePoints(rules: RuleSet, dead: readonly unknown[]): number[] {
  return SEATS.map((seat) => (dead[seat] ? 0 : rules.points.wallGame))
}

// ---- table rules ----

/**
 * Table rules: switches a group plays with on any card (docs/plan-qol.md, Q6). The card brings
 * its hands, values and scoring (RuleSet); these change the tiles and a few habits.
 */
export interface TableRules {
  /** 8 (the standard) or 10. */
  jokers: 8 | 10
  /**
   * Blanks under the blank swap: on your own turn, secretly, put a blank in the discards and take any
   * tile already there except a joker (the tile just thrown is claimed the normal way). The swap
   * doesn't use your turn, a discarded blank is dead, and a blank is never part of a hand.
   */
  blanks: 0 | 2 | 4 | 6
  /** In the last wall, a discard can only be called for Mah Jongg. */
  hotWall: boolean
  /** False skips the second Charleston entirely. */
  secondCharleston: boolean
}

export const JOKER_CHOICES: readonly TableRules['jokers'][] = [8, 10]
export const BLANK_CHOICES: readonly TableRules['blanks'][] = [0, 2, 4, 6]

export type TablePresetId = 'our-table' | 'by-the-book'

export const TABLE_PRESETS: readonly { id: TablePresetId; name: string; rules: TableRules }[] = [
  { id: 'our-table', name: 'Our table', rules: { jokers: 10, blanks: 4, hotWall: false, secondCharleston: true } },
  { id: 'by-the-book', name: 'By the book', rules: { jokers: 8, blanks: 0, hotWall: false, secondCharleston: true } },
]

export const OUR_TABLE: TableRules = TABLE_PRESETS[0].rules
export const BY_THE_BOOK: TableRules = TABLE_PRESETS[1].rules

/** The preset these rules match, or null when they've been changed from both. */
export function presetOf(rules: TableRules): TablePresetId | null {
  const same = (a: TableRules, b: TableRules) =>
    a.jokers === b.jokers && a.blanks === b.blanks && a.hotWall === b.hotWall && a.secondCharleston === b.secondCharleston
  return TABLE_PRESETS.find((p) => same(p.rules, rules))?.id ?? null
}

/**
 * The table rules a card suggests: its own (a card file may name some), or else "By the book", the
 * standard game (8 jokers, no blanks) that anyone who has played American Mah Jongg knows. "Our
 * table" (10 jokers, 4 blanks) is one click away in setup.
 */
export function suggestedTable(file: Pick<CardFile, 'tableRules'>): TableRules {
  return validTable({ ...BY_THE_BOOK, ...file.tableRules })
}

/** Anything unknown (an old or hand-edited save) back to "By the book"'s value. */
export function validTable(t: Partial<TableRules> | undefined): TableRules {
  return {
    jokers: JOKER_CHOICES.includes(t?.jokers as 8) ? t!.jokers! : BY_THE_BOOK.jokers,
    blanks: BLANK_CHOICES.includes(t?.blanks as 0) ? t!.blanks! : BY_THE_BOOK.blanks,
    hotWall: typeof t?.hotWall === 'boolean' ? t.hotWall : BY_THE_BOOK.hotWall,
    secondCharleston: typeof t?.secondCharleston === 'boolean' ? t.secondCharleston : BY_THE_BOOK.secondCharleston,
  }
}

/** A one-line summary for setup: "10 jokers, 4 blanks". */
export function tableSummary(t: TableRules): string {
  const parts = [`${t.jokers} jokers`, t.blanks ? `${t.blanks} blanks` : 'no blanks']
  if (t.hotWall) parts.push('hot wall')
  if (!t.secondCharleston) parts.push('no second Charleston')
  return parts.join(', ')
}

/** Tiles in the set: 152, plus 2 for 10 jokers, plus the blanks. */
export function setSize(t: Pick<TableRules, 'jokers' | 'blanks'>): number {
  return 152 + (t.jokers - 8) + t.blanks
}

/**
 * Tiles left in the wall when the hot wall starts: one wall's worth (two tiles a stack, a quarter
 * of the stacks), so it's "the last wall" whatever the set's size.
 */
export function hotWallFrom(tileCount: number): number {
  return 2 * Math.floor(tileCount / 8)
}
