import type { CharacterId } from '../cast/cast'
import {
  BANTER,
  CHATTER,
  DOG_REACTIONS,
  GARY_NAMES,
  GARY_TO,
  JIMOTHY_BASKS,
  JIMOTHY_FANS,
  LIN_TAUNTS,
  OTHER_WINS_BY,
  TAUNT_COMEBACKS,
  THANKS_REPLIES,
  type BanterEvent,
  type BanterWho,
  type ChatEvent,
  type Dog,
} from '../cast/chatter'
import type { Seat } from '../engine/seats'

/** The table talk setting. Off means no lines at all: no bubbles and no voices. */
export type Chattiness = 'chatty' | 'some' | 'off'

export const CHATTINESS: readonly Chattiness[] = ['chatty', 'some', 'off']

/** How likely an opponent speaks up for an event, by chattiness (see ALWAYS for the ones that always do). */
const BASE: Partial<Record<ChatEvent, number>> = {
  greeting: 0.8,
  charleston: 0.12,
  call: 0.5,
  jokerExchange: 0.7,
  jokerTaken: 0.8,
  discardJoker: 0.35,
  win: 1,
  selfPick: 1,
  otherWins: 0.45,
  youWin: 0.6,
  wallGame: 0.5,
  deadHand: 0.9,
  calledDead: 0.9,
  webSwap: 0.8,
  idle: 0.06,
  bark: 1,
  distracted: 0.6,
  barkReaction: 0.3,
  // Reactions and real-table moments (src/cast/moments.ts).
  sawPlay: 0.1,
  sawCall: 0.3,
  sawExposure: 0.3,
  sawJokerGrab: 0.5,
  announceSwap: 0.8,
  backOut: 0.9,
  blindPass: 0.6,
  courtesy: 0.6,
  hotTile: 0.5,
  sawFalseMahJongg: 0.8,
  payUp: 0.5,
  soreLoser: 0.25,
}

/**
 * Events that always get a line when asked: the caller already decided who speaks (a winner, a
 * declaration, the 1 Bam toast) or a quirk just fired (Ike's hypothesis, Kapow's save, Vizige trying
 * someone on). Stopping the Charleston must be said aloud at a real table.
 */
const ALWAYS: ReadonlySet<ChatEvent> = new Set<ChatEvent>([
  'win',
  'selfPick',
  'bark',
  'declare',
  'jokerless',
  'falseMahJongg',
  'stopCharleston',
  'cheers',
  'hypothesis',
  'heroicSave',
  'triesOn',
])
const FACTOR: Record<Chattiness, number> = { chatty: 1.4, some: 1, off: 0 }

/** Does this event always get its line (no chance roll), and may it skip the table's pacing? */
export function alwaysSpeaks(event: ChatEvent): boolean {
  return ALWAYS.has(event)
}

function pick<T>(items: readonly T[], r: () => number): T {
  return items[Math.floor(r() * items.length)]
}

/** A line for this character and event, or null if they stay quiet. */
export function lineFor(
  id: CharacterId,
  event: ChatEvent,
  chattiness: Chattiness,
  r: () => number = Math.random,
): string | null {
  if (chattiness === 'off') return null
  if (!ALWAYS.has(event) && r() > (BASE[event] ?? 0.3) * FACTOR[chattiness]) return null
  const lines = CHATTER[id]?.[event]
  return lines?.length ? pick(lines, r) : null
}

/**
 * Fills a line's placeholders: {section} in Ike's 'hypothesis' lines (the section's name on the card)
 * and {name} in Vizige's 'triesOn' lines (the display name of whoever exposed last).
 */
export function fillLine(line: string, vars: { section?: string; name?: string }): string {
  return line.replace(/\{(section|name)\}/g, (whole, key: 'section' | 'name') => vars[key] ?? whole)
}

/** A line when `winner` wins, from a specific character's point of view (e.g. Gary on Jimothy). */
export function reactionTo(id: CharacterId, winner: CharacterId, r: () => number = Math.random): string | null {
  const lines = OTHER_WINS_BY[id]?.[winner]
  return lines?.length ? pick(lines, r) : null
}

/** Lin taunting someone at the table. */
export function linTaunt(target: CharacterId | 'you', r: () => number = Math.random): string {
  return pick(LIN_TAUNTS[target], r)
}

export interface Bubble {
  seat: Seat
  text: string
  id: number
}

// ---------------------------------------------------------------------------------------------
// Banter between opponents
// ---------------------------------------------------------------------------------------------

export type { BanterEvent, BanterWho, Dog }

export interface BanterBeat {
  speaker: CharacterId
  text: string
}

export interface Banter {
  /** Stable id: pass recent ones back in as recentIds so the same exchange doesn't repeat. */
  id: string
  beats: BanterBeat[]
}

export interface BanterOptions {
  /** The Chattiness setting; 'chatty' makes banter a bit more common, 'off' stops it. Default 'some'. */
  chattiness?: Chattiness
  /** Who triggered the event (the caller, the joker taker, the winner...). */
  actor?: BanterWho
  /** Who was on the receiving end (whose exposure a joker came from). */
  target?: BanterWho
  /** Skip the chance roll and pick something if anything fits. */
  force?: boolean
}

/**
 * Chance that banter happens when pickBanter is called for an event, before chattiness. Tuned to
 * the call sites suggested in pickBanter's comment so that a game has a few exchanges, not dozens.
 */
export const BANTER_CHANCE: Record<BanterEvent, number> = {
  greeting: 0.5, // once per game
  idle: 0.03, // every opponent discard: about two or three a game
  call: 0.2,
  jokerExchange: 0.35,
  discardJoker: 0.3,
  webSwap: 0.35,
  longWall: 0.6, // once per game, when the wall gets low
  win: 0.35,
}

/** Total weight of each generated family, against 1 for each hand-written exchange. */
const FAMILY_WEIGHT = { gary: 1.5, lin: 1.5, fans: 2.5 }

interface Candidate {
  id: string
  weight: number
  build: (r: () => number) => BanterBeat[]
}

/**
 * Banter for whoever is seated, or null (most of the time, by design).
 *
 * - `seated`: the three opponents at the table.
 * - `event`: what just happened. Suggested call sites in the table controller:
 *   'greeting' once after the hellos; 'idle' after each opponent discard (when nothing else
 *   was said); 'call', 'jokerExchange', 'discardJoker', 'webSwap' about a second after that
 *   event's own bubble; 'longWall' once per game when the wall gets low (about 20 tiles left);
 *   'win' after the end-of-game reactions when an opponent wins.
 * - `rand`: the random source (pass a seeded one in tests).
 * - `recentIds`: ids of recent banter (see rememberBanter); those are skipped.
 * - `opts`: chattiness, actor, target, force.
 *
 * Don't start one while another is still playing. Play the beats with beatDelays.
 */
export function pickBanter(
  seated: CharacterId[],
  event: BanterEvent,
  rand: () => number,
  recentIds: string[] = [],
  opts: BanterOptions = {},
): Banter | null {
  if (opts.chattiness === 'off') return null
  if (!opts.force && rand() >= BANTER_CHANCE[event] * FACTOR[opts.chattiness ?? 'some']) return null
  const recent = new Set(recentIds)
  const candidates = [...handWritten(seated, event, opts), ...generated(seated, event, opts)].filter(
    (c) => !recent.has(c.id),
  )
  if (candidates.length === 0) return null
  const total = candidates.reduce((sum, c) => sum + c.weight, 0)
  let roll = rand() * total
  let chosen = candidates[candidates.length - 1]
  for (const c of candidates) {
    roll -= c.weight
    if (roll < 0) {
      chosen = c
      break
    }
  }
  return { id: chosen.id, beats: chosen.build(rand) }
}

/** Adds a banter id to the recent list, keeping the newest `keep`. */
export function rememberBanter(recentIds: string[], id: string, keep = 24): string[] {
  return [...recentIds.filter((x) => x !== id), id].slice(-keep)
}

/**
 * When to show each beat, in ms from the first: long enough to read the bubble before.
 * (Each `say` bubble stays up 2200 ms plus 60 ms a character, so the previous one is still showing.)
 */
export function beatDelays(beats: BanterBeat[]): number[] {
  const out: number[] = []
  let t = 0
  for (const [i, beat] of beats.entries()) {
    out.push(t)
    if (i < beats.length - 1) t += Math.min(2800, Math.max(1300, 900 + 45 * readLength(beat.text)))
  }
  return out
}

/** Roughly how long a line takes to read: Chinese characters count double. */
function readLength(text: string): number {
  return [...text].reduce((n, ch) => n + (/[㐀-鿿]/.test(ch) ? 2 : 1), 0)
}

function handWritten(seated: CharacterId[], event: BanterEvent, opts: BanterOptions): Candidate[] {
  const at = new Set(seated)
  return BANTER.filter((x) => {
    if (x.event !== event) return false
    const speakers = x.beats.map(([who]) => who)
    if (!speakers.every((s) => at.has(s)) || !(x.needs ?? []).every((s) => at.has(s))) return false
    if (x.actor !== undefined && x.actor !== opts.actor) return false
    if (x.target !== undefined && x.target !== opts.target) return false
    // An exchange written for anyone's call doesn't fit when one of its speakers made the call.
    if (x.actor === undefined && opts.actor !== undefined && opts.actor !== 'you' && speakers.includes(opts.actor))
      return false
    return true
  }).map((x) => ({
    id: x.id,
    weight: 1,
    build: () => x.beats.map(([speaker, text]) => ({ speaker, text })),
  }))
}

/** Families built from templates: Gary being polite, Lin needling, everyone adoring Jimothy. */
function generated(seated: CharacterId[], event: BanterEvent, opts: BanterOptions): Candidate[] {
  const out: Candidate[] = []
  const add = (family: keyof typeof FAMILY_WEIGHT, list: Omit<Candidate, 'weight'>[]) => {
    for (const c of list) out.push({ ...c, weight: FAMILY_WEIGHT[family] / list.length })
  }
  const actor = opts.actor !== undefined && opts.actor !== 'you' && seated.includes(opts.actor) ? opts.actor : null

  // Gary, polite to someone in particular.
  const garyLines = GARY_TO[event]
  if (seated.includes('gary') && garyLines) {
    let whom: Exclude<CharacterId, 'gary'>[] = []
    if (event === 'idle' || event === 'greeting' || event === 'longWall') whom = seated.filter(notGary)
    else if ((event === 'call' || event === 'win') && actor && actor !== 'gary') whom = [actor]
    else if (event === 'jokerExchange' && opts.target === 'gary' && actor && actor !== 'gary') whom = [actor]
    add(
      'gary',
      whom.flatMap((them) =>
        garyLines.map((line, i) => ({
          id: `gary:${event}:${them}:${i}`,
          build: (r: () => number) => [
            { speaker: 'gary' as const, text: line.replace('{name}', GARY_NAMES[them]) },
            { speaker: them, text: pick(THANKS_REPLIES[them], r) },
          ],
        })),
      ),
    )
  }

  // Lin needling someone, who answers back.
  if (event === 'idle' && seated.includes('lin')) {
    add(
      'lin',
      seated.filter(notLin).flatMap((them) =>
        LIN_TAUNTS[them].map((taunt, i) => ({
          id: `lin:${them}:${i}`,
          build: (r: () => number) => [
            { speaker: 'lin' as const, text: taunt },
            { speaker: them, text: pick(TAUNT_COMEBACKS[them], r) },
          ],
        })),
      ),
    )
  }

  // The whole table adores Jimothy.
  if (actor === 'jimothy' && (event === 'call' || event === 'jokerExchange' || event === 'win')) {
    add(
      'fans',
      seated.filter(notJimothy).flatMap((fan) =>
        JIMOTHY_FANS[fan].map((line, i) => ({
          id: `fan:${event}:${fan}:${i}`,
          build: (r: () => number) => [
            { speaker: fan, text: line },
            { speaker: 'jimothy' as const, text: pick(JIMOTHY_BASKS, r) },
          ],
        })),
      ),
    )
  }
  return out
}

const notGary = (id: CharacterId): id is Exclude<CharacterId, 'gary'> => id !== 'gary'
const notLin = (id: CharacterId): id is Exclude<CharacterId, 'lin'> => id !== 'lin'
const notJimothy = (id: CharacterId): id is Exclude<CharacterId, 'jimothy'> => id !== 'jimothy'

// ---------------------------------------------------------------------------------------------
// Reactions to the dogs
// ---------------------------------------------------------------------------------------------

/** 0 mild (1st and 2nd time this game), 1 annoyed (3rd and 4th), 2 fed up (5th on). */
export function dogTier(count: number): 0 | 1 | 2 {
  return count <= 2 ? 0 : count <= 4 ? 1 : 2
}

/**
 * One character's reaction to Archie barking or Leo getting distracted. `count` is how many
 * times it has happened this game, including this one (1 for the first bark).
 */
export function dogReaction(dog: Dog, reactor: CharacterId, count: number, rand: () => number = Math.random): string {
  return pick(DOG_REACTIONS[dog][reactor][dogTier(count)], rand)
}

/**
 * Who reacts, and how, as the table loses patience: early on, now and then one person; by the
 * fifth time, most of the table. Pass the seated opponents (the dog among them); the dog himself
 * never reacts to himself here. Returns [] when nobody bothers. Play them about 900 ms apart,
 * starting about 900 ms after the bark or the distraction bubble.
 */
export function dogReactions(
  dog: Dog,
  seated: CharacterId[],
  count: number,
  rand: () => number = Math.random,
  chattiness: Chattiness = 'some',
): BanterBeat[] {
  const others = seated.filter((id) => id !== dog)
  if (others.length === 0 || chattiness === 'off') return []
  const tier = dogTier(count)
  const factor = FACTOR[chattiness]
  // [chance of a first reaction, chance of each further one]
  const [first, more] = ([[0.5, 0], [0.9, 0.35], [1, 0.6]] as const)[tier]
  if (rand() >= Math.min(1, first * factor)) return []
  const order = shuffle(others, rand)
  const beats: BanterBeat[] = [{ speaker: order[0], text: dogReaction(dog, order[0], count, rand) }]
  for (const id of order.slice(1)) {
    if (rand() >= more * factor) break
    beats.push({ speaker: id, text: dogReaction(dog, id, count, rand) })
  }
  return beats
}

function shuffle<T>(items: readonly T[], r: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
