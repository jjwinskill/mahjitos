import { loadCard } from '../card/expand'
import type { CardFile } from '../card/types'
import type { Seat } from '../seats'
import { newGame } from './engine'
import type { GameConfig, GameState } from './types'

/** A small card of easy hands for engine tests (not shipped). */
export const FIXTURE_CARD_FILE: CardFile = {
  id: 'fixture',
  name: 'Fixture Card',
  year: 2026,
  publisher: 'Tests',
  ruleSet: 'big-card',
  sections: [
    {
      name: 'Runs',
      lines: [
        { line: 1, value: 25, variants: [{ groups: ['FF', '111:a', '222:a', '333:a', '444:a'], run: true }] },
        { line: 2, value: 25, variants: [{ groups: ['FF', '111:a', '222:b', '333:c', 'DDD:a'], run: true }] },
        { line: 3, value: 30, variants: [{ groups: ['1111:a', '2222:a', '3333:a', 'DD:b'], run: true }] },
      ],
    },
    {
      name: 'Like',
      lines: [{ line: 1, value: 25, variants: [{ groups: ['xxxx:a', 'xxxx:b', 'xxx:c', 'FFF'], vars: { x: { numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9] } } }] }],
    },
    {
      name: 'Winds',
      lines: [{ line: 1, value: 30, variants: [{ groups: ['NNN', 'EEE', 'WWW', 'SSS', 'DD:a'] }] }],
    },
    {
      name: 'Year',
      lines: [{ line: 1, value: 30, variants: [{ groups: ['2026:a', '222:b', '666:c', 'DDDD:a'] }] }],
    },
    {
      name: 'Pairs',
      lines: [{ line: 1, value: 50, concealed: true, variants: [{ groups: ['11:a', '22:a', '33:a', '44:a', '55:a', '66:a', '77:a'], run: true }] }],
    },
  ],
}

export const fixtureCard = loadCard(FIXTURE_CARD_FILE)

export function testConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    cardId: 'fixture',
    ruleSet: 'big-card',
    east: 0,
    players: [{ name: 'You' }, { name: 'Right' }, { name: 'Across' }, { name: 'Left' }],
    secondCharleston: true,
    seed: 1,
    ...overrides,
  }
}

/**
 * A game already in play with chosen racks: each rack is a list of tile kinds. Tiles are taken
 * from the set in id order; everything left over goes to the wall.
 */
export function playState(racks: string[][], opts: { turn?: Seat; stage?: 'pick' | 'discard'; config?: Partial<GameConfig> } = {}): GameState {
  const s = newGame(testConfig(opts.config))
  const free = new Set(s.tiles.map((_, id) => id))
  const take = (kind: string) => {
    for (const id of free)
      if (s.tiles[id] === kind) {
        free.delete(id)
        return id
      }
    throw new Error(`No ${kind} left`)
  }
  s.racks = racks.map((r) => r.map(take))
  s.wall = [...free]
  s.phase = 'play'
  s.charleston = null
  s.turn = { seat: opts.turn ?? 0, stage: opts.stage ?? 'discard', source: 'wall', exchanged: false, swapped: false }
  return s
}

/** The id of a tile of this kind on a seat's rack. */
export function tileOn(s: GameState, seat: Seat, kind: string): number {
  const id = s.racks[seat].find((i) => s.tiles[i] === kind)
  if (id === undefined) throw new Error(`Seat ${seat} has no ${kind}`)
  return id
}
