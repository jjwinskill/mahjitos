import { VENUE_IDS } from '../art/venues'
import { CAST, type CharacterId } from '../cast/cast'
import type { GameResult } from '../engine/game/types'

/**
 * Achievements: little goals with a mojito-bar name, earned per player. Pure: the table
 * controller gathers the facts and stores the ids in Progress.achievements.
 */
export interface Achievement {
  id: string
  name: string
  /** How to earn it, shown once it's earned (and before, unless it's secret). */
  how: string
  icon: string
  /** Hidden as "???" until earned. */
  secret?: boolean
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-sip', name: 'First Sip', how: 'Win your first Mah Jongg.', icon: '🍸' },
  { id: 'shaken', name: 'Shaken, Not Stirred', how: 'Win on a tile you picked yourself.', icon: '🍹' },
  { id: 'neat', name: 'Neat', how: 'Win a jokerless hand.', icon: '🥃' },
  { id: 'top-secret', name: 'Top Secret', how: 'Win with a concealed hand.', icon: '🤫' },
  { id: 'top-shelf', name: 'Top Shelf', how: 'Win a hand worth 50 or more.', icon: '💎' },
  { id: 'last-call', name: 'Last Call', how: 'Win with 8 or fewer tiles left in the wall.', icon: '🔔' },
  { id: 'happy-hour-special', name: 'Happy Hour Special', how: 'Win with more than 60 tiles still in the wall.', icon: '⚡' },
  { id: 'jokers-wild', name: "Joker's Wild", how: "Take a joker from someone's exposure.", icon: '🃏' },
  { id: 'busted', name: 'Busted', how: "Call someone's hand dead.", icon: '🚨' },
  { id: 'nobodys-mojito', name: "Nobody's Mojito", how: 'Play a wall game: the tiles run out and nobody wins.', icon: '🧱' },
  { id: 'no-training-wheels', name: 'No Training Wheels', how: 'Win with the Coach turned off.', icon: '🚲' },
  { id: 'ten-rounds', name: 'Ten Rounds', how: 'Win 10 Mah Jonggs.', icon: '🔟' },
  { id: 'fifty-rounds', name: 'The Regular', how: 'Win 50 Mah Jonggs.', icon: '🏅' },
  { id: 'night-winner', name: 'Life of the Party', how: 'Win a Game Night.', icon: '🎉' },
  { id: 'marathon', name: 'Closing Time', how: 'Finish a Game Night of 16 games.', icon: '🌙' },
  { id: 'tour', name: 'Bar Crawl', how: 'Win a Game Night at all five venues.', icon: '🗺️' },
  // Was "Straight Up" (win with quirks off). The id stays, so anyone who earned it keeps it.
  { id: 'straight-up', name: 'With a Twist', how: 'Win a Game Night With a Twist: quirks, cheating and all.', icon: '🍋' },
  { id: 'family-recipe', name: 'Family Recipe', how: "Win a game on your family's card.", icon: '📜' },
  { id: 'graduate', name: 'Graduate', how: 'Finish every Happy Hour lesson.', icon: '🎓' },
  { id: 'slayer', name: 'Grandmaster Slayer', how: 'Finish a Game Night ahead of Grandmaster Lin.', icon: '🐉' },
  { id: 'whole-gang', name: 'The Whole Gang', how: 'Unlock all twenty-one characters.', icon: '👯' },
  { id: 'high-score', name: 'High Score', how: 'Win three games in a row in one Game Night. Unlocks the Arcade tiles.', icon: '🕹️' },
  { id: 'green-thumb', name: 'Green Thumb', how: 'Win using only Bams and honors. Unlocks the Greenhouse tiles.', icon: '🌱' },
  { id: 'winter-night', name: 'Snow Day', how: 'Finish a Game Night in December. Unlocks the Peppermint tiles.', icon: '❄️' },
  { id: 'night-owl', name: 'Night Owl', how: 'Finish a Game Night after midnight. Unlocks the Starry Night tiles.', icon: '🦉' },
  { id: 'good-dogs', name: 'Who Let the Dogs In', how: 'Play a game with Biscuit, Archie and Leo all at the table.', icon: '🐕', secret: true },
  { id: 'bark-bark', name: 'Inside Voice', how: 'Hear Archie bark 10 times in one game.', icon: '📢', secret: true },
  { id: 'not-the-table', name: 'Not the Table!', how: 'See Leo get distracted 3 times in one game.', icon: '🙈', secret: true },
  { id: 'eeeee', name: 'Eeeeeeee!', how: 'Get swapped by Web 3 times in one game. You never see it coming.', icon: '👂', secret: true },
  { id: 'praise-jimothy', name: 'Praise Jimothy', how: 'Watch Jimothy win a hand. Look at him go.', icon: '🦝', secret: true },
  { id: 'babysitter', name: 'Babysitter', how: 'Win a game against Little Pip and Great-Grandma Pearl at the same table.', icon: '🧃', secret: true },
]

/** Tallies the table keeps during one game (things the result alone doesn't say). */
export interface GameTally {
  barks: number
  distractions: number
  swappedByWeb: number
  jokersTaken: number
  deadCalls: number
}

export const EMPTY_TALLY: GameTally = { barks: 0, distractions: 0, swappedByWeb: 0, jokersTaken: 0, deadCalls: 0 }

/** One finished game, from your seat. */
export interface GameFacts {
  result: GameResult
  /** Who sat at seats 1-3. */
  opponents: CharacterId[]
  wallLeft: number
  concealed: boolean
  coachOn: boolean
  privateCard: boolean
  tally: GameTally
  /** Mah Jonggs won so far, this one included. */
  mahjonggs: number
  /** Games in a row you've won this Game Night, this one included. */
  streak: number
}

/** A finished Game Night, from your seat. */
export interface NightFacts {
  won: boolean
  length: number
  venue: string
  /** Played without quirks (the With a Twist switch off). */
  straightUp: boolean
  /** Opponents you finished ahead of. */
  ahead: CharacterId[]
  /** Venues where you've now won a Game Night, this one included. */
  venuesWon: string[]
  /** When it ended: month 0-11 and hour 0-23, local time. */
  month: number
  hour: number
}

/** Things that can be earned off the table. */
export interface ProfileFacts {
  unlocked: (id: CharacterId) => boolean
  lessonsDone: number
  lessonsTotal: number
}

const HUMAN = 0

/** Achievement ids a finished game earns (whether or not they're already held). */
export function fromGame(f: GameFacts): string[] {
  const out: string[] = []
  const r = f.result
  const won = r.winner === HUMAN
  if (won) {
    out.push('first-sip')
    if (r.how === 'self' || r.how === 'heavenly') out.push('shaken')
    if (r.jokerless) out.push('neat')
    if (f.concealed) out.push('top-secret')
    if ((r.value ?? 0) >= 50) out.push('top-shelf')
    if (f.wallLeft <= 8) out.push('last-call')
    if (f.wallLeft > 60) out.push('happy-hour-special')
    if (!f.coachOn) out.push('no-training-wheels')
    if (f.privateCard) out.push('family-recipe')
    if (f.opponents.includes('pip') && f.opponents.includes('pearl')) out.push('babysitter')
    if (f.streak >= 3) out.push('high-score')
    const tiles = r.winningTiles ?? []
    if (tiles.length > 0 && tiles.every((k) => !k.startsWith('c') && !k.startsWith('d') && k !== 'DR')) out.push('green-thumb')
  }
  if (f.mahjonggs >= 10) out.push('ten-rounds')
  if (f.mahjonggs >= 50) out.push('fifty-rounds')
  if (r.winner === null && r.reason === 'wall') out.push('nobodys-mojito')
  if (r.winner !== null && r.winner !== HUMAN && f.opponents[r.winner - 1] === 'jimothy') out.push('praise-jimothy')
  if (f.tally.jokersTaken > 0) out.push('jokers-wild')
  if (f.tally.deadCalls > 0) out.push('busted')
  if (f.tally.barks >= 10) out.push('bark-bark')
  if (f.tally.distractions >= 3) out.push('not-the-table')
  if (f.tally.swappedByWeb >= 3) out.push('eeeee')
  if (['biscuit', 'archie', 'leo'].every((id) => f.opponents.includes(id as CharacterId))) out.push('good-dogs')
  return out
}

/** Achievement ids a finished Game Night earns. */
export function fromNight(f: NightFacts): string[] {
  const out: string[] = []
  if (f.won) out.push('night-winner')
  if (f.length >= 16) out.push('marathon')
  if (f.won && !f.straightUp) out.push('straight-up') // With a Twist
  if (f.ahead.includes('lin')) out.push('slayer')
  // Every venue, all five since Rainier Lodge and the Space Needle opened. Earned ids are never
  // taken back, so anyone who earned it on the first three keeps it (see newlyEarned).
  if (VENUE_IDS.every((v) => f.venuesWon.includes(v))) out.push('tour')
  if (f.month === 11) out.push('winter-night')
  if (f.hour < 5) out.push('night-owl')
  return out
}

/** Achievement ids earned off the table (lessons, unlocks). */
export function fromProfile(f: ProfileFacts): string[] {
  const out: string[] = []
  if (f.lessonsTotal > 0 && f.lessonsDone >= f.lessonsTotal) out.push('graduate')
  // The whole cast of twenty-one. Earned ids are never taken back (newlyEarned), so anyone who
  // earned it with the first fourteen keeps it.
  if (CAST.every((c) => f.unlocked(c.id))) out.push('whole-gang')
  return out
}

/**
 * The ones in `candidates` not already held, in the order they're listed above. Held ids stay held
 * whatever a goal later asks (Bar Crawl grew from three venues to five), so no save loses one.
 */
export function newlyEarned(held: readonly string[], candidates: readonly string[]): Achievement[] {
  return ACHIEVEMENTS.filter((a) => candidates.includes(a.id) && !held.includes(a.id))
}

export function achievement(id: string): Achievement | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id)
}
