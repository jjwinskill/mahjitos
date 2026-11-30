/**
 * The rules page: short, searchable entries in plain English. Mahjitos plays Jumbo Card rules by
 * default (docs/research/american-mahjong.md has the sources).
 */
export interface RuleEntry {
  title: string
  /** Extra words people might search for. */
  tags: string
  text: string
}

/** The whole game in five lines, shown above the reference. */
export const HOW_A_HAND_GOES: string[] = [
  'Everyone gets 13 tiles. East (the dealer) gets 14 and goes first.',
  'The Charleston: everyone passes 3 unwanted tiles right, then across, then left.',
  'Take turns: pick a tile from the wall, then discard (throw away) one, face up.',
  'Want the tile someone just threw? Call it to finish a group of 3 or more, which you then show face up, or to win.',
  'The first to match one hand on the card exactly says "Mah Jongg!" and the others pay.',
]

export const RULES: RuleEntry[] = [
  {
    title: 'The goal',
    tags: 'win mah jongg objective hand card',
    text: 'Be the first to make one exact hand from the card with 14 tiles. When you do, say "Mah Jongg!" (here: press the Mah Jongg! button, or M).',
  },
  {
    title: 'The tiles',
    tags: 'bam crak dot wind dragon flower joker soap set 152',
    text: '152 tiles: Bams, Craks and Dots numbered 1 to 9 (four of each), four each of the winds (N, E, W, S) and dragons (Red, Green, White), eight flowers and eight jokers.',
  },
  {
    title: 'Soap (the White Dragon)',
    tags: 'white dragon zero 0 year',
    text: 'The White Dragon is called Soap. On the card, 0 means Soap used as a zero, so a year like 2026 is 2, Soap, 2, 6. Used as a zero it belongs to no suit. As a dragon it goes with Dots.',
  },
  {
    title: 'Dragons and suits',
    tags: 'red green white matching opposite D',
    text: 'Each dragon belongs to a suit: Red with Craks, Green with Bams, White (Soap) with Dots. A D printed in a group\'s color means that suit\'s dragon, unless the note says otherwise.',
  },
  {
    title: 'Reading the card',
    tags: 'colors suit line section value X C concealed exposed',
    text: 'Each line is one hand. Same color means same suit, different colors mean different suits, and you choose which suits. The number at the right is the value. A C in front means concealed; no C (an X on paper cards) means you may call and expose.',
  },
  {
    title: 'Groups',
    tags: 'single pair pung kong quint sextet',
    text: 'A single is one tile, a pair two, a pung three of a kind, a kong four, a quint five, a sextet six. Tiles printed together as one word ("2468", "NEWS") are singles and pairs.',
  },
  {
    title: 'Jokers',
    tags: 'wild joker pairs singles',
    text: 'A joker can stand in for any tile in a pung, kong, quint or sextet. Never in a single or a pair, not even to win. Jokers can never be passed in the Charleston. A discarded joker is dead: nobody can call it.',
  },
  {
    title: 'Joker exchange',
    tags: 'swap redeem take joker exposure',
    text: 'On your turn, after you pick (or call), you may give a real tile that matches an exposure and take its joker, from anyone\'s exposure. You can do it more than once in a turn. The owner can\'t refuse.',
  },
  {
    title: 'The deal and East',
    tags: 'dealer east dice wall 14 13',
    text: 'East deals and goes first. East gets 14 tiles; everyone else gets 13. East discards first without picking. After each game, East passes to the right.',
  },
  {
    title: 'The Charleston',
    tags: 'pass right across left second courtesy',
    text: 'Before play, pass three tiles right, then across, then left. A second Charleston (left, across, right) follows unless anyone stops it. Last, an optional courtesy pass of 0 to 3 tiles with the player across: the smaller offer wins.',
  },
  {
    title: 'Blind pass',
    tags: 'steal blind charleston forward',
    text: 'On the last pass of each Charleston (the first left, the second right), you may forward one, two or all three of the tiles coming to you without looking at them, if you have nothing you want to give.',
  },
  {
    title: 'Your turn',
    tags: 'pick draw discard turn order counterclockwise',
    text: 'Pick a tile from the wall (or call the last discard), then discard one tile face up. Play goes to the right. Here the game picks your wall tile for you.',
  },
  {
    title: 'Calling a discard',
    tags: 'call claim expose pung kong priority',
    text: 'You may call the latest discard to complete a pung, kong, quint or sextet (which you then expose), or to win. Never to make a pair, except to win. A call to win beats a call to expose; between two equal calls, the player next in turn wins.',
  },
  {
    title: 'Exposures',
    tags: 'exposed face up concealed hand',
    text: 'A called group goes face up and stays there. Once you expose, you can only win with a hand not marked C. Concealed (C) hands may call a discard only to win.',
  },
  {
    title: 'Dead hands',
    tags: 'dead error mistake penalty',
    text: 'A hand is dead after a wrong Mah Jongg, or when its exposures fit no hand on the card (or need tiles that are all gone). Another player calls it dead, never you. A dead hand stops playing but still pays the winner.',
  },
  {
    title: 'Wall game',
    tags: 'draw no winner wall empty',
    text: 'If the wall runs out with no Mah Jongg, it\'s a wall game: no one wins and no one pays. Scoring by points, every hand that isn\'t dead scores 10.',
  },
  {
    title: 'Table rules',
    tags: 'house rules our table by the book jokers 10 blanks hot wall second charleston setup',
    text: 'Each Game Night picks its table rules in setup, for any card. "Our table" plays with 10 jokers and 4 blanks; "By the book" plays the standard 8 jokers and no blanks. You can also change the jokers (8 or 10), the blanks (0, 2, 4 or 6), the hot wall and the second Charleston. Extra tiles make the wall longer.',
  },
  {
    title: 'Blanks and the blank swap',
    tags: 'blank swap zombie discard secret',
    text: 'On your turn, after you pick, you may quietly put a blank into the discards and take any tile already there, except a joker. The tile just thrown is claimed by calling it, as usual. The swap doesn\'t use your turn: you still discard. A thrown blank is dead, and a blank is never part of a hand, so swap yours out before Mah Jongg. Press B, or the Swap a blank button.',
  },
  {
    title: 'Hot wall',
    tags: 'hot wall last wall call mah jongg only',
    text: 'With the hot wall on, once only the last wall is left, a discard can only be called for Mah Jongg: no more pungs, kongs or quints off the table.',
  },
  {
    title: 'False Mah Jongg',
    tags: 'wrong mah jongg error mistake declare dead quirk',
    text: 'A Mah Jongg is checked at once. A wrong one makes the hand dead: its earlier exposures stay up (their jokers can still be taken), and nobody pays. With forgiving mode on (the default), your Mah Jongg button only works when it\'s real. With a Twist, Pip, Pearl and Biscuit sometimes jump the gun.',
  },
  {
    title: 'Paying (Jumbo Card rules)',
    tags: 'money payment score points discarder self picked jokerless bonus',
    text: 'Start with the hand\'s value. A hand not marked C, won with nothing exposed, adds 10. Won off a discard: the player who threw it pays double, the others once (if the winner has three exposures, the thrower pays for everyone: 4 times). Picked it yourself: everyone pays double. No jokers in the winning hand (and not a C hand): every payment doubles again.',
  },
  {
    title: 'Heavenly and Earthly hands',
    tags: 'heavenly earthly east first',
    text: 'If East holds Mah Jongg before the Charleston, that\'s a Heavenly Hand: everyone pays double. If East has it after the Charleston, before discarding, it\'s an Earthly Hand, paid as self-picked.',
  },
  {
    title: 'The Coach',
    tags: 'help hint suggest closest away undo',
    text: 'The Coach box lists the hands you are closest to and how many tiles away each is. A purple bar marks the tile it would pass or discard; press H to pick it. While the Coach is on, Z takes back your last discard.',
  },
  {
    title: 'Counting wins',
    tags: 'mojito glass score game night',
    text: 'In a "count wins" Game Night, each Mah Jongg serves the winner a mojito 🍸. Most glasses at the end of the night wins. The results always show wins, money and points; the one you chose decides the night.',
  },
  {
    title: 'Points',
    tags: 'points score tournament self picked jokerless discarder penalty',
    text: 'Scoring by points, the winner scores the hand\'s value, plus 10 if self-picked and a bonus if jokerless (20 on Jumbo Card rules, 10 on Guild Card rules; not for concealed or Singles and Pairs hands). The player who threw the winning tile loses points when the winner has exposures (Jumbo Card: 10, 20 with two, 25 with three; League: 10 with two, 25 with three). A wall game gives every live hand 10. Nobody else loses anything.',
  },
  {
    title: 'How long a Game Night runs',
    tags: 'length round tournament single endless last call games',
    text: 'A single game, one round (4 games, so everyone deals once), two rounds (8), a tournament (16), or endless. The final game gets a Last Call banner.',
  },
  {
    title: 'With a Twist',
    tags: 'twist quirks cheating web straight up by the book',
    text: 'With a Twist is a Game Night switch, off by default. Off, everyone plays by the book at their star level. On, the characters\' quirks come out: Web cheats, Biscuit chews jokers, and Pip might call a false Mah Jongg. Hover over a seat to see its quirks.',
  },
]

/** Entries matching every word of the query, title matches first. */
export function searchRules(query: string): RuleEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return RULES
  const hit = (r: RuleEntry, w: string) => `${r.title} ${r.tags} ${r.text}`.toLowerCase().includes(w)
  return RULES.filter((r) => words.every((w) => hit(r, w))).sort(
    (a, b) => Number(words.some((w) => b.title.toLowerCase().includes(w))) - Number(words.some((w) => a.title.toLowerCase().includes(w))),
  )
}
