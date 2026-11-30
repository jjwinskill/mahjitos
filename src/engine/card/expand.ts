import {
  DRAGONS,
  KIND_COUNT,
  KINDS,
  SUITS,
  dragonOf,
  kindIndex,
  numberKind,
  type Dragon,
  type Kind,
  type Suit,
} from '../tiles'
import type { CardFile, CardVariant, Color, VarSpec } from './types'

/** One group of a concrete hand: `count` copies of a tile kind. */
export interface Unit {
  kind: number
  count: number
  /** Jokers may fill this unit (3 or more identical tiles). */
  jokers: boolean
}

/**
 * The choices behind one version of a printed line: the suit each color took, each variable's
 * value, and how far a run was slid. The coach reads them to say which choices are still open.
 */
export interface HandChoice {
  suits: Partial<Record<Color, Suit>>
  vars: Record<string, number | string>
  shift: number
}

/** One fully resolved way to make a hand: specific suits, numbers, winds and dragons. */
export interface ConcreteHand {
  /** Stable id, e.g. "practice-card/2468#4b/17". */
  id: string
  section: string
  line: number
  /** 0 for the first printed alternative, 1 for the "-or-" one. */
  variant: number
  value: number
  concealed: boolean
  units: Unit[]
  /** Per kind: naturals required by units jokers can't fill (singles, pairs, visual groups). */
  fixed: Int8Array
  /** Per kind: slots in units jokers may fill. */
  flex: Int8Array
  /** The choices that made this version (the first one found, when several make the same tiles). */
  choice: HandChoice
}

export interface CardLineRef {
  section: string
  line: number
  value: number
  concealed: boolean
  note?: string
  variants: CardVariant[]
}

export interface Card {
  file: CardFile
  lines: CardLineRef[]
  hands: ConcreteHand[]
}

export class CardError extends Error {}

const COPIES = (kind: number) => (KINDS[kind] === 'F' ? 8 : 4)
const OPERATORS = new Set(['+', '*', '×', '='])

interface Assignment {
  suits: Partial<Record<Color, Suit>>
  vars: Record<string, number | string>
  shift: number
}

interface ParsedWord {
  chars: string[]
  color?: Color
}

function parseWord(word: string, where: string): ParsedWord | null {
  if (OPERATORS.has(word)) return null
  const [tiles, color, extra] = word.split(':')
  if (extra !== undefined || !tiles) throw new CardError(`${where}: bad group "${word}"`)
  if (color !== undefined && !['a', 'b', 'c'].includes(color))
    throw new CardError(`${where}: bad color in "${word}"`)
  return { chars: [...tiles], color: color as Color | undefined }
}

function varKind(spec: VarSpec): 'number' | 'wind' | 'dragon' {
  if ('numbers' in spec) return 'number'
  if ('winds' in spec) return 'wind'
  return 'dragon'
}

function resolveChar(
  ch: string,
  color: Color | undefined,
  a: Assignment,
  vars: Record<string, VarSpec>,
  where: string,
): Kind {
  const suit = () => {
    if (!color) throw new CardError(`${where}: "${ch}" needs a color`)
    return a.suits[color]!
  }
  if (ch >= '1' && ch <= '9') return numberKind(suit(), Number(ch) + a.shift)
  switch (ch) {
    case '0':
      return 'DW'
    case 'D':
      return dragonOf(suit())
    case 'F':
    case 'N':
    case 'E':
    case 'W':
    case 'S':
      return ch
  }
  const spec = vars[ch]
  if (!spec) throw new CardError(`${where}: unknown tile "${ch}"`)
  const value = a.vars[ch]
  switch (varKind(spec)) {
    case 'number':
      return numberKind(suit(), value as number)
    default:
      return value as string
  }
}

function* permutations<T>(items: T[], k: number): Generator<T[]> {
  if (k === 0) {
    yield []
    return
  }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)]
    for (const p of permutations(rest, k - 1)) yield [items[i], ...p]
  }
}

function varDomain(spec: VarSpec): (number | string)[] {
  if ('numbers' in spec) return spec.numbers
  if ('winds' in spec) return spec.winds
  return spec.dragons === 'any' ? [...DRAGONS] : spec.dragons
}

function* varAssignments(
  vars: Record<string, VarSpec>,
  names: string[],
  acc: Record<string, number | string> = {},
): Generator<Record<string, number | string>> {
  if (names.length === 0) {
    yield { ...acc }
    return
  }
  const [name, ...rest] = names
  const spec = vars[name]
  for (const value of varDomain(spec)) {
    const clash = (spec.notEqual ?? []).some((other) => other in acc && acc[other] === value)
    const clashBack = Object.entries(vars).some(
      ([other, s]) => other in acc && (s.notEqual ?? []).includes(name) && acc[other] === value,
    )
    if (clash || clashBack) continue
    acc[name] = value
    yield* varAssignments(vars, rest, acc)
    delete acc[name]
  }
}

function unitsOfWord(kinds: Kind[]): Unit[] {
  const allSame = kinds.every((k) => k === kinds[0])
  if (allSame) return [{ kind: kindIndex(kinds[0]), count: kinds.length, jokers: kinds.length >= 3 }]
  // A visual group: adjacent identical tiles form singles and pairs; never jokers.
  const units: Unit[] = []
  for (const k of kinds) {
    const last = units[units.length - 1]
    if (last && last.kind === kindIndex(k)) last.count++
    else units.push({ kind: kindIndex(k), count: 1, jokers: false })
  }
  return units
}

function signature(units: Unit[]): string {
  return units
    .map((u) => `${u.kind}x${u.count}${u.jokers ? 'j' : ''}`)
    .sort()
    .join(',')
}

/** Checks the variant's shape and returns its words, without expanding it. */
export function parseVariant(variant: CardVariant, where: string): ParsedWord[] {
  const words = variant.groups.map((g) => parseWord(g, where)).filter((w): w is ParsedWord => !!w)
  const vars = variant.vars ?? {}
  for (const w of words)
    for (const ch of w.chars)
      if (/[a-z]/.test(ch) && !vars[ch]) throw new CardError(`${where}: undeclared variable "${ch}"`)
  return words
}

/** Every concrete hand a variant can produce, deduplicated. Impossible ones are dropped. */
export function expandVariant(
  variant: CardVariant,
  where: string,
): { units: Unit[]; tileCount: number; choice: HandChoice }[] {
  const words = parseVariant(variant, where)
  const vars = variant.vars ?? {}
  const colors = [...new Set(words.map((w) => w.color).filter((c): c is Color => !!c))].sort()
  if (colors.length > 3) throw new CardError(`${where}: more than three colors`)

  const digits = words.flatMap((w) => w.chars.filter((c) => c >= '1' && c <= '9').map(Number))
  let shifts = [0]
  if (variant.run) {
    if (digits.length === 0) throw new CardError(`${where}: a run needs printed numbers`)
    const lo = Math.min(...digits)
    const hi = Math.max(...digits)
    shifts = []
    for (let s = 1 - lo; s <= 9 - hi; s++) shifts.push(s)
  }

  const varNames = Object.keys(vars).filter((n) => words.some((w) => w.chars.includes(n)))
  const seen = new Map<string, { units: Unit[]; tileCount: number; choice: HandChoice }>()

  for (const suitOrder of permutations([...SUITS], colors.length)) {
    const suits: Partial<Record<Color, Suit>> = {}
    colors.forEach((c, i) => (suits[c] = suitOrder[i]))
    for (const varValues of varAssignments(vars, varNames)) {
      for (const shift of shifts) {
        const a: Assignment = { suits, vars: varValues, shift }
        const units = words.flatMap((w) =>
          unitsOfWord(w.chars.map((ch) => resolveChar(ch, w.color, a, vars, where))),
        )
        const tileCount = units.reduce((n, u) => n + u.count, 0)
        // Drop versions that need more natural tiles of a kind than exist.
        const fixed = new Array(KIND_COUNT).fill(0)
        for (const u of units) if (!u.jokers) fixed[u.kind] += u.count
        if (fixed.some((n, k) => n > COPIES(k))) continue
        const sig = signature(units)
        if (!seen.has(sig)) seen.set(sig, { units, tileCount, choice: { suits: { ...suits }, vars: varValues, shift } })
      }
    }
  }
  return [...seen.values()]
}

function toConcrete(
  id: string,
  ref: CardLineRef,
  variant: number,
  units: Unit[],
  choice: HandChoice,
): ConcreteHand {
  const fixed = new Int8Array(KIND_COUNT)
  const flex = new Int8Array(KIND_COUNT)
  for (const u of units) (u.jokers ? flex : fixed)[u.kind] += u.count
  return {
    id,
    section: ref.section,
    line: ref.line,
    variant,
    value: ref.value,
    concealed: ref.concealed,
    units,
    fixed,
    flex,
    choice,
  }
}

/** Validates a card file and expands every line into its concrete hands. */
export function loadCard(file: CardFile): Card {
  const lines: CardLineRef[] = []
  const hands: ConcreteHand[] = []
  for (const section of file.sections) {
    for (const line of section.lines) {
      const ref: CardLineRef = {
        section: section.name,
        line: line.line,
        value: line.value,
        concealed: !!line.concealed,
        note: line.note,
        variants: line.variants,
      }
      lines.push(ref)
      if (line.variants.length < 1 || line.variants.length > 2)
        throw new CardError(`${section.name} #${line.line}: needs one or two variants`)
      line.variants.forEach((variant, vi) => {
        const where = `${file.id} ${section.name} #${line.line}${'ab'[vi]}`
        const expanded = expandVariant(variant, where)
        if (expanded.length === 0) throw new CardError(`${where}: no playable version`)
        expanded.forEach(({ units, tileCount, choice }, n) => {
          if (tileCount !== 14) throw new CardError(`${where}: has ${tileCount} tiles, not 14`)
          hands.push(toConcrete(`${file.id}/${section.name}#${line.line}${'ab'[vi]}/${n}`, ref, vi, units, choice))
        })
      })
    }
  }
  return { file, lines, hands }
}

/** Dragon kinds a variable may take, for card viewers. */
export const ALL_DRAGONS: readonly Dragon[] = DRAGONS
