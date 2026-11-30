import type { Card, ConcreteHand } from '../engine/card/expand'
import { parseVariant } from '../engine/card/expand'
import type { ExposureShape } from '../engine/card/match'
import { JOKER_INDEX, kindIndex, type Kind } from '../engine/tiles'

/**
 * Your rack: the order you keep your tiles in, the tiles sitting apart (the one you just drew,
 * the three you just received in the Charleston), and how you last sorted, which decides where
 * new tiles go when you leave them alone. Pure functions, so the rules are easy to test.
 */

export type KindOf = (id: number) => Kind

/** How you last sorted: by suit, or toward a hand on the card. */
export type SortMode = 'suit' | 'hand'

/** After a hand sort, the group of a tile the hand doesn't use (shown apart on the right). */
export const LEFTOVER = -1

export interface RackState {
  /** Your tiles in your order, left to right, not counting the ones sitting apart. */
  order: number[]
  /** The tile just drawn, apart at the right end until you place it or your turn ends. */
  drawn: number | null
  /** Tiles just received in the Charleston, apart as a group until the next pass. */
  incoming: number[]
  /** Your last sort. */
  sort: SortMode
  /** Tiles you dragged into place since the last sort. Tiles that join never move them. */
  placed: number[]
  /** After a hand sort: each tile's group, in card order, or LEFTOVER. Empty after a suit sort. */
  groups: Record<number, number>
}

/** Sort key: Bams, Craks, Dots (by number), then winds, dragons, flowers, jokers. */
export function sortRack(ids: number[], kindOf: KindOf): number[] {
  return [...ids].sort((a, b) => kindIndex(kindOf(a)) - kindIndex(kindOf(b)) || a - b)
}

/** A freshly dealt rack: in suit order. */
export function dealtRack(ids: number[], kindOf: KindOf): RackState {
  return { order: sortRack(ids, kindOf), drawn: null, incoming: [], sort: 'suit', placed: [], groups: {} }
}

/** Every tile on the rack, left to right as shown: your order, then the Charleston group, then the drawn tile. */
export function rackTiles(rack: RackState): number[] {
  return [...rack.order, ...rack.incoming, ...(rack.drawn === null ? [] : [rack.drawn])]
}

/** The space before each shown tile (rackTiles order): none, between hand groups, before the leftovers, or before a tile apart. */
export type RackGap = 'none' | 'group' | 'leftover' | 'apart'

export function rackGaps(rack: RackState): RackGap[] {
  const gaps: RackGap[] = rack.order.map((id, i) => {
    if (i === 0 || rack.sort !== 'hand') return 'none'
    const here = rack.groups[id] ?? LEFTOVER
    const prev = rack.groups[rack.order[i - 1]] ?? LEFTOVER
    if (here === prev) return 'none'
    return here === LEFTOVER ? 'leftover' : 'group'
  })
  rack.incoming.forEach((_, i) => gaps.push(i === 0 && rack.order.length > 0 ? 'apart' : 'none'))
  if (rack.drawn !== null) gaps.push(rack.order.length + rack.incoming.length > 0 ? 'apart' : 'none')
  return gaps
}

/**
 * Where a tile joining a suit-sorted rack goes: right after the last tile of the same or an
 * earlier kind, ignoring tiles you placed yourself (so they stay where you put them).
 */
function suitSlot(order: number[], id: number, kindOf: KindOf, placed: Set<number>): number {
  const k = kindIndex(kindOf(id))
  let lastBefore = -1
  let firstAfter = -1
  order.forEach((x, i) => {
    if (placed.has(x)) return
    if (kindIndex(kindOf(x)) <= k) lastBefore = i
    else if (firstAfter < 0) firstAfter = i
  })
  if (lastBefore >= 0) return lastBefore + 1
  if (firstAfter >= 0) return firstAfter
  return order.length
}

/** Adds tiles you left alone to your order, following your last sort. Nothing already there moves. */
export function joinTiles(rack: RackState, ids: number[], kindOf: KindOf): RackState {
  if (ids.length === 0) return rack
  if (rack.sort === 'hand') {
    const added = sortRack(ids, kindOf)
    const groups = { ...rack.groups }
    for (const id of added) groups[id] = LEFTOVER
    return { ...rack, order: [...rack.order, ...added], groups }
  }
  const placed = new Set(rack.placed)
  let order = rack.order
  for (const id of sortRack(ids, kindOf)) {
    const at = suitSlot(order, id, kindOf, placed)
    order = [...order.slice(0, at), id, ...order.slice(at)]
  }
  return { ...rack, order }
}

/** What changed on the rack since last time, besides tiles leaving it. */
export interface RackChange {
  /** You drew this tile: it sits apart at the right end. */
  drew?: number
  /** You received these tiles in the Charleston: they sit apart as a group, and the last group joins. */
  received?: number[]
  /** The Charleston group joins the rack (you drew, discarded, called or took a joker). */
  settleIncoming?: boolean
  /** The drawn tile joins the rack (your turn ended). */
  settleDrawn?: boolean
}

/**
 * Brings the rack up to date with the tiles you hold: tiles that left are dropped, arrivals sit
 * apart, apart tiles whose time is up join, and any other new tile joins by your last sort.
 */
export function syncRack(rack: RackState, held: number[], kindOf: KindOf, change: RackChange = {}): RackState {
  const present = new Set(held)
  const keep = (ids: number[]) => ids.filter((id) => present.has(id))
  const groups: Record<number, number> = {}
  for (const [id, g] of Object.entries(rack.groups)) if (present.has(Number(id))) groups[Number(id)] = g
  let incoming = keep(rack.incoming)
  let drawn = rack.drawn !== null && present.has(rack.drawn) ? rack.drawn : null
  const joining: number[] = []
  if (change.received) {
    joining.push(...incoming)
    incoming = keep(change.received)
  } else if (change.settleIncoming) {
    joining.push(...incoming)
    incoming = []
  }
  if (change.drew !== undefined && present.has(change.drew)) {
    if (drawn !== null && drawn !== change.drew) joining.push(drawn)
    drawn = change.drew
  } else if (change.settleDrawn && drawn !== null) {
    joining.push(drawn)
    drawn = null
  }
  const order = keep(rack.order)
  const known = new Set([...order, ...incoming, ...joining, ...(drawn === null ? [] : [drawn])])
  joining.push(...held.filter((id) => !known.has(id)))
  const next: RackState = { ...rack, order, drawn, incoming, placed: keep(rack.placed), groups }
  return joinTiles(next, joining, kindOf)
}

/**
 * You dragged a tile to `index` in your order (counted without the tile itself). A tile that sat
 * apart joins the rack there. After a hand sort it takes the group of the tile it lands beside.
 */
export function placeTile(rack: RackState, id: number, index: number): RackState {
  const order = rack.order.filter((x) => x !== id)
  const at = Math.max(0, Math.min(order.length, index))
  const nextOrder = [...order.slice(0, at), id, ...order.slice(at)]
  const groups = { ...rack.groups }
  if (rack.sort === 'hand') {
    const beside = at > 0 ? order[at - 1] : order[0]
    groups[id] = beside === undefined ? LEFTOVER : (groups[beside] ?? LEFTOVER)
  }
  return {
    ...rack,
    order: nextOrder,
    drawn: rack.drawn === id ? null : rack.drawn,
    incoming: rack.incoming.filter((x) => x !== id),
    placed: [...rack.placed.filter((x) => x !== id), id],
    groups,
  }
}

/** Sorts every tile on the rack, including the ones apart, by suit. */
export function sortBySuit(rack: RackState, kindOf: KindOf): RackState {
  return { order: sortRack(rackTiles(rack), kindOf), drawn: null, incoming: [], sort: 'suit', placed: [], groups: {} }
}

/** A hand sort's result: the tiles for each of the hand's groups, in card order, and the rest. */
export interface HandLayout {
  groups: number[][]
  leftovers: number[]
}

/**
 * How many tiles each printed group of the hand has, in card order ("FF 2222 4444 6666" is 2, 4,
 * 4, 4). The hand's units come from these groups in order, so they split along them.
 */
export function handWords(card: Card, hand: ConcreteHand): number[] {
  const ref = card.lines.find((l) => l.section === hand.section && l.line === hand.line)
  const variant = ref?.variants[hand.variant]
  if (!variant) return hand.units.map((u) => u.count)
  return parseVariant(variant, hand.id).map((w) => w.chars.length)
}

/**
 * Lays the rack out for a hand: each of its groups in card order, filled from your tiles
 * (naturals first, then jokers where jokers may go), and the tiles the hand doesn't use left
 * over, in suit order. Groups your exposures already made are skipped, as are empty ones.
 */
export function handLayout(
  hand: ConcreteHand,
  tiles: { id: number; kind: Kind }[],
  exposures: readonly ExposureShape[] = [],
  words: number[] = hand.units.map((u) => u.count),
): HandLayout {
  const units = hand.units
  // Each exposure took a joker-able unit of its kind and size.
  const covered = new Set<number>()
  for (const e of exposures) {
    const i = units.findIndex((u, j) => !covered.has(j) && u.jokers && u.kind === e.kind && u.count === e.size)
    if (i >= 0) covered.add(i)
  }
  const pool = new Map<number, number[]>()
  for (const t of [...tiles].sort((a, b) => a.id - b.id)) {
    const k = kindIndex(t.kind)
    pool.set(k, [...(pool.get(k) ?? []), t.id])
  }
  const take = (k: number, n: number) => (n > 0 ? (pool.get(k)?.splice(0, n) ?? []) : [])
  const filled: number[][] = units.map(() => [])
  // Singles and pairs need naturals; groups jokers can fill take naturals next, then jokers.
  units.forEach((u, i) => {
    if (!covered.has(i) && !u.jokers) filled[i].push(...take(u.kind, u.count))
  })
  units.forEach((u, i) => {
    if (!covered.has(i) && u.jokers) filled[i].push(...take(u.kind, u.count))
  })
  units.forEach((u, i) => {
    if (!covered.has(i) && u.jokers) filled[i].push(...take(JOKER_INDEX, u.count - filled[i].length))
  })
  // Split the units along the printed groups (each unit belongs to the group it starts in).
  const total = units.reduce((n, u) => n + u.count, 0)
  const sizes = words.reduce((n, w) => n + w, 0) === total ? words : units.map((u) => u.count)
  const groups: number[][] = sizes.map(() => [])
  let word = 0
  let room = sizes[0] ?? 0
  units.forEach((u, i) => {
    while (room <= 0 && word < sizes.length - 1) room = sizes[++word]
    groups[word].push(...filled[i])
    room -= u.count
  })
  // Jokers the hand has no room for are never discards: they stay with the hand, as a group.
  const spareJokers = take(JOKER_INDEX, Infinity)
  const leftovers = [...pool.values()].flat()
  return {
    groups: [...groups, spareJokers].filter((g) => g.length > 0),
    leftovers: [...leftovers].sort((a, b) => kindOf(tiles, a) - kindOf(tiles, b) || a - b),
  }
}

function kindOf(tiles: { id: number; kind: Kind }[], id: number): number {
  return kindIndex(tiles.find((t) => t.id === id)!.kind)
}

/** Lays every tile on the rack out for a hand (see handLayout). Tiles apart join in. */
export function sortByHand(layout: HandLayout): RackState {
  const groups: Record<number, number> = {}
  layout.groups.forEach((g, i) => g.forEach((id) => (groups[id] = i)))
  for (const id of layout.leftovers) groups[id] = LEFTOVER
  return { order: [...layout.groups.flat(), ...layout.leftovers], drawn: null, incoming: [], sort: 'hand', placed: [], groups }
}
