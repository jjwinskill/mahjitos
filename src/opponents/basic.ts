import type { Card, ConcreteHand } from '../engine/card/expand'
import { analyze, distance, exposuresFit, isMahjongg, type Counts, type ExposureShape } from '../engine/card/match'
import type { Action } from '../engine/game/types'
import { deadReasonFrom } from '../engine/game/analysis'
import { blankTargets, viewCounts, viewShapes, viewUnseen, viewVisible, type SeatView } from '../engine/game/view'
import { SEATS } from '../engine/seats'
import { BLANK, BLANK_INDEX, JOKER_INDEX, kindIndex } from '../engine/tiles'

/**
 * A plain, sensible opponent: aims at the hands it is closest to, passes and discards what those
 * hands don't use, calls only when it gets closer, and always takes a win. It is the stand-in
 * until the cast's personalities arrive (M4), and drives headless test games.
 *
 * `aim` narrows the hands it plays for (scripts/value-card.ts commits a seat to one line); dead
 * hands are still judged by the whole card.
 */
export function basicDecide(card: Card, view: SeatView, aim: Card = card): Action | null {
  const seat = view.seat
  if (view.phase === 'charleston' && view.charleston) {
    const c = view.charleston
    switch (c.step) {
      case 'vote':
        return c.myVote === null ? { type: 'vote', seat, stop: false } : null
      case 'courtesy-offer':
        return c.myOffer === null ? { type: 'courtesyOffer', seat, count: 0 } : null
      case 'courtesy-pass':
        return c.mine ? null : { type: 'courtesyPass', seat, tiles: leastUseful(aim, view, c.agreed) }
      default:
        return c.mine ? null : { type: 'charlestonPass', seat, tiles: leastUseful(aim, view, 3) }
    }
  }
  if (view.phase !== 'play') return null
  const deadTarget = callableDead(card, view)
  if (deadTarget !== null) return { type: 'callDead', seat, target: deadTarget }
  if (view.calls?.waitingOnMe) return decideCall(aim, view)
  const t = view.turn
  if (!t || t.seat !== seat) return null
  if (t.stage === 'pick') return { type: 'pick', seat }
  const counts = viewCounts(view)
  const shapes = viewShapes(view)
  if (aim.hands.some((h) => isMahjongg(h, counts, shapes))) return { type: 'declareMahjongg', seat }
  const swap = blankTargets(view).length ? blankSwapFor(view, rankHands(aim, counts, shapes, viewUnseen(view), 12)) : null
  if (swap) return swap
  return { type: 'discard', seat, tile: chooseDiscard(aim, view, counts, shapes) }
}

/**
 * A blank swap worth making (blanks table rule): the discard that brings the closest hands nearest,
 * if any brings them nearer at all. A blank is never part of a hand, so swapping it for a tile one of
 * those hands needs is one tile closer; it never takes a joker (the referee wouldn't allow it).
 * `ranked` are the hands to judge by, closest first.
 */
export function blankSwapFor(view: SeatView, ranked: { hand: ConcreteHand; away: number }[]): Action | null {
  const targets = blankTargets(view)
  if (targets.length === 0 || ranked.length === 0) return null
  const blank = view.rack.find((t) => t.kind === BLANK)!
  const counts = viewCounts(view)
  const shapes = viewShapes(view)
  const now = Math.min(...ranked.map((r) => r.away))
  counts[BLANK_INDEX]--
  let best: { index: number; away: number } | null = null
  const tried = new Set<string>()
  for (const index of targets) {
    const kind = view.discards[index].kind
    if (tried.has(kind)) continue
    tried.add(kind)
    const k = kindIndex(kind)
    counts[k]++
    let away = Infinity
    for (const r of ranked) away = Math.min(away, distance(r.hand, counts, shapes))
    counts[k]--
    if (away < now && (!best || away < best.away)) best = { index, away }
  }
  // Mah Jongg off a swap goes through the usual declaration next.
  return best ? { type: 'swapBlank', seat: view.seat, blank: blank.id, take: view.discards[best.index].id } : null
}

/** A blank's worth when choosing what to throw: kept over a tile no close hand wants, thrown before a needed one. */
const BLANK_KEEP = 0.05

export interface Ranked {
  hand: ConcreteHand
  away: number
  keep: Int8Array
}

export function rankHands(card: Card, counts: Counts, shapes: ExposureShape[], unseen: Counts, n: number): Ranked[] {
  const ranked: Ranked[] = []
  for (const hand of card.hands) {
    if (shapes.length && !exposuresFit(hand, shapes)) continue
    const a = analyze(hand, counts, shapes, unseen)
    if (a.away !== Infinity) ranked.push({ hand, away: a.away, keep: a.keep })
  }
  ranked.sort((x, y) => x.away - y.away)
  return ranked.slice(0, n)
}

/** Per kind: how much the closest hands want each tile of that kind. */
export function usefulness(ranked: Ranked[], counts: Counts): Float64Array {
  const u = new Float64Array(counts.length)
  for (const r of ranked) {
    const w = 1 / (1 + r.away) ** 2
    for (let k = 0; k < counts.length; k++) if (counts[k] > 0) u[k] += (w * r.keep[k]) / counts[k]
  }
  return u
}

/** The n rack tiles the closest hands want least; never jokers, and blanks only when there's nothing else. */
export function leastUseful(card: Card, view: SeatView, n: number): number[] {
  if (n === 0) return []
  const counts = viewCounts(view)
  const ranked = rankHands(card, counts, viewShapes(view), viewUnseen(view), 30)
  const u = usefulness(ranked, counts)
  // A blank fetches a discard later, so it's worth more than any tile here.
  u[BLANK_INDEX] = Infinity
  return view.rack
    .filter((t) => t.kind !== 'J')
    .map((t) => ({ id: t.id, score: u[kindIndex(t.kind)] }))
    .sort((a, b) => a.score - b.score)
    .slice(0, n)
    .map((t) => t.id)
}

export function chooseDiscard(card: Card, view: SeatView, counts: Counts, shapes: ExposureShape[]): number {
  const unseen = viewUnseen(view)
  const ranked = rankHands(card, counts, shapes, unseen, 40)
  const u = usefulness(ranked, counts)
  let best: { id: number; away: number; score: number } | null = null
  const tried = new Set<string>()
  for (const t of view.rack) {
    if (t.kind === 'J' || tried.has(t.kind)) continue
    tried.add(t.kind)
    const k = kindIndex(t.kind)
    counts[k]--
    let away = Infinity
    for (const r of ranked) away = Math.min(away, analyze(r.hand, counts, shapes, unseen).away)
    counts[k]++
    const score = k === BLANK_INDEX ? BLANK_KEEP : u[k]
    if (!best || away < best.away || (away === best.away && score < best.score)) best = { id: t.id, away, score }
  }
  // Only jokers left (never happens in practice): throw one.
  return best ? best.id : view.rack[0].id
}

function decideCall(card: Card, view: SeatView): Action {
  const seat = view.seat
  const discard = view.calls!.discard
  const shapes = viewShapes(view)
  const withDiscard = viewCounts(view, [discard.kind])
  if (card.hands.some((h) => isMahjongg(h, withDiscard, shapes))) return { type: 'call', seat, claim: 'mahjongg' }

  // Hot wall: only a Mah Jongg can be called.
  if (view.hotWall) return { type: 'decline', seat }
  const counts = viewCounts(view)
  const unseen = viewUnseen(view)
  const current = rankHands(card, counts, shapes, unseen, 1)[0]?.away ?? Infinity
  const naturals = view.rack.filter((t) => t.kind === discard.kind).map((t) => t.id)
  const jokers = view.rack.filter((t) => t.kind === 'J').map((t) => t.id)
  const k = kindIndex(discard.kind)
  let best: { tiles: number[]; away: number } | null = null
  for (let size = 3; size <= 6; size++) {
    const needed = size - 1
    if (naturals.length + jokers.length < needed) break
    const useNat = Math.min(naturals.length, needed)
    const tiles = [...naturals.slice(0, useNat), ...jokers.slice(0, needed - useNat)]
    const after = Int8Array.from(counts)
    after[k] -= useNat
    after[JOKER_INDEX] -= needed - useNat
    const newShapes = [...shapes, { kind: k, size, jokers: needed - useNat }]
    const away = rankHands(card, after, newShapes, unseen, 1)[0]?.away ?? Infinity
    if (away < current && (!best || away < best.away)) best = { tiles, away }
  }
  return best ? { type: 'call', seat, claim: 'expose', tiles: best.tiles } : { type: 'decline', seat }
}

/** Another living player whose hand everyone can see is dead, or null. */
export function callableDead(card: Card, view: SeatView): (typeof SEATS)[number] | null {
  if (view.dead[view.seat]) return null
  const visible = viewVisible(view)
  for (const s of SEATS) {
    if (s === view.seat || view.dead[s] || view.exposures[s].length === 0) continue
    if (deadReasonFrom(card, viewShapes(view, s), visible, { jokers: view.jokers, blanks: view.blanks })) return s
  }
  return null
}
