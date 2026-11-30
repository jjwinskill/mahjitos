/**
 * The cast of twenty-one (docs/cast.md): the original twelve, Archie and Leo, and the seven QoL newcomers (Vizige, the Troll, the
 * Bigfoot, Dr. Frazzle Heron, Ike Isotope, Captain Kapow and Comrade Lenin). Each character is a star rating plus personality quirks;
 * Game Nights without "With a Twist" drop the quirks and keep the stars.
 */
export type CharacterId =
  | 'biscuit'
  | 'bubbles'
  | 'hoot'
  | 'web'
  | 'gary'
  | 'rhonda'
  | 'jimothy'
  | 'lin'
  | 'cloudy'
  | 'shell'
  | 'pearl'
  | 'pip'
  | 'archie'
  | 'leo'
  | 'vizige'
  | 'troll'
  | 'bigfoot'
  | 'frazzle'
  | 'ike'
  | 'kapow'
  | 'lenin'

/**
 * How a character talks at the table (docs/plan-qol.md, Q8):
 * - english: plain English sentences, no emoji, unless the character has `signatureEmoji` (Frazzle and Kapow), which may appear.
 * - mandarin: Lin only, simplified Chinese, never translated in the game (docs/lin-lines.md).
 * - emoji: emoji and symbols. The older cast keep their sounds ("Bork!", "hoo", "zzz"); lines for the QoL events have no letters.
 * - whoAmI: Vizige, who says variations of "Who am I?" plus a few emoji.
 */
export type Speaks = 'emoji' | 'english' | 'mandarin' | 'whoAmI'

export interface Quirks {
  /** Vizige ("Who am I?"): drifts toward the section of whoever exposed last, trying them on. */
  triesOn?: boolean
  /** The Troll ("Under the bridge"): never calls a discard; only draws from the wall, so he can only win by self-pick. */
  neverCalls?: boolean
  /** The Bigfoot ("Elusive"): prefers concealed hands, so there's little to read. */
  prefersConcealed?: boolean
  /** Dr. Frazzle Heron ("Too refined"): won't go for a hand worth less than this. */
  minHandValue?: number
  /** Ike Isotope ("Hypothesis"): the chance, when he settles on a target, that he announces its section aloud. */
  announcesSection?: number
  /** Captain Kapow ("Heroic save"): when he can tell a tile wins for someone, he won't throw it. */
  heroicSave?: boolean
  /** Comrade Lenin ("Five-Year Plan"): picks a hand at the deal and never changes it. */
  fiveYearPlan?: boolean
  /** Biscuit: chance per discard to throw away a joker ("it looked chewy"). */
  chewsJokers?: number
  /** Bubbles: forgets her target hand every few turns. */
  forgetful?: boolean
  /** Professor Hoot: chases flashy high-value hands. */
  flashy?: boolean
  /** Web: swaps a tile with someone every 3 to 5 of his turns. */
  cheats?: boolean
  /** Web: his hearing aid goes off and on; while off he sometimes misses a call. */
  hearingAid?: boolean
  /** Rhonda: calls everything she can. */
  callsEverything?: boolean
  /** Jimothy: hoards jokers, never lets one go. */
  hoardsJokers?: boolean
  /** Cloudy: plays only for jokerless hands. */
  jokerless?: boolean
  /** Captain Shell: the defender. */
  wall?: boolean
  /** Great-Grandma Pearl: naps between turns (cosmetic pauses), defends perfectly. */
  naps?: boolean
  /** Little Pip: picks the "prettiest" hands (flowers and dragons), plays instantly. */
  pretty?: boolean
  /** Archie: barks far too often, and always when he's one tile from Mah Jongg (a tell). */
  barks?: boolean
  /** Leo: every so often gets "distracted" for a turn or two and plays at random. */
  distractible?: boolean
  /**
   * Pip, Pearl and Biscuit: a tile from Mah Jongg, the chance each turn that they declare it anyway.
   * The declaration is checked at once and the hand is dead (docs/plan-qol.md, Q6).
   */
  falseMahjongg?: number
}

export interface Character {
  id: CharacterId
  name: string
  stars: 1 | 2 | 3 | 4 | 5
  /** One line for the picker. */
  blurb: string
  speaks: Speaks
  quirks: Quirks
  /** Thinking-time multiplier (Hoot slow, Pip instant). */
  pace: number
  /** Locked until this happens (shown under the silhouette). */
  unlock?: { hint: string }
  /** Babble voice for chatter sounds (M7). */
  voice: { pitch: number; rate: number }
  /** English speakers who mix in a few signature emoji (Frazzle, Kapow), and Lenin's emoji palette. */
  signatureEmoji?: string[]
  /**
   * Unlocks once you've finished this many games (lessons don't count). Set alongside `unlock`, whose hint says so.
   * Chunk 6 adds the games-finished counter and chunk 9 wires the unlock.
   */
  unlockAfterGames?: number
  /** Unlocks once you've won this many Mah Jonggs in Game Nights. Set alongside `unlock`, whose hint says so. */
  unlockAfterMahjonggs?: number
}

export const CAST: Character[] = [
  {
    id: 'biscuit',
    name: 'Biscuit',
    stars: 1,
    blurb: 'A golden retriever puppy. Switches hands constantly; sometimes chews a joker.',
    speaks: 'emoji',
    quirks: { chewsJokers: 0.2, falseMahjongg: 0.1 },
    pace: 0.8,
    voice: { pitch: 1.5, rate: 1.4 },
  },
  {
    id: 'bubbles',
    name: 'Bubbles',
    stars: 1,
    blurb: 'A horned fancy goldfish in a bowl on wheels. Forgets which hand she is building.',
    speaks: 'emoji',
    quirks: { forgetful: true },
    pace: 1,
    voice: { pitch: 1.8, rate: 1.1 },
  },
  {
    id: 'hoot',
    name: 'Professor Hoot',
    stars: 2,
    blurb: 'An owl in tweed. By the book, slow, and always chasing the flashy hands.',
    speaks: 'emoji',
    quirks: { flashy: true },
    pace: 2,
    voice: { pitch: 0.8, rate: 0.7 },
  },
  {
    id: 'web',
    name: 'Web',
    stars: 3,
    blurb: 'Webster, 80-something, big glasses, hearing aid. Solid player. Cheats.',
    speaks: 'english',
    quirks: { cheats: true, hearingAid: true },
    pace: 1.3,
    voice: { pitch: 0.7, rate: 0.8 },
  },
  {
    id: 'gary',
    name: 'Gary',
    stars: 3,
    blurb: 'A perfectly normal man in a polo shirt. Balanced, sensible, polite.',
    speaks: 'english',
    quirks: {},
    pace: 1,
    voice: { pitch: 1, rate: 1 },
  },
  {
    id: 'rhonda',
    name: 'Rhonda Rush',
    stars: 3,
    blurb: 'A roller-derby jammer. Calls everything, exposes early, plays fast.',
    speaks: 'english',
    quirks: { callsEverything: true },
    pace: 0.6,
    voice: { pitch: 1.2, rate: 1.5 },
    unlock: { hint: "Finish a game on Fast speed. She can't stand waiting." },
  },
  {
    id: 'jimothy',
    name: 'Jimothy',
    stars: 3,
    blurb: 'The viral Seattle raccoon. Hoards jokers. Look at him go.',
    speaks: 'emoji',
    quirks: { hoardsJokers: true },
    pace: 1.1,
    voice: { pitch: 1.6, rate: 1.2 },
  },
  {
    id: 'lin',
    name: 'Grandmaster Lin',
    stars: 4,
    blurb: 'A Chinese mahjong champion meeting the American card. Fast, sharp, rude.',
    speaks: 'mandarin',
    quirks: {},
    pace: 0.7,
    voice: { pitch: 0.9, rate: 1.2 },
    unlock: { hint: "Win 3 Mah Jonggs. She doesn't play beginners." },
    unlockAfterMahjonggs: 3,
  },
  {
    id: 'cloudy',
    name: 'Cloudy',
    stars: 4,
    blurb: 'A Samoyed diva. Throws every joker away. Rarely wins, but every win pays double.',
    speaks: 'emoji',
    quirks: { jokerless: true },
    pace: 1,
    voice: { pitch: 1.3, rate: 0.9 },
  },
  {
    id: 'shell',
    name: 'Captain Shell',
    stars: 4,
    blurb: 'A tortoise in a hard hat. Never feeds you a tile. Happy with a wall game.',
    speaks: 'emoji',
    quirks: { wall: true },
    pace: 1.6,
    voice: { pitch: 0.6, rate: 0.6 },
    unlock: { hint: "Play a game out to the wall. Nobody wins, and he's thrilled." },
  },
  {
    id: 'pearl',
    name: 'Great-Grandma Pearl',
    stars: 5,
    blurb: '102, playing since 1937. Reads every exposure. Naps, then wins.',
    speaks: 'english',
    quirks: { naps: true, wall: true, falseMahjongg: 0.05 },
    pace: 1.4,
    voice: { pitch: 1.1, rate: 0.7 },
    unlock: { hint: 'Finish a Game Night ahead of a ★★★ (or better) opponent.' },
  },
  {
    id: 'pip',
    name: 'Little Pip',
    stars: 5,
    blurb: '6 years old, with a Nojito. Picks the prettiest hands. Always right.',
    speaks: 'english',
    quirks: { pretty: true, falseMahjongg: 0.05 },
    pace: 0.3,
    voice: { pitch: 2, rate: 1.6 },
    unlock: { hint: 'Win your first Mah Jongg.' },
  },
  {
    id: 'archie',
    name: 'Archie',
    stars: 3,
    blurb: 'A blue merle corgi with a pirate patch and ice-blue eyes. Herds tiles well. Barks. A lot.',
    speaks: 'emoji',
    quirks: { barks: true },
    pace: 0.9,
    voice: { pitch: 1.35, rate: 1.3 },
  },
  {
    id: 'leo',
    name: 'Leo',
    stars: 2,
    blurb: 'A miniature Doberman named after a lion, and he believes it. Sharp, until he gets… distracted.',
    speaks: 'emoji',
    quirks: { distractible: true },
    pace: 0.7,
    voice: { pitch: 1.9, rate: 1.7 },
  },
  {
    id: 'vizige',
    name: 'Vizige',
    stars: 3,
    blurb: "A paste-up face off Seattle's walls. Tries on whoever exposed last. Who am I?",
    speaks: 'whoAmI',
    quirks: { triesOn: true },
    pace: 1,
    voice: { pitch: 0.95, rate: 0.9 },
  },
  {
    id: 'troll',
    name: 'The Troll',
    stars: 2,
    blurb: 'The troll from under the bridge, out for game night. Never calls a discard.',
    speaks: 'emoji',
    quirks: { neverCalls: true },
    pace: 1.5,
    voice: { pitch: 0.62, rate: 0.7 },
  },
  {
    id: 'bigfoot',
    name: 'The Bigfoot',
    stars: 3,
    blurb: 'A mural-bright sasquatch. Keeps his hand concealed. Rarely seen, hard to read.',
    speaks: 'emoji',
    quirks: { prefersConcealed: true },
    pace: 1.2,
    voice: { pitch: 0.7, rate: 0.85 },
  },
  {
    id: 'frazzle',
    name: 'Dr. Frazzle Heron',
    stars: 3,
    blurb: "A pompous Seattle radio psychiatrist. Won't stoop to the cheapest hands.",
    speaks: 'english',
    quirks: { minHandValue: 30 },
    pace: 1.2,
    voice: { pitch: 0.85, rate: 1 },
    signatureEmoji: ['🥗', '🍳', '🛋️', '🍷', '📻', '🧠'],
    unlock: { hint: 'Finish 4 games.' },
    unlockAfterGames: 4,
  },
  {
    id: 'ike',
    name: 'Ike Isotope',
    stars: 4,
    blurb: 'An excitable TV scientist in a bow tie. Sometimes announces his hypothesis.',
    speaks: 'english',
    quirks: { announcesSection: 0.35 },
    pace: 0.8,
    voice: { pitch: 1.25, rate: 1.45 },
    unlock: { hint: 'Finish 8 games.' },
    unlockAfterGames: 8,
  },
  {
    id: 'kapow',
    name: 'Captain Kapow',
    stars: 4,
    blurb: "A masked rock-and-roll superhero. Won't throw you the winning tile if he can tell.",
    speaks: 'english',
    quirks: { heroicSave: true },
    pace: 0.7,
    voice: { pitch: 1.05, rate: 1.3 },
    signatureEmoji: ['🦇', '⚡', '🎸'],
    unlock: { hint: 'Finish 12 games.' },
    unlockAfterGames: 12,
  },
  {
    id: 'lenin',
    name: 'Comrade Lenin',
    stars: 2,
    blurb: 'A bronze statue, dressed for the holidays. Picks a hand at the deal and sticks to it.',
    speaks: 'emoji',
    quirks: { fiveYearPlan: true },
    pace: 1.4,
    voice: { pitch: 0.66, rate: 0.6 },
    signatureEmoji: ['🗿', '✊', '🎄', '🌈'],
    unlock: { hint: 'Finish 16 games.' },
    unlockAfterGames: 16,
  },
]

export function character(id: CharacterId): Character {
  const c = CAST.find((x) => x.id === id)
  if (!c) throw new Error(`No character ${id}`)
  return c
}
