import { TILE_SETS, tileSetById, type TileSet } from '../art/tileSets'
import { VENUES } from '../art/venues'
import { CAST } from '../cast/cast'
import type { Kind } from '../engine/tiles'
import { beatEveryone, type Progress } from './progress'

/** Achievement ids the account has earned (the achievement system fills `achievements` in later). */
function achievementsOf(p: Progress): readonly string[] {
  return (p as Progress & { achievements?: string[] }).achievements ?? []
}

/** Has this player earned the set? Venue sets come with the game. */
export function isTileSetUnlocked(set: TileSet, p: Progress): boolean {
  const u = set.unlock
  if (!u || u.kind === 'venue') return true
  if (u.kind === 'beat') return p.beaten.includes(u.character as never)
  if (u.kind === 'achievement') return achievementsOf(p).includes(u.id)
  switch (u.milestone) {
    case 'first-jokerless':
      return p.jokerlessWins >= 1
    case 'ten-mahjongs':
      return p.mahjonggs >= 10
    case 'beat-all':
      return beatEveryone(p)
  }
}

/**
 * A character's name for an unlock hint. Characters the cast doesn't list yet (the newcomers, until
 * their cast entries land) borrow their signature set's name, which is their display name.
 */
function characterName(id: string): string {
  return CAST.find((c) => c.id === id)?.name ?? tileSetById(id)?.name ?? id.charAt(0).toUpperCase() + id.slice(1)
}

/** How to earn a set, for its locked card. */
export function unlockHint(set: TileSet): string {
  const u = set.unlock
  if (!u) return 'Comes with the game.'
  if (u.kind === 'venue') return 'Comes with the game.'
  if (u.kind === 'beat') return `Finish a Game Night ahead of ${characterName(u.character)}.`
  if (u.kind === 'achievement') return u.hint ?? 'Earn a special achievement.'
  return u.milestone === 'first-jokerless'
    ? 'Win a Mah Jongg with no jokers.'
    : u.milestone === 'ten-mahjongs'
      ? 'Win 10 Mah Jonggs.'
      : 'Finish a Game Night ahead of every opponent in the cast.'
}

/** Sets unlocked by going from `before` to `after`. */
export function newTileSets(before: Progress, after: Progress): TileSet[] {
  return TILE_SETS.filter((s) => !isTileSetUnlocked(s, before) && isTileSetUnlocked(s, after))
}

/**
 * The set to draw with: the player's pick for this venue if they've earned it, else the venue's kit
 * set (VENUES in art/venues.ts). A pick this build doesn't have (the family's own set, on the
 * website) also falls back to the kit's, and so does no pick ('match' is the old word for none).
 */
export function tileSetFor(choice: string | undefined, venue: string, p: Progress): TileSet {
  const picked = choice && choice !== 'match' ? tileSetById(choice) : undefined
  if (picked && isTileSetUnlocked(picked, p)) return picked
  const kit = (VENUES.find((v) => v.id === venue) ?? VENUES[0]).kit.tileSet
  return tileSetById(kit) ?? TILE_SETS[0]
}

/** The sample row a set's preview shows (Settings): the 1 Bam, a 5 of each suit, the dragons, the flower and the joker, then its back. */
export const PREVIEW_KINDS = ['b1', 'b5', 'c5', 'd5', 'DR', 'DG', 'DW', 'F', 'J'] as const satisfies readonly Kind[]

/** A set's preview: its sample row of faces, whether the player has it, and how to earn it if not. */
export function tileSetPreview(set: TileSet, p: Progress): { kinds: readonly Kind[]; back: true; open: boolean; hint: string | null } {
  const open = isTileSetUnlocked(set, p)
  return { kinds: PREVIEW_KINDS, back: true, open, hint: open ? null : unlockHint(set) }
}
