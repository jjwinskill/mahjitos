import type { Card } from '../engine/card/expand'
import { analyze, exposuresFit, isMahjongg, type Counts, type ExposureShape } from '../engine/card/match'
import { viewCounts, viewShapes, viewUnseen, type SeatView } from '../engine/game/view'
import { JOKER_INDEX, kindIndex } from '../engine/tiles'

export type CallOption =
  | { kind: 'mahjongg'; label: string }
  | { kind: 'expose'; size: number; tiles: number[]; label: string }

const GROUP_NAMES: Record<number, string> = { 3: 'Pung', 4: 'Kong', 5: 'Quint', 6: 'Sextet' }

/**
 * The calls to offer on the current discard. Forgiving mode (the default): Mah Jongg only if it
 * really wins, and only exposures that still leave a hand you could make. Forgiving off: every
 * exposure you can physically make with at least one matching tile, mistakes and all.
 * Naturals are used before jokers. Under the hot wall (a table rule) only Mah Jongg is offered.
 */
export function callOptions(card: Card, view: SeatView, forgiving = true): CallOption[] {
  const discard = view.calls?.discard
  if (!discard || discard.kind === 'J' || discard.kind === 'X' || view.dead[view.seat]) return []
  const shapes = viewShapes(view)
  const options: CallOption[] = []
  if (card.hands.some((h) => isMahjongg(h, viewCounts(view, [discard.kind]), shapes)))
    options.push({ kind: 'mahjongg', label: 'Mah Jongg!' })
  if (view.hotWall) return options

  const counts = viewCounts(view)
  const unseen = viewUnseen(view)
  const k = kindIndex(discard.kind)
  const naturals = view.rack.filter((t) => t.kind === discard.kind).map((t) => t.id)
  const jokers = view.rack.filter((t) => t.kind === 'J').map((t) => t.id)
  for (let size = 3; size <= 6; size++) {
    const needed = size - 1
    if (naturals.length + jokers.length < needed) break
    const useNat = Math.min(naturals.length, needed)
    const after = Int8Array.from(counts)
    after[k] -= useNat
    after[JOKER_INDEX] -= needed - useNat
    const newShapes = [...shapes, { kind: k, size, jokers: needed - useNat }]
    const viable = forgiving ? anyHandLeft(card, after, newShapes, unseen) : naturals.length > 0
    if (viable)
      options.push({
        kind: 'expose',
        size,
        tiles: [...naturals.slice(0, useNat), ...jokers.slice(0, needed - useNat)],
        label: GROUP_NAMES[size],
      })
  }
  return options
}

function anyHandLeft(card: Card, counts: Counts, shapes: ExposureShape[], unseen: Counts): boolean {
  return card.hands.some((h) => exposuresFit(h, shapes) && analyze(h, counts, shapes, unseen).away !== Infinity)
}

/**
 * Would this call leave you no hand on the card you could still make? Forgiving mode never offers
 * such a call; with it off, the game asks before making one.
 */
export function leavesNoHand(card: Card, view: SeatView, option: CallOption): boolean {
  const discard = view.calls?.discard
  if (option.kind !== 'expose' || !discard) return false
  const kinds = option.tiles.map((id) => view.rack.find((t) => t.id === id)?.kind)
  const after = viewCounts(view)
  for (const kind of kinds) if (kind) after[kindIndex(kind)]--
  const jokers = kinds.filter((x) => x === 'J').length
  return !anyHandLeft(card, after, [...viewShapes(view), { kind: kindIndex(discard.kind), size: option.size, jokers }], viewUnseen(view))
}

/** Does the player's rack (plus exposures) make Mah Jongg right now? */
export function canDeclare(card: Card, view: SeatView): boolean {
  const counts = viewCounts(view)
  const shapes = viewShapes(view)
  return card.hands.some((h) => isMahjongg(h, counts, shapes))
}
