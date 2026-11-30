/**
 * The card file format. A card is plain JSON so a new one can be dropped into `cards/` or
 * `private/cards/` without code changes (ADR 0002).
 *
 * Group notation (one printed word on the card per string):
 * - `1`-`9`: a number tile in the group's suit color; shifted together when the variant is a run
 * - `0`: Soap used as zero (no suit)
 * - `D`: the dragon that belongs to the group's suit color (Red/Crak, Green/Bam, White/Dot)
 * - `F`: a flower; `N` `E` `W` `S`: winds
 * - a lowercase letter: a variable declared in the variant's `vars` (a number in the group's
 *   suit color, a wind, or a dragon)
 * - `:a`, `:b`, `:c` after the tiles: the printed color. Same color = same suit; different
 *   colors = different suits. Colors never name a particular suit.
 * - `+`, `*`, `=` alone: printed math signs (Mad Math hands); they hold no tiles.
 *
 * A word of identical tiles is a single, pair, pung, kong, quint or sextet; jokers may fill it
 * when it has 3 or more tiles. A word mixing tiles ("2026", "NEWS", "2468") is a visual group of
 * singles and pairs: no jokers anywhere in it.
 */

export type Color = 'a' | 'b' | 'c'

export interface NumberVar {
  numbers: number[]
  notEqual?: string[]
}

export interface WindVar {
  winds: ('N' | 'E' | 'W' | 'S')[]
  notEqual?: string[]
}

export interface DragonVar {
  /** 'any', or a list of dragon kinds. */
  dragons: 'any' | ('DR' | 'DG' | 'DW')[]
  notEqual?: string[]
}

export type VarSpec = NumberVar | WindVar | DragonVar

export interface CardVariant {
  groups: string[]
  vars?: Record<string, VarSpec>
  /** Any run: every literal number shifts by the same amount, keeping its printed order. */
  run?: boolean
}

export interface CardLine {
  line: number
  value: number
  /** Marked C: no exposures; a discard may be called only to win. */
  concealed?: boolean
  /** The printed parenthetical, shown in the card viewer, e.g. "Any wind". */
  note?: string
  /** One variant, or two for a line printed with "-or-". */
  variants: CardVariant[]
}

export interface CardSection {
  name: string
  /** The section's printed header note, e.g. "These numbers only (unless indicated)". */
  note?: string
  lines: CardLine[]
}

export type RuleSetId = 'big-card' | 'league'

export interface CardFile {
  id: string
  name: string
  year: number
  publisher: string
  ruleSet: RuleSetId
  /** True for cards the family owns, kept in private/cards (family build only) and never shared. */
  private?: boolean
  /** Shown at the top of Card Proof: lines worth checking first (e.g. colors hard to read in the photo). */
  proofNotes?: string
  /**
   * The table rules this card suggests (src/engine/rules.ts, TableRules). Whatever it leaves out
   * comes from "Our table", every card's default.
   */
  tableRules?: Partial<{ jokers: 8 | 10; blanks: 0 | 2 | 4 | 6; hotWall: boolean; secondCharleston: boolean }>
  sections: CardSection[]
}
