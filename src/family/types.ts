import type { TileSet } from '../art/tileSets'
import type { CardFile } from '../engine/card/types'

/**
 * What the family build adds from `private/` (its own local git repository, never committed here,
 * pushed or published). The game imports it as `virtual:family`: vite.config.ts points that at
 * `private/index.ts` in development, tests and the family build, and at `none.ts` in the website
 * build, so nothing private reaches the website's bundle. Plain Node (the tsx scripts) follows the
 * same fallback through tsconfig.json's `paths`.
 */
export interface FamilyContent {
  /** The family's real cards (each with `private: true`). */
  cards: CardFile[]
  /** Tile sets the family owns, listed before the built-in ones. */
  tileSets: TileSet[]
  /** The card new Game Nights start on, when it's among `cards`; otherwise the Mahjitos Card. */
  defaultCardId?: string
  /** The card the family plays, toured by the "Your family's card" lesson; otherwise its first card. */
  familyCardId?: string
  /** Old ids of the family's tile sets and their current ids, so saved picks still find them. */
  renamedTileSets?: Readonly<Record<string, string>>
}
