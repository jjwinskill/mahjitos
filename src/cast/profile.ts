import { character, type Character, type CharacterId, type Quirks } from './cast'
import { CHATTER, type ChatEvent } from './chatter'
import type { OpponentRecord } from '../game/stats'

/**
 * How a character is described to you, off the table's own logic: their quirks in a word and in a
 * line, how they talk, a few sample lines, your record against them, and what the Character Gallery
 * shows while they're locked (docs/plan-qol.md, Q8). The hover card at the table, the Game Night
 * picker and the gallery all read from here, so they always agree.
 */

/** Each quirk as a short tag (the picker's bio card) and one short line (the hover card and the gallery). */
export const QUIRK_INFO: { [K in keyof Required<Quirks>]: { tag: string; line: (value: NonNullable<Quirks[K]>) => string } } = {
  triesOn: { tag: 'tries people on', line: () => 'Who am I?: tries on whoever exposed last' },
  neverCalls: { tag: 'never calls', line: () => 'Under the bridge: never calls a discard' },
  prefersConcealed: { tag: 'concealed hands', line: () => 'Elusive: keeps his hand concealed' },
  minHandValue: { tag: 'too refined', line: (v) => `Too refined: no hands worth under ${v}` },
  announcesSection: { tag: 'hypothesis', line: () => 'Hypothesis: may announce his section' },
  heroicSave: { tag: 'heroic save', line: () => "Heroic save: won't throw you the winner" },
  fiveYearPlan: { tag: 'Five-Year Plan', line: () => 'Five-Year Plan: one hand, all game' },
  chewsJokers: { tag: 'chews jokers', line: () => 'Chews jokers: sometimes throws one away' },
  forgetful: { tag: 'forgetful', line: () => "Forgets which hand she's building" },
  flashy: { tag: 'flashy', line: () => 'Chases the flashy, big-value hands' },
  cheats: { tag: 'cheats', line: () => "Cheats: swaps tiles when you're not looking" },
  hearingAid: { tag: 'hearing aid', line: () => 'Hearing aid: sometimes misses a call' },
  callsEverything: { tag: 'calls everything', line: () => 'Calls everything she can' },
  hoardsJokers: { tag: 'hoards jokers', line: () => 'Hoards jokers and never lets one go' },
  jokerless: { tag: 'jokerless only', line: () => 'Jokerless only: throws every joker away' },
  wall: { tag: 'defends', line: () => 'Defends: never feeds you a tile' },
  naps: { tag: 'naps', line: () => 'Naps between turns' },
  pretty: { tag: 'pretty hands', line: () => 'Picks the prettiest hands' },
  barks: { tag: 'barks', line: () => "Barks a lot, and always when he's close" },
  distractible: { tag: 'gets distracted', line: () => 'Gets distracted and plays at random' },
  falseMahjongg: { tag: 'false Mah Jongg', line: () => 'Might call a false Mah Jongg' },
}

/** The character's quirks that are switched on, in the order their cast entry lists them. */
function activeQuirks(c: Character): (keyof Quirks)[] {
  return (Object.keys(c.quirks) as (keyof Quirks)[]).filter((k) => !!c.quirks[k] && k in QUIRK_INFO)
}

/** One short line per quirk; empty for Gary and Lin, who have none. */
export function quirkLines(c: Character): string[] {
  return activeQuirks(c).map((k) => (QUIRK_INFO[k].line as (v: unknown) => string)(c.quirks[k]))
}

/** One short tag per quirk, for the picker's bio card. */
export function quirkTags(c: Character): string[] {
  return activeQuirks(c).map((k) => QUIRK_INFO[k].tag)
}

/** How they talk at the table: English, Mandarin, emoji or "Who am I?", with any signature emoji. */
export function talksLabel(c: Character): string {
  const extra = c.signatureEmoji?.join('') ?? ''
  switch (c.speaks) {
    case 'english':
      return extra ? `English, with ${extra}` : 'English'
    case 'mandarin':
      return 'Mandarin'
    case 'emoji':
      return extra ? `Emoji ${extra}` : 'Emoji'
    case 'whoAmI':
      return '“Who am I?” and emoji'
  }
}

export const QUIRKS_OFF = 'Quirks off tonight'
export const NO_QUIRKS = 'No quirks: plays it straight'

/** What With a Twist does, for its (i) on the Game Night setup. */
export const TWIST_INFO =
  "Off, everyone plays by the book at their star level. On, the characters' quirks come out: Web cheats, Biscuit chews jokers, and Pip might call a false Mah Jongg."

/** The hover card on an opponent's seat at the table. */
export interface SeatProfile {
  name: string
  stars: number
  talks: string
  /** One short line per quirk (empty when they have none). */
  quirks: string[]
  /** False grays the quirks out: With a Twist is off tonight. */
  quirksOn: boolean
  /** "Quirks off tonight" when there are quirks to gray out, "No quirks" when there are none. */
  note: string | null
}

export function seatProfile(id: CharacterId, twist: boolean): SeatProfile {
  const c = character(id)
  const quirks = quirkLines(c)
  const note = quirks.length === 0 ? NO_QUIRKS : twist ? null : QUIRKS_OFF
  return { name: c.name, stars: c.stars, talks: talksLabel(c), quirks, quirksOn: twist && quirks.length > 0, note }
}

/** Events whose lines show a character's voice well out of context, best first. */
const SAMPLE_EVENTS: readonly ChatEvent[] = ['greeting', 'win', 'otherWins', 'call', 'youWin', 'wallGame', 'idle', 'deadHand']

/**
 * A few of their lines for the gallery: the first of each telling event, skipping any with a
 * blank to fill (`{section}`). Lin's stay in Mandarin, untranslated, like every Lin line in the game.
 */
export function sampleLines(id: CharacterId, n = 4): string[] {
  const lines = CHATTER[id] ?? {}
  const out: string[] = []
  for (const e of SAMPLE_EVENTS) {
    const line = lines[e]?.find((l) => !l.includes('{'))
    if (line && !out.includes(line)) out.push(line)
    if (out.length >= n) break
  }
  return out
}

/** Your record against them, in a sentence. */
export function recordLine(c: Character, rec: OpponentRecord | undefined): string {
  if (!rec || rec.games === 0) return `You haven't played ${c.name} yet.`
  const games = `${rec.games} game${rec.games === 1 ? '' : 's'} together: you won ${rec.yourWins}, ${c.name} won ${rec.theirWins}.`
  if (rec.nights === 0) return games
  return `${games} Ahead in ${rec.nightsAhead} of ${rec.nights} Game Night${rec.nights === 1 ? '' : 's'}.`
}

/**
 * A character's tile in the gallery. Open ones show everything. Locked ones are a secret, as on
 * the Game Night picker: a silhouette, "???" for the name and nothing about them but their stars
 * and what unlocks them, with your progress when it's a count of games. The secret code ("mojito",
 * SECRET_CODE) unlocks everyone.
 */
export interface GalleryEntry {
  id: CharacterId
  state: 'open' | 'locked'
  /** The name, or "???" while locked. */
  name: string
  stars: number
  /** What unlocks them (locked only). */
  hint: string | null
  /** "2 of 4 games finished" or "1 of 3 Mah Jonggs won", for an unlock that counts (locked only). */
  progress: string | null
}

export const SECRET_NAME = '???'

export function galleryEntry(c: Character, unlocked: boolean, gamesFinished: number, mahjonggs = 0): GalleryEntry {
  if (unlocked) return { id: c.id, state: 'open', name: c.name, stars: c.stars, hint: null, progress: null }
  const need = c.unlockAfterGames
  const wins = c.unlockAfterMahjonggs
  return {
    id: c.id,
    state: 'locked',
    name: SECRET_NAME,
    stars: c.stars,
    hint: c.unlock?.hint ?? 'Keep playing.',
    progress: need
      ? `${Math.min(Math.max(0, gamesFinished), need)} of ${need} game${need === 1 ? '' : 's'} finished`
      : wins
        ? `${Math.min(Math.max(0, mahjonggs), wins)} of ${wins} Mah Jongg${wins === 1 ? '' : 's'} won`
        : null,
  }
}
