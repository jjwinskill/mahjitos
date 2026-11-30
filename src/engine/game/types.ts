import type { RuleSetId } from '../card/types'
import type { WinHow } from '../rules'
import type { Seat } from '../seats'
import type { Kind } from '../tiles'

export interface PlayerConfig {
  name: string
  /** Web's quirk: may use the cheatSwap action. Only on a Game Night With a Twist. */
  cheats?: boolean
}

export interface GameConfig {
  cardId: string
  ruleSet: RuleSetId
  east: Seat
  players: [PlayerConfig, PlayerConfig, PlayerConfig, PlayerConfig]
  /** False skips the second Charleston entirely (a table rule). */
  secondCharleston: boolean
  seed: number
  /** Table rules (rules.ts, TableRules): jokers in the set, 8 when absent (older saves, lessons). */
  jokers?: number
  /** Blanks in the set, for the blank swap; none when absent. */
  blanks?: number
  /** In the last wall, discards can only be called for Mah Jongg. */
  hotWall?: boolean
}

export interface Exposure {
  kind: Kind
  /** Tile ids, the called tile included; jokers may be among them. */
  tiles: number[]
  calledTile: number
  calledFrom: Seat
}

export interface Discard {
  tile: number
  seat: Seat
}

export type CharlestonStep =
  | 'first-right'
  | 'first-across'
  | 'first-left'
  | 'vote'
  | 'second-left'
  | 'second-across'
  | 'second-right'
  | 'courtesy-offer'
  | 'courtesy-pass'

export interface PassSubmission {
  /** Tiles from the rack. */
  tiles: number[]
  /** How many incoming tiles to forward unseen (blind pass), on the last pass of a Charleston. */
  blind: number
}

export interface CharlestonState {
  step: CharlestonStep
  submissions: (PassSubmission | null)[]
  /** Second-Charleston vote: true means "stop". */
  votes: (boolean | null)[]
  courtesyOffers: (number | null)[]
  /** Agreed courtesy count per seat (the smaller of the two offers across the table). */
  courtesyAgreed: number[]
}

export interface TurnState {
  seat: Seat
  /** pick: must pick from the wall. discard: holds 14, may exchange jokers, declare or discard. */
  stage: 'pick' | 'discard'
  /** How the 14th tile arrived: East's dealt 14th, a wall pick, or a called discard. */
  source: 'deal' | 'wall' | 'call'
  /** Seat the called discard came from, when source is 'call'. */
  calledFrom?: Seat
  /** A joker exchange or a blank swap this turn: a Mah Jongg it completes is paid as self-picked. */
  exchanged: boolean
  swapped: boolean
}

export interface Claim {
  seat: Seat
  claim: 'mahjongg' | 'expose'
  /** For an exposure: the rack tiles laid down with the discard (naturals and/or jokers). */
  tiles: number[]
}

export interface CallWindow {
  discard: Discard
  /** Seats that still need to call or decline. */
  waiting: Seat[]
  claims: Claim[]
}

export interface GameResult {
  winner: Seat | null
  /** Why there was no winner. */
  reason?: 'wall' | 'dead'
  handId?: string
  section?: string
  line?: number
  value?: number
  how?: WinHow
  discarder?: Seat
  jokerless?: boolean
  exposureCount?: number
  /** Net money per seat, in the card's points (cents). */
  payments: number[]
  /** Points scoring (rules.ts, winPoints and wallGamePoints); older saves have none. */
  points?: number[]
  /** The winner's 14 tiles, shown to everyone at Mah Jongg (concealed first, then exposures). */
  winningTiles?: Kind[]
}

export type Phase = 'charleston' | 'play' | 'ended'

export interface GameState {
  config: GameConfig
  rng: number
  /** Tile kind by tile id (fixed for the whole game). */
  tiles: Kind[]
  phase: Phase
  dice: [number, number]
  wall: number[]
  racks: number[][]
  exposures: Exposure[][]
  discards: Discard[]
  /** Why each seat's hand is dead, or null. */
  dead: (string | null)[]
  charleston: CharlestonState | null
  turn: TurnState | null
  calls: CallWindow | null
  result: GameResult | null
  /** Turns taken so far in play (each discard ends one). */
  turnCount: number
}

export type Action =
  | { type: 'charlestonPass'; seat: Seat; tiles: number[]; blind?: number }
  | { type: 'vote'; seat: Seat; stop: boolean }
  | { type: 'courtesyOffer'; seat: Seat; count: number }
  | { type: 'courtesyPass'; seat: Seat; tiles: number[] }
  | { type: 'pick'; seat: Seat }
  | { type: 'discard'; seat: Seat; tile: number }
  | { type: 'exchangeJoker'; seat: Seat; tile: number; target: Seat; exposure: number }
  /** The blank swap: a blank from your rack takes the place of `take`, a tile already in the discards. */
  | { type: 'swapBlank'; seat: Seat; blank: number; take: number }
  | { type: 'declareMahjongg'; seat: Seat }
  | { type: 'call'; seat: Seat; claim: 'mahjongg' | 'expose'; tiles?: number[] }
  | { type: 'decline'; seat: Seat }
  | { type: 'callDead'; seat: Seat; target: Seat }
  | { type: 'cheatSwap'; seat: Seat; /** The tile Web gives away (random if omitted). */ give?: number }

/**
 * What happened, for animation and chatter. `to` limits an event to some seats (private
 * details); events without `to` are public.
 */
export type GameEvent = { to?: Seat[] } & (
  | { type: 'charlestonStep'; step: CharlestonStep }
  | { type: 'charlestonPassed'; step: CharlestonStep }
  | { type: 'received'; seat: Seat; tiles: number[]; step: CharlestonStep }
  | { type: 'secondCharlestonStopped' }
  | { type: 'playStarted'; east: Seat }
  | { type: 'picked'; seat: Seat }
  | { type: 'drew'; seat: Seat; tile: number }
  | { type: 'discarded'; seat: Seat; tile: number }
  | { type: 'called'; seat: Seat; claim: 'mahjongg' | 'expose'; tile: number }
  | { type: 'exposed'; seat: Seat; exposure: number }
  | { type: 'jokerExchanged'; seat: Seat; target: Seat; exposure: number; tile: number }
  | { type: 'mahjonggInError'; seat: Seat }
  /** Someone swapped a blank into the discards (everyone sees the blank arrive at `index`). */
  | { type: 'blankSwapped'; seat: Seat; index: number }
  /** What the blank swap took, for the swapper only. */
  | { type: 'blankTaken'; seat: Seat; blank: number; tile: number }
  | { type: 'deadHand'; seat: Seat; by: Seat | null; reason: string }
  | { type: 'swapped'; by: Seat; victim: Seat }
  | { type: 'swapDetail'; by: Seat; victim: Seat; lost: number; gained: number }
  | { type: 'ended'; result: GameResult }
)
