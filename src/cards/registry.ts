import family from 'virtual:family'
import { loadCard, type Card } from '../engine/card/expand'
import type { CardFile } from '../engine/card/types'

/**
 * The built-in cards (the files directly in cards/, found at build time) plus the family's real
 * cards from private/, which only the family build has (src/family/types.ts). Dropping a new card
 * file into either folder makes it available without code changes (ADR 0002). Subfolders of cards/
 * are never read, so a file left in the old cards/private/ can't reach a build.
 */
const files = import.meta.glob<CardFile>('/cards/*.json', { eager: true, import: 'default' })

export const CARD_FILES: CardFile[] = [...Object.values(files), ...family.cards].sort((a, b) => b.year - a.year || a.name.localeCompare(b.name))

const cache = new Map<string, Card>()

export function getCard(id: string): Card {
  let card = cache.get(id)
  if (!card) {
    const file = CARD_FILES.find((f) => f.id === id)
    if (!file) throw new Error(`No card with id ${id}`)
    card = loadCard(file)
    cache.set(id, card)
  }
  return card
}

/** The family build's chosen card (private/index.ts names it), or else the Mahjitos Card. */
export function defaultCardId(): string {
  const chosen = family.defaultCardId
  return chosen && CARD_FILES.some((f) => f.id === chosen) ? chosen : 'practice-card'
}

/**
 * The card the family plays, which the "Your family's card" lesson tours: the one private/index.ts
 * names, or its first card; the default card when no family card is loaded (the website).
 */
export function familyCardId(): string {
  const chosen = family.familyCardId ?? family.cards[0]?.id
  return chosen && CARD_FILES.some((f) => f.id === chosen) ? chosen : defaultCardId()
}
