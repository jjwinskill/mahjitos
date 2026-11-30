import type { Card, ConcreteHand } from '../engine/card/expand'
import { analyze, exposuresFit } from '../engine/card/match'
import { blankTargets, viewCounts, viewShapes, viewUnseen, type SeatView } from '../engine/game/view'
import type { Seat } from '../engine/seats'
import { BLANK_INDEX, JOKER_INDEX, KINDS, kindIndex, tileName, type Kind } from '../engine/tiles'
import { chooseDiscard, leastUseful } from '../opponents/basic'
import type { CallOption } from './callOptions'
import {
  awayFrom,
  choiceTags,
  planHand,
  sameHandAlternative,
  shortName,
  versionsOf,
  type ChoiceTag,
  type HandPlan,
  type Knowledge,
} from './cardCheck'

export interface CoachHand {
  hand: ConcreteHand
  away: number
  /** Tiles still needed; `anyOk` means a joker would also do. */
  need: { kind: Kind; count: number; anyOk: boolean }[]
}

/** The hands (one per printed line) you're closest to, nearest first. Lines you can't make are skipped. */
export function closestHands(card: Card, view: SeatView, n = 3): CoachHand[] {
  const counts = viewCounts(view)
  const shapes = viewShapes(view)
  const unseen = viewUnseen(view)
  const best = new Map<string, CoachHand>()
  for (const hand of card.hands) {
    if (shapes.length && !exposuresFit(hand, shapes)) continue
    const a = analyze(hand, counts, shapes, unseen)
    if (a.away === Infinity) continue
    const key = `${hand.section}#${hand.line}${hand.variant}`
    const prev = best.get(key)
    if (prev && prev.away <= a.away) continue
    const need: CoachHand['need'] = []
    for (let k = 0; k < KINDS.length; k++) {
      if (a.needNatural[k] > 0) need.push({ kind: KINDS[k], count: a.needNatural[k], anyOk: false })
      if (a.needAny[k] > 0) need.push({ kind: KINDS[k], count: a.needAny[k], anyOk: true })
    }
    best.set(key, { hand, away: a.away, need })
  }
  return [...best.values()].sort((x, y) => x.away - y.away || y.hand.value - x.hand.value).slice(0, n)
}

/** A line as players cite it: "2468 #3". */
export const lineName = (h: { section: string; line: number }) => `${h.section} #${h.line}`

/** The Coach's discard pick, with a one-line reason. */
export function suggestDiscard(card: Card, view: SeatView): { tile: number; reason: string } | null {
  if (view.rack.length === 0) return null
  const counts = viewCounts(view)
  const shapes = viewShapes(view)
  const tile = chooseDiscard(card, view, counts, shapes)
  const kind = view.rack.find((t) => t.id === tile)!.kind
  const top = closestHands(card, view, 3)
  const used = top.filter((c) => c.hand.units.some((u) => u.kind === kindIndex(kind)))
  if (used.length === 0)
    return { tile, reason: `${tileName(kind)} isn't in any hand you're close to.` }
  return { tile, reason: `${tileName(kind)} helps you least. Keep going for ${lineName(top[0].hand)}.` }
}

/** The Coach's Charleston pick: the tiles your closest hands want least. */
export function suggestPass(card: Card, view: SeatView, count: number): { tiles: number[]; reason: string } {
  const tiles = leastUseful(card, view, count)
  const top = closestHands(card, view, 2)
  const aim = top.length ? ` Aim for ${top.map((c) => lineName(c.hand)).join(' or ')}.` : ''
  return { tiles, reason: `These fit your closest hands least.${aim}` }
}

// ---- the coach strip ----

/** A line on the card you picked for the coach to follow (in the card drawer). */
export interface CoachTarget {
  section: string
  line: number
  variant: number
}

/** What the strip above the rack shows: one route to the target hand, and what to know about it. */
export interface CoachRead {
  plan: HandPlan
  away: number
  /** You picked this line in the card drawer (otherwise it's your closest). */
  picked: boolean
  tags: ChoiceTag[]
  /** One close alternative, so the tiles shown read as one route rather than a requirement. */
  alternative: string | null
  /** Joker exchanges, calls and (with blanks) blank swaps worth making now. */
  hints: string[]
}

/** The version of a picked line you're closest to, or null if no version can be made any more. */
export function targetVersion(card: Card, target: CoachTarget, k: Knowledge): { hand: ConcreteHand; away: number } | null {
  let best: { hand: ConcreteHand; away: number } | null = null
  for (const hand of versionsOf(card, target.section, target.line, target.variant)) {
    const away = awayFrom(hand, k)
    if (away < (best?.away ?? Infinity)) best = { hand, away }
  }
  return best
}

/** A joker you can take now: your natural tile goes into the exposure, the joker comes to you. */
export interface SwapChance {
  target: Seat
  kind: Kind
}

const GROUP_WORDS: Record<number, string> = { 3: 'pung', 4: 'kong', 5: 'quint', 6: 'sextet' }

/**
 * A joker exchange worth making: one that keeps you at least as close to the target hand (a joker
 * can't fill a single or a pair, so giving up a tile one of those needs is no swap at all).
 */
export function jokerHint(read: { plan: HandPlan; away: number }, k: Knowledge, swaps: SwapChance[], me: Seat, name: (s: Seat) => string): string | null {
  for (const s of swaps) {
    const after = Int8Array.from(k.rack)
    after[kindIndex(s.kind)]--
    after[JOKER_INDEX]++
    if (awayFrom(read.plan.hand, { ...k, rack: after }) > read.away) continue
    const whose = s.target === me ? 'the joker in your exposure' : `${name(s.target)}'s joker`
    return `Swap your ${shortName(s.kind)} for ${whose}`
  }
  return null
}

/** A call worth making on this discard: Mah Jongg, or an exposure that finishes one of the target's groups. */
export function callHint(read: { plan: HandPlan; away: number }, k: Knowledge, discard: Kind, options: CallOption[]): string | null {
  if (options.some((o) => o.kind === 'mahjongg')) return `Call it: that ${shortName(discard)} is Mah Jongg!`
  const hand = read.plan.hand
  const kind = kindIndex(discard)
  for (const o of options) {
    if (o.kind !== 'expose') continue
    if (!read.plan.groups.some((g) => g.jokers && !g.exposed && g.slots.length === o.size && g.slots[0].kind === discard)) continue
    const jokers = o.tiles.length - Math.min(k.rack[kind], o.tiles.length)
    const after = Int8Array.from(k.rack)
    after[kind] -= o.tiles.length - jokers
    after[JOKER_INDEX] -= jokers
    const shapes = [...k.shapes, { kind, size: o.size, jokers }]
    if (!exposuresFit(hand, shapes)) continue
    if (analyze(hand, after, shapes, k.unseen).away < read.away) return `Call that ${shortName(discard)} to finish your ${GROUP_WORDS[o.size]}`
  }
  return null
}

/**
 * The blank swap worth making now (the blanks table rule): a tile in the discards that brings the
 * target hand closer, by its index in the discards. A tile for a single or a pair comes first, since
 * no call or joker can get you one of those; then the one that brings the hand nearest. Null when you
 * hold no blank, it isn't your turn, or no discard helps.
 */
export function blankSwapPick(view: SeatView, read: { plan: HandPlan; away: number }): { index: number; kind: Kind } | null {
  const targets = blankTargets(view)
  if (targets.length === 0) return null
  const hand = read.plan.hand
  const shapes = viewShapes(view)
  const unseen = viewUnseen(view)
  const counts = viewCounts(view)
  const now = analyze(hand, counts, shapes, unseen)
  counts[BLANK_INDEX]--
  let best: { index: number; kind: Kind; score: number } | null = null
  const tried = new Set<string>()
  for (const index of targets) {
    const kind = view.discards[index].kind
    if (tried.has(kind)) continue
    tried.add(kind)
    const k = kindIndex(kind)
    counts[k]++
    const away = analyze(hand, counts, shapes, unseen).away
    counts[k]--
    if (away >= read.away) continue
    // Fewer tiles away first; among equals, a tile no call or joker could bring.
    const score = away - (now.needNatural[k] > 0 ? 0.5 : 0)
    if (!best || score < best.score) best = { index, kind, score }
  }
  return best && { index: best.index, kind: best.kind }
}

/** The coach strip's blank hint: "Swap a blank for the 5 Dot in the discards". */
export function blankSwapHint(_card: Card, view: SeatView, read: { plan: HandPlan; away: number }): string | null {
  const pick = blankSwapPick(view, read)
  return pick && `Swap a blank for the ${shortName(pick.kind)} in the discards`
}

/**
 * The coach strip's read: the target hand (the line you picked, or else your closest) laid out like
 * the card, the choices still open or locked, a close alternative, and hints. Null when no line on
 * the card can be made.
 */
export function coachRead(
  card: Card,
  k: Knowledge,
  closest: CoachHand[],
  target: CoachTarget | null,
): CoachRead | null {
  const picked = target ? targetVersion(card, target, k) : null
  const chosen = picked ?? (closest[0] ? { hand: closest[0].hand, away: closest[0].away } : null)
  if (!chosen) return null
  const plan = planHand(card, chosen.hand, k.rack, k.exposures)
  const alternative =
    sameHandAlternative(card, chosen.hand, chosen.away, k) ??
    (() => {
      const next = closest.find((c) => c.hand.section !== chosen.hand.section || c.hand.line !== chosen.hand.line || c.hand.variant !== chosen.hand.variant)
      return next ? `Next closest: ${lineName(next.hand)}, ${next.away} away` : null
    })()
  return { plan, away: chosen.away, picked: !!picked, tags: choiceTags(card, chosen.hand, k), alternative, hints: [] }
}
