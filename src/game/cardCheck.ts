import { parseVariant, type Card, type CardLineRef, type ConcreteHand, type HandChoice, type Unit } from '../engine/card/expand'
import { analyze, exposuresFit, type Counts, type ExposureShape } from '../engine/card/match'
import type { CardVariant, Color } from '../engine/card/types'
import { viewCounts, viewShapes, viewUnseen, viewVisible, type SeatView } from '../engine/game/view'
import { JOKER_INDEX, KIND_COUNT, KINDS, numberOf, suitOf, type Kind, type Suit } from '../engine/tiles'

/**
 * Your tiles against the card: for any line, which of its tiles you hold and which you still need,
 * group by group as the card prints them; why a line can no longer be made; which choices (suit,
 * number, run) are still open; and a close alternative. The card drawer and the coach strip both
 * read from here. Everything is pure and works from one seat's view.
 */

// ---- names ----

const SUIT_NAME: Record<Suit, string> = { bam: 'Bam', crak: 'Crak', dot: 'Dot' }
export const SUIT_PLURAL: Record<Suit, string> = { bam: 'Bams', crak: 'Craks', dot: 'Dots' }
const OTHER_NAME: Record<string, string> = {
  N: 'North',
  E: 'East',
  W: 'West',
  S: 'South',
  DR: 'Red Dragon',
  DG: 'Green Dragon',
  DW: 'Soap',
  F: 'Flower',
  J: 'joker',
  X: 'blank',
}

/** A tile's short name, as the card drawer and the coach write it: "2 Dot", "North", "Soap". */
export function shortName(kind: Kind): string {
  const suit = suitOf(kind)
  return suit ? `${numberOf(kind)} ${SUIT_NAME[suit]}` : (OTHER_NAME[kind] ?? kind)
}

/** "5 Dots", "Norths", "Soaps", "Flowers". */
export const plural = (kind: Kind) => `${shortName(kind)}s`

/** "a", "a and b", "a, b and c". */
export function listWords(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

const COPY_WORDS: Record<number, string> = { 4: 'four', 8: 'eight', 10: 'ten' }

// ---- what one seat knows ----

/** Your own exposure: its kind and the tiles in it (jokers as 'J'). */
export interface OwnExposure {
  kind: Kind
  tiles: Kind[]
}

/** Everything the checks need from one seat's view. */
export interface Knowledge {
  rack: Counts
  exposures: OwnExposure[]
  shapes: ExposureShape[]
  /** Face-up tiles everyone can see: the discards and every exposure. */
  visible: Counts
  /** Tiles this seat hasn't seen anywhere (its rack counts as seen). */
  unseen: Counts
  /** Jokers in the set (8 today; a table rule may make it 10). */
  jokers: number
}

export function knowledgeOf(view: SeatView, jokers = view.jokers ?? 8): Knowledge {
  return {
    rack: viewCounts(view),
    exposures: view.exposures[view.seat].map((e) => ({ kind: e.kind, tiles: e.tiles.map((t) => t.kind) })),
    shapes: viewShapes(view),
    visible: viewVisible(view),
    unseen: viewUnseen(view),
    jokers,
  }
}

const copies = (k: number, jokers: number) => (k === JOKER_INDEX ? jokers : KINDS[k] === 'F' ? 8 : 4)

// ---- the versions of a printed line ----

const versionCache = new WeakMap<Card, Map<string, ConcreteHand[]>>()
const variantKey = (section: string, line: number, variant: number) => `${section}#${line}/${variant}`

/** Every concrete version of one printed hand (a line, or one side of an "-or-" line). */
export function versionsOf(card: Card, section: string, line: number, variant: number): ConcreteHand[] {
  let index = versionCache.get(card)
  if (!index) {
    index = new Map()
    for (const h of card.hands) {
      const key = variantKey(h.section, h.line, h.variant)
      const list = index.get(key)
      if (list) list.push(h)
      else index.set(key, [h])
    }
    versionCache.set(card, index)
  }
  return index.get(variantKey(section, line, variant)) ?? []
}

export function lineOf(card: Card, hand: { section: string; line: number }): CardLineRef | undefined {
  return card.lines.find((l) => l.section === hand.section && l.line === hand.line)
}

export function variantOf(card: Card, hand: ConcreteHand): CardVariant | undefined {
  return lineOf(card, hand)?.variants[hand.variant]
}

/** Tiles away from one version, from everything this seat knows (Infinity if it can't be made). */
export function awayFrom(hand: ConcreteHand, k: Knowledge): number {
  if (k.shapes.length && !exposuresFit(hand, k.shapes)) return Infinity
  return analyze(hand, k.rack, k.shapes, k.unseen).away
}

// ---- a hand laid out like the card ----

export type SlotState = 'held' | 'joker' | 'exposed' | 'need'

export interface PlanSlot {
  /** The tile this spot asks for. */
  kind: Kind
  state: SlotState
  /** The tile that fills it: the natural, or 'J' for a joker. For a spot still needed, the tile it asks for. */
  shows: Kind
}

/** One printed group of the hand ("2222", "NEWS", "FF"), spot by spot. */
export interface PlanGroup {
  slots: PlanSlot[]
  color?: Color
  /** Jokers may fill it: three or more identical tiles. */
  jokers: boolean
  /** One of your exposures makes it, so it's fixed for the rest of the game. */
  exposed: boolean
  /** Spots still needed. */
  need: number
  /** What fills those spots: "2 Dot" exactly, "3 Bam or joker", "any Flower". Null when the group is complete. */
  label: string | null
}

export interface HandPlan {
  hand: ConcreteHand
  groups: PlanGroup[]
  /** Tiles you hold toward it, your exposures included. */
  have: number
  /** Tiles still needed (the hand's tiles away). */
  need: number
}

/**
 * What fills the needed spots of a printed group. A group of three or more identical tiles takes
 * that tile or a joker; a single or a pair takes exactly that tile; any flower is as good as another.
 * A mixed group ("2026", "NEWS") is singles and pairs, so it lists the exact tiles still missing.
 */
export function groupLabel(units: Unit[], needKinds: Kind[]): string | null {
  if (needKinds.length === 0) return null
  const name = (kind: Kind) => (kind === 'F' ? 'any Flower' : shortName(kind))
  if (units.length === 1) return units[0].jokers ? `${name(KINDS[units[0].kind])} or joker` : name(KINDS[units[0].kind])
  return [...new Set(needKinds)].map(name).join(', ')
}

/** The printed words of a hand (its groups, without the math signs), with their colors. */
function wordsOf(card: Card, hand: ConcreteHand): { length: number; color?: Color }[] {
  const variant = variantOf(card, hand)
  if (variant) {
    const words = parseVariant(variant, hand.id).map((w) => ({ length: w.chars.length, color: w.color }))
    if (words.reduce((n, w) => n + w.length, 0) === hand.units.reduce((n, u) => n + u.count, 0)) return words
  }
  return hand.units.map((u) => ({ length: u.count }))
}

/**
 * Lays a hand out the way the card prints it, filling each spot from your tiles: your exposures
 * take the groups they make, singles and pairs take naturals first, then groups jokers may fill take
 * naturals, then your jokers fill their gaps. What's left is what you still need.
 */
export function planHand(card: Card, hand: ConcreteHand, rack: Counts, exposures: OwnExposure[]): HandPlan {
  const units = hand.units
  const covered = new Map<number, OwnExposure>()
  for (const e of exposures) {
    const i = units.findIndex((u, j) => !covered.has(j) && u.jokers && KINDS[u.kind] === e.kind && u.count === e.tiles.length)
    if (i >= 0) covered.set(i, e)
  }
  const pool = Int8Array.from(rack)
  const filled: { naturals: number; jokers: number }[] = units.map(() => ({ naturals: 0, jokers: 0 }))
  const takeNaturals = (jokers: boolean) =>
    units.forEach((u, i) => {
      if (covered.has(i) || u.jokers !== jokers) return
      const n = Math.min(pool[u.kind], u.count)
      pool[u.kind] -= n
      filled[i].naturals = n
    })
  takeNaturals(false)
  takeNaturals(true)
  units.forEach((u, i) => {
    if (covered.has(i) || !u.jokers) return
    const n = Math.min(pool[JOKER_INDEX], u.count - filled[i].naturals)
    pool[JOKER_INDEX] -= n
    filled[i].jokers = n
  })
  const slotsOf = (u: Unit, i: number): PlanSlot[] => {
    const kind = KINDS[u.kind]
    const e = covered.get(i)
    if (e) {
      const tiles = [...e.tiles].sort((a, b) => Number(a === 'J') - Number(b === 'J'))
      return tiles.map((t) => ({ kind, state: 'exposed', shows: t }))
    }
    const out: PlanSlot[] = []
    for (let n = 0; n < filled[i].naturals; n++) out.push({ kind, state: 'held', shows: kind })
    for (let n = 0; n < filled[i].jokers; n++) out.push({ kind, state: 'joker', shows: 'J' })
    while (out.length < u.count) out.push({ kind, state: 'need', shows: kind })
    return out
  }
  const groups: PlanGroup[] = []
  let u = 0
  for (const word of wordsOf(card, hand)) {
    const mine: number[] = []
    let len = 0
    while (u < units.length && len < word.length) {
      mine.push(u)
      len += units[u].count
      u++
    }
    const slots = mine.flatMap((i) => slotsOf(units[i], i))
    const needKinds = slots.filter((s) => s.state === 'need').map((s) => s.kind)
    groups.push({
      slots,
      color: word.color,
      jokers: mine.length === 1 && units[mine[0]].jokers,
      exposed: mine.length > 0 && mine.every((i) => covered.has(i)),
      need: needKinds.length,
      label: groupLabel(
        mine.map((i) => units[i]),
        needKinds,
      ),
    })
  }
  const need = groups.reduce((n, g) => n + g.need, 0)
  return { hand, groups, have: 14 - need, need }
}

/**
 * Lit (held) or dim (needed) for each printed character of a variant, from a plan of one of its
 * versions: one entry per printed group, empty for math signs.
 */
export function litChars(variant: CardVariant, plan: HandPlan): boolean[][] {
  const out: boolean[][] = []
  let w = 0
  for (const g of variant.groups) {
    const tiles = g.split(':')[0]
    if (['+', '*', '×', '='].includes(g)) {
      out.push([])
      continue
    }
    const group = plan.groups[w++]
    out.push([...tiles].map((_, i) => !!group && group.slots[i]?.state !== 'need'))
  }
  return out
}

// ---- lines nobody can make any more ----

type Block =
  | { type: 'concealed' }
  | { type: 'exposures' }
  | { type: 'short'; kind: number; left: number; need: number }
  | { type: 'jokers' }

/**
 * Why one version can't be made, judged from tiles everyone can see (the discards, every exposure,
 * dead jokers) and your own exposures; null if it still could be.
 */
function blockOf(hand: ConcreteHand, k: Knowledge): Block | null {
  if (k.shapes.length && hand.concealed) return { type: 'concealed' }
  if (k.shapes.length && !exposuresFit(hand, k.shapes)) return { type: 'exposures' }
  // Your exposures already make some of its groups.
  const flex = Int8Array.from(hand.flex)
  for (const e of k.shapes) flex[e.kind] -= e.size
  let shortfall = 0
  for (let i = 0; i < KIND_COUNT; i++) {
    if (i === JOKER_INDEX || (hand.fixed[i] === 0 && flex[i] === 0)) continue
    const left = copies(i, k.jokers) - k.visible[i]
    if (hand.fixed[i] > left) return { type: 'short', kind: i, left: Math.max(0, left), need: hand.fixed[i] }
    shortfall += Math.max(0, flex[i] - (left - hand.fixed[i]))
  }
  return shortfall > k.jokers - k.visible[JOKER_INDEX] ? { type: 'jokers' } : null
}

/** The reason a printed hand is out of reach, from the blocks on all its versions. */
function reasonFrom(blocks: Block[]): string {
  if (blocks.every((b) => b.type === 'concealed')) return "it's concealed, and you've exposed tiles"
  if (blocks.every((b) => b.type === 'concealed' || b.type === 'exposures')) return "your exposures don't fit it"
  const shorts = blocks.filter((b): b is Extract<Block, { type: 'short' }> => b.type === 'short')
  if (shorts.length === blocks.length) {
    const kinds = [...new Set(shorts.map((b) => b.kind))].sort((a, b) => a - b)
    if (kinds.length === 1) {
      const b = shorts.reduce((x, y) => (y.need < x.need ? y : x))
      const kind = KINDS[b.kind]
      if (b.left === 0) return `all ${COPY_WORDS[copies(b.kind, 8)] ?? copies(b.kind, 8)} ${plural(kind)} are gone`
      return `only ${b.left} ${b.left === 1 ? shortName(kind) : plural(kind)} left, and it needs ${b.need}`
    }
    const names = kinds.slice(0, 3).map((i) => plural(KINDS[i]))
    return `the ${listWords(names)}${kinds.length > 3 ? ' and more' : ''} it needs are gone`
  }
  if (blocks.every((b) => b.type === 'jokers')) return 'not enough jokers left for its groups'
  return 'every version needs tiles that are gone'
}

/** Why no version of these can be made from what everyone can see, or null if one still can. */
export function blockedReason(versions: ConcreteHand[], k: Knowledge): string | null {
  const blocks: Block[] = []
  for (const h of versions) {
    const b = blockOf(h, k)
    if (!b) return null
    blocks.push(b)
  }
  return blocks.length ? reasonFrom(blocks) : null
}

/** The fallback when your own knowledge rules a hand out but the table's doesn't quite. */
export const OUT_OF_REACH = 'out of reach with the tiles left'

// ---- the card drawer: every printed hand against your tiles ----

export interface VariantCheck {
  line: CardLineRef
  variant: number
  /** The closest version you could still make, or null if none. */
  best: ConcreteHand | null
  away: number
  plan: HandPlan | null
  /** Per printed group, per character: true where you hold that tile. */
  lit: boolean[][] | null
  /** Why it can't be made any more, or null while it can. */
  blocked: string | null
}

export function checkVariant(card: Card, line: CardLineRef, variant: number, k: Knowledge): VariantCheck {
  const versions = versionsOf(card, line.section, line.line, variant)
  let best: ConcreteHand | null = null
  let away = Infinity
  for (const h of versions) {
    const a = awayFrom(h, k)
    if (a < away) {
      away = a
      best = h
    }
  }
  if (!best) {
    return { line, variant, best: null, away, plan: null, lit: null, blocked: blockedReason(versions, k) ?? OUT_OF_REACH }
  }
  const plan = planHand(card, best, k.rack, k.exposures)
  return { line, variant, best, away, plan, lit: litChars(line.variants[variant], plan), blocked: null }
}

/** Every printed hand on the card, in card order. */
export function checkCard(card: Card, k: Knowledge): VariantCheck[] {
  return card.lines.flatMap((line) => line.variants.map((_, v) => checkVariant(card, line, v, k)))
}

// ---- choices still open, and close alternatives ----

export interface ChoiceTag {
  text: string
  /** Fixed by one of your exposures. */
  locked: boolean
}

function distinct<T>(hands: ConcreteHand[], pick: (c: HandChoice) => T): T[] {
  return [...new Set(hands.map((h) => pick(h.choice)))]
}

function digitsOf(variant: CardVariant): number[] {
  return variant.groups.flatMap((g) => [...g.split(':')[0]].filter((c) => c >= '1' && c <= '9').map(Number))
}

function colorsOf(variant: CardVariant): Color[] {
  const colors = variant.groups.map((g) => g.split(':')[1] as Color | undefined).filter((c): c is Color => !!c)
  return [...new Set(colors)].sort()
}

function valueName(value: number | string): string {
  return typeof value === 'number' ? `${value}s` : shortName(value)
}

const DRAGON_OF: Record<Suit, Kind> = { crak: 'DR', bam: 'DG', dot: 'DW' }

/** A color printed only on dragons ("DD" in a winds hand): its suit shows only as the dragon. */
function dragonOnly(variant: CardVariant, c: Color): boolean {
  const words = variant.groups.filter((g) => g.split(':')[1] === c).map((g) => g.split(':')[0])
  return words.length > 0 && words.every((w) => [...w].every((ch) => ch === 'D'))
}

/** How a color's suit choice reads: "Craks", or "Red Dragons" for a color printed only on dragons. */
function suitWord(variant: CardVariant, c: Color, suit: Suit): string {
  return dragonOnly(variant, c) ? plural(DRAGON_OF[suit]) : SUIT_PLURAL[suit]
}

/**
 * The choices in a hand's line, with the one this version shows: open ones ("any suit: showing
 * Dots"), ones your exposures have fixed (locked), and ones the dead tiles left with one option.
 */
export function choiceTags(card: Card, hand: ConcreteHand, k: Knowledge): ChoiceTag[] {
  const variant = variantOf(card, hand)
  if (!variant) return []
  const versions = versionsOf(card, hand.section, hand.line, hand.variant)
  const fitting = k.shapes.length ? versions.filter((h) => exposuresFit(h, k.shapes)) : versions
  const possible = fitting.filter((h) => awayFrom(h, k) < Infinity)
  const tags: ChoiceTag[] = []
  const exposed = k.shapes.length > 0
  // How a choice stands: not a choice at all, open, fixed by your exposures, or down to one by dead tiles.
  const standing = <T>(pick: (c: HandChoice) => T): 'none' | 'open' | 'locked' | 'only' => {
    if (distinct(versions, pick).length <= 1) return 'none'
    if (exposed && distinct(fitting, pick).length === 1) return 'locked'
    return distinct(possible, pick).length > 1 ? 'open' : 'only'
  }

  const colors = colorsOf(variant)
  const suit = (c: Color) => suitWord(variant, c, hand.choice.suits[c]!)
  const byState = { open: [] as Color[], locked: [] as Color[], only: [] as Color[] }
  for (const c of colors) {
    const s = standing((ch) => ch.suits[c])
    if (s !== 'none') byState[s].push(c)
  }
  if (byState.locked.length) tags.push({ text: `${listWords([...new Set(byState.locked.map(suit))])} fixed by your exposure`, locked: true })
  if (byState.open.length) {
    const showing = listWords([...new Set(byState.open.map(suit))])
    // Colors printed only on dragons read as dragons: "any dragon: showing Soaps".
    const noun = byState.open.every((c) => dragonOnly(variant, c)) ? 'dragon' : 'suit'
    const text = byState.locked.length
      ? `other ${noun}${byState.open.length > 1 ? 's' : ''} open: showing ${showing}`
      : colors.length === 1
        ? `any ${noun}: showing ${showing}`
        : colors.length === 2
          ? `any 2 ${noun}s: showing ${showing}`
          : `${noun}s in any order: showing ${showing}`
    tags.push({ text, locked: false })
  }
  if (byState.only.length) tags.push({ text: `only ${listWords([...new Set(byState.only.map(suit))])} still possible`, locked: false })

  for (const [name, value] of Object.entries(hand.choice.vars)) {
    const spec = variant.vars?.[name]
    if (!spec) continue
    const s = standing((ch) => ch.vars[name])
    const shown = valueName(value)
    const what = 'numbers' in spec ? 'number' : 'winds' in spec ? 'wind' : 'dragon'
    if (s === 'locked') tags.push({ text: `${shown} fixed by your exposure`, locked: true })
    else if (s === 'open') tags.push({ text: `any ${what}: showing ${shown}`, locked: false })
    else if (s === 'only') tags.push({ text: `only ${shown} still possible`, locked: false })
  }

  if (variant.run) {
    const digits = digitsOf(variant)
    const from = Math.min(...digits) + hand.choice.shift
    const to = Math.max(...digits) + hand.choice.shift
    const shown = `${from} to ${to}`
    const s = standing((ch) => ch.shift)
    if (s === 'locked') tags.push({ text: `run ${shown} fixed by your exposure`, locked: true })
    else if (s === 'open') tags.push({ text: `any run: showing ${shown}`, locked: false })
    else if (s === 'only') tags.push({ text: `only ${shown} still possible`, locked: false })
  }
  return tags
}

/** How version `b` differs from version `a` of the same printed hand: "in Craks", "with 7s", "starting at 4". */
export function differenceOf(variant: CardVariant, a: HandChoice, b: HandChoice): string {
  const parts: string[] = []
  const colors = colorsOf(variant)
  const changed = colors.filter((c) => a.suits[c] !== b.suits[c])
  if (changed.length) {
    const plain = colors.filter((c) => !dragonOnly(variant, c))
    const dragons = changed.filter((c) => dragonOnly(variant, c))
    if (plain.some((c) => a.suits[c] !== b.suits[c])) parts.push(`in ${listWords([...new Set(plain.map((c) => SUIT_PLURAL[b.suits[c]!]))])}`)
    if (dragons.length) parts.push(`with ${listWords(dragons.map((c) => suitWord(variant, c, b.suits[c]!)))}`)
  }
  const vars = Object.keys(b.vars).filter((n) => a.vars[n] !== b.vars[n])
  if (vars.length) parts.push(`with ${listWords(vars.map((n) => valueName(b.vars[n])))}`)
  if (a.shift !== b.shift) parts.push(`starting at ${Math.min(...digitsOf(variant)) + b.shift}`)
  return parts.join(' ')
}

/** One example's caption on the Card page: "Bams", "Dots and Craks, 7s", "from 3". */
export function choiceCaption(variant: CardVariant, c: HandChoice): string {
  const parts: string[] = []
  const colors = colorsOf(variant)
  if (colors.length) parts.push(listWords([...new Set(colors.map((col) => suitWord(variant, col, c.suits[col]!)))]))
  for (const v of Object.values(c.vars)) parts.push(valueName(v))
  if (variant.run) parts.push(`from ${Math.min(...digitsOf(variant)) + c.shift}`)
  return parts.join(', ')
}

/**
 * The closest other version of the same printed hand, as one line for the coach: "Same hand in
 * Craks: 2 more away". Null when the hand has no other version you could still make.
 */
export function sameHandAlternative(card: Card, hand: ConcreteHand, away: number, k: Knowledge): string | null {
  const variant = variantOf(card, hand)
  if (!variant) return null
  let alt: ConcreteHand | null = null
  let altAway = Infinity
  for (const h of versionsOf(card, hand.section, hand.line, hand.variant)) {
    if (h === hand) continue
    const a = awayFrom(h, k)
    if (a < altAway) {
      altAway = a
      alt = h
    }
  }
  if (!alt) return null
  const diff = differenceOf(variant, hand.choice, alt.choice) || 'another way'
  const delta = altAway - away
  return `Same hand ${diff}: ${delta <= 0 ? 'just as close' : `${delta} more away`}`
}

/** Example versions of a printed hand for the Card page: spread out, so they show the choices. */
export function examplesOf(card: Card, line: CardLineRef, variant: number, n = 3): ConcreteHand[] {
  const versions = versionsOf(card, line.section, line.line, variant)
  if (versions.length <= n) return versions
  const picks = new Set<number>()
  for (let i = 0; i < n; i++) picks.add(Math.round((i * (versions.length - 1)) / (n - 1)))
  return [...picks].map((i) => versions[i])
}

/** Kinds of a hand's tiles in printed order, jokers left out (for examples). */
export function handTiles(card: Card, hand: ConcreteHand): Kind[][] {
  return planHand(card, hand, new Int8Array(KIND_COUNT), []).groups.map((g) => g.slots.map((s) => s.kind))
}

// ---- checking an encoded card ----

/**
 * Lines a card's proof notes name, as "Section#line": "Quints #3" flags Quints line 3, and a bare
 * "#4" after it flags line 4 of the same section ("Consecutive Numbers #1, #3 and #4").
 */
export function flaggedLines(card: Card): Set<string> {
  const out = new Set<string>()
  const notes = card.file.proofNotes
  if (!notes) return out
  const names = card.file.sections.map((s) => s.name).sort((a, b) => b.length - a.length)
  const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`(${names.map(escape).join('|')})|#(\\d+)`, 'g')
  let section: string | null = null
  for (const m of notes.matchAll(pattern)) {
    if (m[1]) section = m[1]
    else if (section && m[2]) {
      const line = Number(m[2])
      if (card.lines.some((l) => l.section === section && l.line === line)) out.add(`${section}#${line}`)
    }
  }
  return out
}
