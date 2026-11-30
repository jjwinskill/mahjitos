/**
 * Who says what at the table, and when (docs/plan-qol.md, Q8): reactions to plays, calls, joker
 * grabs and Mah Jonggs, the real-table moments of each player's own moves, the 1 Bam toast, and the
 * pacing that keeps bubbles to about one every 1.5 seconds. The lines themselves are in
 * src/cast/chatter.ts and src/cast/moments.ts.
 *
 * Pure: the table controller (table.ts) gathers the facts, plays the planned lines at their delays
 * and shows the bubbles. Each line names events in order of preference; the speaker says the first
 * one they have a line for and feel like saying (lineFor rolls the chance and applies the table talk
 * setting). Discards are never named aloud.
 */
import type { CharacterId } from '../cast/cast'
import type { ChatEvent } from '../cast/chatter'
import type { Action, GameResult } from '../engine/game/types'
import type { Seat } from '../engine/seats'
import type { Kind } from '../engine/tiles'
import { alwaysSpeaks, fillLine, lineFor, reactionTo, type Chattiness } from './chatterPicker'
import type { GameNightSetup } from './gameNight'

/** One planned bubble. */
export interface TalkLine {
  /** An opponent's seat (1 to 3). */
  seat: Seat
  /** Tried in order: the first event the speaker has a line for, and feels like saying, is said. */
  events: ChatEvent[]
  /** When, in ms after the moment. */
  delay: number
  /** A line already chosen (a character's own reaction to a particular winner). */
  text?: string
  /** Placeholders to fill: {section} in Ike's hypothesis, {name} in Vizige trying someone on. */
  fill?: { section?: string; name?: string }
}

/** Who sits where (null for your seat), and the random source. */
export interface TalkTable {
  seated: readonly (CharacterId | null)[]
  rand: () => number
}

/** At most about one bubble this often (ms); the always-speak events can come sooner. */
export const TALK_GAP = 1500
/** The beat between one reaction and the next in a planned sequence (ms). */
export const BEAT = 1600
/** A tile nobody has seen, thrown with this many tiles or fewer left in the wall, is a hot tile. */
export const HOT_TILE_WALL = 20
/** The 1 Bam, the bird. */
export const BIRD: Kind = 'b1'

const OPPONENT_SEATS: readonly Seat[] = [1, 2, 3]

/** Opponents at the table, leaving out `not`. */
function opponents(t: TalkTable, not: readonly Seat[] = []): Seat[] {
  return OPPONENT_SEATS.filter((s) => !!t.seated[s] && !not.includes(s))
}

function pickOne<T>(items: readonly T[], r: () => number): T | null {
  return items.length ? items[Math.floor(r() * items.length)] : null
}

function shuffle<T>(items: readonly T[], r: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** One onlooker (an opponent who isn't any of `not`) with these events, or nothing. */
function onlooker(t: TalkTable, not: readonly Seat[], events: ChatEvent[], delay: number): TalkLine[] {
  const seat = pickOne(opponents(t, not), t.rand)
  return seat === null ? [] : [{ seat, events, delay }]
}

/** What the table remembers about its talk during one game. */
export interface GameTalk {
  /** The whole table has toasted the 1 Bam this game. */
  cheered: boolean
  /** Whom Vizige last tried on. */
  triedOn: Seat | null
}

export function newGameTalk(): GameTalk {
  return { cheered: false, triedOn: null }
}

// ---- discards ----

/** Someone threw the 1 Bam: the toast for this game (the whole table the first time, then one or two). */
export function birdLines(t: TalkTable, g: GameTalk): TalkLine[] {
  const lines = cheersLines(t, !g.cheered)
  g.cheered = true
  return lines
}

/**
 * "Cheers!" for the 1 Bam: one or two raise their mojitos, or the whole table the first time it's
 * thrown each game. The table plays the clink.
 */
export function cheersLines(t: TalkTable, firstThisGame: boolean): TalkLine[] {
  const seats = opponents(t)
  const who = firstThisGame ? seats : shuffle(seats, t.rand).slice(0, t.rand() < 0.4 ? 2 : 1)
  return who.map((seat, i) => ({ seat, events: ['cheers'], delay: i * (firstThisGame ? 250 : 450) }))
}

/**
 * Is this discard a hot tile: one nobody had seen yet (`seenBefore` counts the face-up copies
 * before it was thrown), late in the wall? Jokers and blanks can't be called, so they never are.
 */
export function isHotTile(kind: Kind, seenBefore: number, wallCount: number): boolean {
  return kind !== 'J' && kind !== 'X' && seenBefore === 0 && wallCount <= HOT_TILE_WALL
}

/** The thrower of a hot tile says so, without naming it. */
export function hotTileLine(seat: Seat): TalkLine {
  return { seat, events: ['hotTile'], delay: 0 }
}

/** Now and then someone reacts to another player's discard (lineFor rolls how often). */
export function sawPlayLines(t: TalkTable, discarder: Seat): TalkLine[] {
  return onlooker(t, [discarder], ['sawPlay'], 0)
}

// ---- calls ----

/**
 * Someone called a discard for an exposure. Anyone else who had claimed it backs out; then
 * Vizige tries the caller on (With a Twist, when they're someone new to try on), or else an onlooker
 * reacts: to the call, or to the exposure once the caller has two or more face up.
 */
export function callLines(
  t: TalkTable,
  c: { caller: Seat; exposures: number; claimants?: readonly Seat[]; triesOn?: { seat: Seat; name: string } | null; reactions?: boolean },
): TalkLine[] {
  const out: TalkLine[] = backOutLines(t, c.claimants ?? [], c.caller)
  if (c.reactions === false) return out
  if (c.triesOn && c.triesOn.seat !== c.caller) return [...out, triesOnLine(c.triesOn.seat, c.triesOn.name, BEAT)]
  return [...out, ...onlooker(t, [c.caller], [c.exposures >= 2 ? 'sawExposure' : 'sawCall'], BEAT)]
}

/** Opponents who claimed a discard someone else got: each backs out of the call. */
export function backOutLines(t: TalkTable, claimants: readonly Seat[], taker: Seat): TalkLine[] {
  return claimants.filter((s) => s !== taker && !!t.seated[s]).map((seat) => ({ seat, events: ['backOut'], delay: 700 }))
}

// ---- joker grabs ----

/**
 * Someone took a joker from an exposure. The taker announces the exchange or gloats, the player it
 * came from says so, and (unless banter already covers it) an onlooker reacts.
 */
export function jokerGrabLines(t: TalkTable, g: { taker: Seat; victim: Seat; onlookers?: boolean }): TalkLine[] {
  const out: TalkLine[] = []
  if (t.seated[g.taker]) {
    const events: ChatEvent[] = t.rand() < 0.5 ? ['announceSwap', 'jokerExchange'] : ['jokerExchange', 'announceSwap']
    out.push({ seat: g.taker, events, delay: 0 })
  }
  if (g.victim !== g.taker && t.seated[g.victim]) out.push({ seat: g.victim, events: ['jokerTaken'], delay: 700 })
  if (g.onlookers !== false) out.push(...onlooker(t, [g.taker, g.victim], ['sawJokerGrab'], 2400))
  return out
}

// ---- Mah Jongg ----

/** A false Mah Jongg: the declarer declares, then owns up (Pip, Pearl and Biscuit), and an onlooker reacts. */
export function falseMahJonggLines(t: TalkTable, seat: Seat): TalkLine[] {
  if (!t.seated[seat]) return onlooker(t, [seat], ['sawFalseMahJongg'], 800)
  return [
    { seat, events: ['declare'], delay: 0 },
    { seat, events: ['falseMahJongg'], delay: BEAT },
    ...onlooker(t, [seat], ['sawFalseMahJongg'], 2 * BEAT),
  ]
}

/**
 * The end of a game. An opponent who wins declares as the hand is shown, then says the win
 * (jokerless when it is). Everyone else reacts one beat apart: a sore loser shows off a near miss
 * now and then (only the cheeky ones have lines for it), money is paid with a line, or they react to
 * the win (a character's own line for that winner when there is one).
 */
export function endLines(t: TalkTable, r: GameResult, scoring: GameNightSetup['scoring']): TalkLine[] {
  if (r.winner === null) return onlooker(t, [], ['wallGame'], 0)
  const loser = (last: ChatEvent): ChatEvent[] => ['soreLoser', ...(scoring === 'money' ? (['payUp'] as const) : []), last]
  if (!t.seated[r.winner]) return opponents(t).map((seat, i) => ({ seat, events: loser('youWin'), delay: i * BEAT }))
  const w = r.winner
  const winnerId = t.seated[w]!
  const win: ChatEvent = r.jokerless ? 'jokerless' : r.how === 'self' || r.how === 'heavenly' ? 'selfPick' : 'win'
  const out: TalkLine[] = [
    { seat: w, events: ['declare'], delay: 0 },
    { seat: w, events: [win], delay: BEAT },
  ]
  shuffle(opponents(t, [w]), t.rand).forEach((seat, i) => {
    const special = reactionTo(t.seated[seat]!, winnerId, t.rand)
    const delay = (2 + i) * BEAT
    out.push(special ? { seat, events: ['otherWins'], delay, text: special } : { seat, events: loser('otherWins'), delay })
  })
  return out
}

// ---- their own moves and quirks ----

/** An opponent's own Charleston move, said aloud: a blind pass, stopping the second Charleston, the courtesy offer. */
export function moveLine(seat: Seat, a: Action): TalkLine | null {
  if (a.type === 'charlestonPass' && (a.blind ?? 0) > 0) return { seat, events: ['blindPass'], delay: 0 }
  if (a.type === 'vote' && a.stop) return { seat, events: ['stopCharleston'], delay: 0 }
  if (a.type === 'courtesyOffer') return { seat, events: ['courtesy'], delay: 0 }
  return null
}

/** An opponent passed on a call they nearly made: now and then they back out of it aloud. */
export const NEAR_CALL_TALK = 0.35

/** Ike announces the section he settled on. */
export function hypothesisLine(seat: Seat, section: string): TalkLine {
  return { seat, events: ['hypothesis'], delay: 0, fill: { section } }
}

/** Kapow holds back a tile that would have handed someone the win. */
export function heroicSaveLine(seat: Seat): TalkLine {
  return { seat, events: ['heroicSave'], delay: 0 }
}

/**
 * Does Vizige try on this exposer? `vizige` is his seat when he's at the table With a Twist (else
 * null). He does when it's someone other than himself and other than whom he tried on last.
 */
export function triesOnNow(g: GameTalk, vizige: Seat | null, exposer: Seat): boolean {
  if (vizige === null || vizige === exposer || g.triedOn === exposer) return false
  g.triedOn = exposer
  return true
}

/** Vizige tries on whoever exposed last. */
export function triesOnLine(seat: Seat, name: string, delay = 0): TalkLine {
  return { seat, events: ['triesOn'], delay, fill: { name } }
}

// ---- saying it ----

/**
 * The words for a planned line, or null when the speaker stays quiet: table talk is off, the roll
 * says no, or they have no line for any of its events.
 */
export function resolveLine(
  line: TalkLine,
  id: CharacterId,
  chattiness: Chattiness,
  r: () => number = Math.random,
): { text: string; event: ChatEvent } | null {
  if (chattiness === 'off') return null
  for (const event of line.events) {
    const text = line.text ?? lineFor(id, event, chattiness, r)
    if (text) return { text: line.fill ? fillLine(text, line.fill) : text, event }
  }
  return null
}

/**
 * Keeps bubbles to about one every TALK_GAP ms. A bubble that asks too soon waits for the next free
 * moment, or is dropped if that's more than about one gap away, so reactions never pile up late.
 * Forced bubbles (the always-speak events, banter already paced beat by beat) show at once and push
 * the next free moment back.
 */
export class TalkPacer {
  private free = Number.NEGATIVE_INFINITY

  constructor(
    private readonly gap = TALK_GAP,
    private readonly maxWait = TALK_GAP + 150,
  ) {}

  /** When a bubble asked for at `now` shows (`now` or a little later), or null to drop it. */
  slot(now: number, force: boolean): number | null {
    if (force) {
      this.free = Math.max(this.free, now + this.gap)
      return now
    }
    const at = Math.max(now, this.free)
    if (at - now > this.maxWait) return null
    this.free = at + this.gap
    return at
  }

  reset() {
    this.free = Number.NEGATIVE_INFINITY
  }
}

/** Whether a resolved line may skip the pacing. */
export function forced(event: ChatEvent): boolean {
  return alwaysSpeaks(event)
}
