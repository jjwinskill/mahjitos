import { CARD_FILES, familyCardId, getCard } from '../cards/registry'
import type { CardSection } from '../engine/card/types'
import type { GameEvent } from '../engine/game/types'
import type { SeatView } from '../engine/game/view'
import type { Seat } from '../engine/seats'
import type { RigSpec } from './rig'

/** What a step can check to know it's done. `events` are this seat's events since the step began. */
export interface StepContext {
  view: SeatView | null
  events: GameEvent[]
}

export type Panel = 'tiles' | 'card' | 'familyCard'

export interface LessonStep {
  /**
   * What Gary says: short sentences, plain English (he's the only one at the table who speaks it).
   * A function when the words depend on the table, like the payout after a win.
   */
  say: string | ((view: SeatView | null) => string)
  /**
   * The one thing to do now, shown apart from the explanation. Every step that waits (`until`)
   * has one. A function when it depends on the table (what the Charleston is asking, say).
   */
  doThis?: string | ((view: SeatView | null) => string)
  /** For the tile gallery: which tiles glow. */
  tiles?: string[]
  /** For the card panel: which section (and line) to point at. */
  focus?: { section: string; line?: number }
  /**
   * Advances by itself when true. Without it, Gary waits for "Next". Checks read the table
   * (the view), not just recent events, so doing the thing a moment early still counts.
   */
  until?: (c: StepContext) => boolean
  /** When the moment for this step has passed (you passed on the call, say): what happened. */
  missed?: (view: SeatView) => string | null
}

export interface Lesson {
  id: string
  title: string
  blurb: string
  /** Panel lessons show a gallery or the card instead of the table. */
  panel?: Panel
  /** Table lessons play a pre-arranged game on the Mahjitos Card. */
  game?: Omit<RigSpec, 'config'> & { east: Seat; secondCharleston?: boolean }
  /** Opponents' first discards, by seat, as tile kinds. */
  script?: Partial<Record<Seat, string[]>>
  steps: LessonStep[]
}

/** The words Gary says for a step right now. */
export function sayText(step: LessonStep, view: SeatView | null): string {
  return typeof step.say === 'function' ? step.say(view) : step.say
}

/** What the step asks you to do right now, if anything. */
export function doText(step: LessonStep, view: SeatView | null): string | null {
  if (!step.doThis) return null
  return typeof step.doThis === 'function' ? step.doThis(view) : step.doThis
}

// ---- checks (they read the table, so they still hold if you acted before Gary asked) ----

const CHARLESTON_ORDER = ['first-right', 'first-across', 'first-left', 'vote', 'second-left', 'second-across', 'second-right', 'courtesy-offer', 'courtesy-pass']

/** The Charleston has moved past this step (or is over). */
const charlestonPast = (c: StepContext, step: string) => {
  const v = c.view
  if (!v) return false
  if (!v.charleston) return v.phase !== 'charleston'
  return CHARLESTON_ORDER.indexOf(v.charleston.step) > CHARLESTON_ORDER.indexOf(step)
}
const playing = (c: StepContext) => !!c.view && c.view.phase !== 'charleston'
const myDiscards = (v: SeatView | null) => v?.discards.filter((d) => d.seat === 0).length ?? 0
const iExposed = (v: SeatView | null) => (v?.exposures[0].length ?? 0) > 0
const holds = (v: SeatView, kind: string) => v.rack.some((t) => t.kind === kind)
/** Biscuit's exposure still has its joker. */
const biscuitHasJoker = (v: SeatView | null) => !!v?.exposures[1][0]?.tiles.some((t) => t.kind === 'J')
/** Someone discarded this tile, the call window closed, and it's still lying there: the chance went by. */
const passedOn = (v: SeatView, seat: Seat, kind: string) => !v.calls && v.phase === 'play' && v.discards.some((d) => d.seat === seat && d.kind === kind)

const KIND_OF: Record<string, string> = { North: 'N', West: 'W', 'Nine Dot': 'd9' }

const PASSED = 'You passed on it. No harm done: press Restart to try again.'

// ---- the payout, told from the real result so the numbers always match the table ----

const BIG_CARD_BONUS = 10

function win(view: SeatView | null) {
  const r = view?.result
  if (!r || r.winner !== 0 || r.value === undefined) return null
  const line = getCard('practice-card').lines.find((l) => l.section === r.section && l.line === r.line)
  const concealed = !!line?.concealed
  const bonus = !concealed && r.exposureCount === 0 ? BIG_CARD_BONUS : 0
  const doubled = !!r.jokerless && !concealed
  return { r, bonus, base: r.value + bonus, doubled }
}

/** "Biscuit and I": the other players, with Gary speaking for himself. */
function others(view: SeatView, not: Seat): string {
  const names = ([1, 2, 3] as Seat[]).filter((s) => s !== not).map((s) => view.players[s]?.name ?? '')
  const rest = names.filter((n) => n !== 'Gary')
  if (rest.length < names.length) rest.push('I')
  return rest.join(' and ')
}

export function payoutWorth(view: SeatView | null): string {
  const w = win(view)
  if (!w) return 'Mah Jongg! You win!'
  return `Mah Jongg! You win! ${w.r.section} #${w.r.line} is worth ${w.r.value} points. That's the number at the right end of its line on the card.`
}

export function payoutBonus(view: SeatView | null): string {
  const w = win(view)
  if (!w) return 'Now everyone pays the winner.'
  const parts = [w.bonus ? `Jumbo Card bonus: you won with nothing exposed, so add ${w.bonus}. That's ${w.base}.` : `Its value is ${w.base}.`]
  parts.push(w.doubled ? `You used no jokers, so it doubles: ${w.base * 2}.` : 'Win with no jokers and it doubles.')
  return parts.join(' ')
}

export function payoutWho(view: SeatView | null): string {
  const w = win(view)
  if (!w || !view) return 'The player who threw your winning tile pays double. Everyone else pays once.'
  const pay = view.result!.payments
  if (w.r.how === 'discard' && w.r.discarder !== undefined) {
    const d = w.r.discarder
    const rest = ([1, 2, 3] as Seat[]).find((s) => s !== d)!
    return `${view.players[d]?.name} threw your winning tile and pays double: ${-pay[d]}. ${others(view, d)} pay ${-pay[rest]} each. You collect ${pay[0]}.`
  }
  return `You picked it yourself, so everyone pays double: ${-pay[1]} each. You collect ${pay[0]}.`
}

// ---- your family's card, toured section by section ----

const SECTION_TALK: [RegExp, (s: CardSection) => string][] = [
  [/^(19|20)\d\d$/, (s) => `Year hands spell out ${s.name}, with Soap as the 0.`],
  [/2468/, () => 'Even numbers only: 2, 4, 6 and 8, in all sorts of combinations.'],
  [/13579/, () => 'Odd numbers only: 1, 3, 5, 7 and 9.'],
  [/369/, () => 'Only 3s, 6s and 9s.'],
  [/like|matching/i, () => 'You pick the number, and it\'s the same in every group. Great when you hold lots of one number.'],
  [/consecutive|run/i, () => 'Runs: numbers in a row, like 4, 5, 6. Slide them up or down. Experts say these are the most flexible hands, and the computer agrees.'],
  [/wind|dragon/i, () => 'Mostly winds and dragons, with few numbers or none.'],
  [/math/i, () => 'Math hands: the numbers add up or multiply. The + and = signs are decoration; only the tiles count.'],
  [/brain/i, () => 'The clever ones. Read these slowly, maybe twice.'],
  [/single|pair/i, () => 'All singles and pairs, so no jokers allowed. Hard to get, and worth a lot.'],
  [/quint/i, () => 'Quints: five alike. There are only four of each tile, so every quint needs a joker.'],
  [/mojito/i, () => 'Our house specials. Limes are flowers, mint is the Green Dragon, ice is Soap. Cheers.'],
]

function sectionTalk(s: CardSection): string {
  const talk = SECTION_TALK.find(([re]) => re.test(s.name))
  if (talk) return talk[1](s)
  return s.note ? `${s.name}. The card's note says: ${s.note.replace(/\.?$/, '.')}` : `${s.name}. Take a good look.`
}

/** The family-card tour, built from whichever card is loaded, so it never points at a missing section. */
export function familySteps(cardId = familyCardId()): LessonStep[] {
  // The raw file is enough here (expanding every hand at startup isn't needed).
  const file = CARD_FILES.find((f) => f.id === cardId)!
  const practice = cardId === 'practice-card'
  return [
    {
      say: practice
        ? "No family card is loaded yet, so let's tour the Mahjitos Card again. Your family's card will work the same way. I'll light up one section at a time."
        : `This is the card your family plays: ${file.name}. Same rules as the Mahjitos Card: colors are suits, C means concealed, the number is the value. I'll light up one section at a time.`,
    },
    ...file.sections.map((s) => ({ say: sectionTalk(s), focus: { section: s.name } })),
    { say: "That's the card. Happy Hour is over, but I'm always around. Now go win something!" },
  ]
}

// ---- the lessons ----

const SUITS = ['b', 'c', 'd'].flatMap((s) => Array.from({ length: 9 }, (_, i) => `${s}${i + 1}`))

export const LESSONS: Lesson[] = [
  {
    id: 'tiles',
    title: 'Meet the tiles',
    blurb: 'Bams, Craks, Dots, winds, dragons, flowers and the all-important joker.',
    panel: 'tiles',
    steps: [
      { say: "Hi! I'm Gary. Welcome to Happy Hour. I'll teach you American Mah Jongg, one small step at a time. The others at the table… you'll see." },
      {
        say: 'First, the big picture. Four players each hold 13 tiles. You take turns picking up a tile and throwing one away. The first to match a hand on the card wins.',
      },
      {
        say: 'Here are the tiles, on the right. There are 152 in all. Most belong to one of three suits: Bams, Craks and Dots. Each suit runs 1 to 9, four of every tile.',
        tiles: SUITS,
      },
      { say: "Bams are bamboo sticks. The One Bam is a little bird. Don't count sticks: read the small number in the top-left corner.", tiles: SUITS.slice(0, 9) },
      { say: 'Craks show a Chinese numeral above a red character. Same trick: the corner number tells you which one it is.', tiles: SUITS.slice(9, 18) },
      { say: 'Dots are circles. One Dot is one big circle. Nine Dot is nine little ones.', tiles: SUITS.slice(18) },
      { say: 'Next, four winds: North, East, West and South. Their corners say N, E, W and S. There are four of each.', tiles: ['N', 'E', 'W', 'S'] },
      {
        say: 'Three dragons: Red, Green and White. Each one goes with a suit. Red goes with Craks, Green with Bams, and White with Dots.',
        tiles: ['DR', 'DG', 'DW'],
      },
      {
        say: 'The White Dragon has a nickname: Soap. Soap also counts as a zero, so the year 2026 is 2, Soap, 2, 6. Its corner says 0 to remind you.',
        tiles: ['DW'],
      },
      { say: "Eight flowers. They're all the same: any flower matches any other flower.", tiles: ['F'] },
      {
        say: 'And eight jokers, the wild tiles. A joker can stand in for any tile in a group of three or more matching tiles. Never in a single, never in a pair.',
        tiles: ['J'],
      },
      { say: "That's the whole set! Next lesson: the card, which tells you what to build." },
    ],
  },
  {
    id: 'card',
    title: 'Reading the card',
    blurb: 'What the card is, what the colors mean, and how a hand is worth points.',
    panel: 'card',
    steps: [
      {
        say: "On the right is a card. Each line on it is one hand: a recipe for exactly 14 tiles. Build any one line and you win. A new card comes out every year; your family's works the same way.",
      },
      {
        say: 'Look at the line marked in green. Read it in groups: 2222 means four 2s, 444 means three 4s, and so on.',
        focus: { section: '2468', line: 1 },
      },
      {
        say: "Groups have names. Two alike is a pair. Three alike is a pung. Four is a kong. Five is a quint. You'll hear these a lot.",
        focus: { section: '2468', line: 1 },
      },
      {
        say: "Colors are suits. Same color, same suit. The colors don't say which suit: you choose. After the 'or', teal and purple mean two different suits.",
        focus: { section: '2468', line: 1 },
      },
      {
        say: 'Letters: F is a flower. N, E, W and S are winds. D is a dragon: the one that goes with that group\'s suit. And 0 is Soap.',
        focus: { section: '2468', line: 2 },
      },
      {
        say: 'A small x means you pick the number, and it\'s the same number in every group. FFF xxxx xxx xxxx could be three flowers and a pile of 7s.',
        focus: { section: 'Like Numbers', line: 1 },
      },
      {
        say: '"Any run" means the numbers go in a row, like 1 and 2. You can slide them: 4 and 5 works, so does 8 and 9.',
        focus: { section: 'Consecutive Run', line: 2 },
      },
      {
        say: "The number on the right is what the hand is worth. A C in front means concealed: you can't take other players' discards for it, except your winning tile.",
        focus: { section: 'Singles & Pairs', line: 1 },
      },
      {
        say: 'Remember, jokers never go in singles or pairs. So these hands are hard to get, and worth a lot.',
        focus: { section: 'Singles & Pairs' },
      },
      { say: 'At the table, press Tab (or the Card button) to pull the card down over the table any time; play waits while it\'s open. The Coach strip above your rack lays out the hand you\'re closest to. Next: the Charleston!' },
    ],
  },
  {
    id: 'charleston',
    title: 'The Charleston',
    blurb: 'Passing tiles before play: right, across, left.',
    game: {
      east: 3,
      secondCharleston: false,
      // Bubbles opens play by throwing a joker (jokers can't be passed, and nobody can call one), so
      // no call pops up while Gary wraps up.
      racks: [['F', 'F', 'b5', 'b5', 'b5', 'c5', 'c5', 'd5', 'd5', 'N', 'DR', 'b9', 'c1'], 13, 13, { with: ['J'], total: 14 }],
    },
    script: { 3: ['J'] },
    steps: [
      { say: 'Before play, everyone swaps tiles they don\'t want. It\'s called the Charleston, like the dance. You pass 3 tiles right, then across, then left.' },
      {
        say: "Your tiles are along the bottom. Two flowers and lots of 5s: that's close to a hand called Like Numbers. Pass what doesn't fit.",
        doThis: 'Click North, Red Dragon and Nine Bam. Then Pass.',
        until: (c) => charlestonPast(c, 'first-right'),
      },
      {
        say: 'Three new tiles came in from your left. They glow green for a moment. This pass goes across, to me.',
        doThis: 'Choose 3 tiles (H lets the Coach choose). Then Pass.',
        until: (c) => charlestonPast(c, 'first-across'),
      },
      {
        say: "Last pass: to the left. The Blind buttons pass along tiles coming to you, unseen. They're for when you have nothing to give.",
        doThis: 'Choose 3 tiles. Then Pass.',
        until: (c) => charlestonPast(c, 'first-left'),
      },
      { say: 'Normally a second Charleston comes next, passing the other way: left, across, right. Anyone can say stop. We\'ll skip it today.' },
      {
        say: 'Last, the courtesy pass. You and the player across (me!) may swap up to 3 tiles. We each pick a number; the smaller one wins.',
        doThis: (v) => {
          const c = v?.charleston
          if (c?.step === 'courtesy-pass' && !c.mine) return `Choose ${c.agreed} tile${c.agreed === 1 ? '' : 's'} to swap. Then Pass.`
          return 'Click a number. 0 means no thanks.'
        },
        until: playing,
      },
      { say: "That's the Charleston! Your rack should look friendlier now. The Coach strip above your rack lays out the hand you're closest to." },
    ],
  },
  {
    id: 'turns',
    title: 'Picking and discarding',
    blurb: "Your turn: pick a tile, keep what helps, throw what doesn't.",
    game: {
      east: 0,
      // The opponents' first two discards are tiles you can't call, so nothing interrupts.
      racks: [['b3', 'b3', 'b3', 'b4', 'b4', 'b4', 'c3', 'c3', 'c4', 'c4', 'c4', 'W', 'd9', 'N'], { with: ['E', 'E'], total: 13 }, { with: ['d1', 'd1'], total: 13 }, { with: ['S', 'S'], total: 13 }],
      // The others pick first; your first pick is the Three Crak you need.
      wallTop: ['DR', 'DG', 'F', 'c3'],
      play: { seat: 0, stage: 'discard' },
    },
    script: { 1: ['E', 'E'], 2: ['d1', 'd1'], 3: ['S', 'S'] },
    steps: [
      { say: "Now let's play. You're East this time: see the East tag by your name, under your tiles. East starts with 14 tiles and goes first." },
      { say: 'Each turn has two parts. Pick a tile from the wall (the face-down tiles around the middle). Then discard (throw away) one.' },
      {
        say: 'East already has 14, so you skip the pick this once. You want Consecutive Run #2 (Tab shows the card). The West, North and Nine Dot don\'t fit.',
        doThis: 'Click the West to lift it. Click it again to discard.',
        until: (c) => myDiscards(c.view) >= 1,
      },
      { say: 'Meet the Coach: the strip above your rack. It lays out your closest hand like the card: tiles you hold in color, tiles you need as faint outlines.' },
      {
        say: 'Play goes to the right, around the table. On your turn, the game picks a wall tile for you. It lands at the right end of your rack.',
        doThis: (v) => {
          const junk = v && ['North', 'West', 'Nine Dot'].find((n) => holds(v, KIND_OF[n]))
          return junk ? `When your turn comes, discard the ${junk}.` : 'When your turn comes, discard a tile.'
        },
        until: (c) => myDiscards(c.view) >= 2,
      },
      { say: "See the Three Crak you picked? It fits your hand. That's the rhythm: pick, think, discard. Next: grabbing someone else's discard." },
    ],
  },
  {
    id: 'calling',
    title: 'Calling and exposing',
    blurb: 'Take a discard to finish a pung or kong, and show it on the table.',
    game: {
      east: 3,
      // After the Seven Crak, the others throw winds you can't call, so nothing pops up while Gary wraps up.
      racks: [['F', 'F', 'F', 'b7', 'b7', 'b7', 'b7', 'c7', 'c7', 'd7', 'd7', 'd7', 'N'], { with: ['W'], total: 13 }, { with: ['E'], total: 13 }, { with: ['c7', 'S'], total: 14 }],
      play: { seat: 3, stage: 'discard' },
    },
    script: { 1: ['W'], 2: ['E'], 3: ['c7', 'S'] },
    steps: [
      {
        say: 'You can grab a discard that finishes a group of 3 or more. That\'s called calling. Bubbles, on your left, is about to throw one.',
        doThis: 'When the box pops up, press Call for Pung.',
        until: (c) => iExposed(c.view),
        missed: (v) => (!iExposed(v) && passedOn(v, 3, 'c7') ? PASSED : null),
      },
      { say: 'You called it! Your three Seven Craks now sit face up, just above your rack. That\'s an exposure: everyone can see it, and it stays put.' },
      { say: "Why call? It's faster than waiting for the wall. The catch: now everyone can see what you're building." },
      { say: 'The rules: call only to make a pung, a kong or bigger, never a pair. And a C hand can\'t call at all, except for the winning tile.' },
      {
        say: "After a call it's your turn, so you finish it with a discard.",
        doThis: 'Discard the North.',
        until: (c) => myDiscards(c.view) >= 1,
      },
      { say: "Look how close you are: one more Seven Dot and that's Like Numbers #1. Next lesson: jokers." },
    ],
  },
  {
    id: 'jokers',
    title: 'Jokers and joker exchange',
    blurb: 'Where jokers can go, and how to take one from an exposure.',
    game: {
      east: 2,
      // After your turn, the others throw winds you can't call.
      racks: [['S', 'b2', 'b2', 'b2', 'b4', 'b4', 'b4', 'b6', 'b6', 'b6', 'b8', 'b8', 'b8'], { with: ['E'], total: 10 }, { with: ['E'], total: 13 }, { with: ['W'], total: 13 }],
      exposures: [[1, 'S', 2, 1]],
      wallTop: ['N'],
      play: { seat: 0, stage: 'pick' },
    },
    script: { 1: ['E'], 2: ['E'], 3: ['W'] },
    steps: [
      { say: 'Jokers are wild. A joker can be any tile in a group of 3 or more matching tiles. Never in a single, never in a pair.' },
      {
        say: 'Biscuit, on your right, exposed three Souths. One of them is a joker. You hold a real South, so you can trade it for that joker.',
        doThis: 'Click the glowing joker by Biscuit (or press J).',
        until: (c) => c.events.some((e) => e.type === 'jokerExchanged' && e.seat === 0) || (!!c.view && !biscuitHasJoker(c.view) && holds(c.view, 'J')),
        missed: (v) => (biscuitHasJoker(v) && myDiscards(v) > 0 ? 'You discarded before taking the joker. Press Restart to try again.' : null),
      },
      { say: "That's a joker exchange. Do it on your turn, after you pick and before you discard. Any player's exposure counts." },
      { say: 'Now your rack: three each of 2, 4, 6 and 8 Bam. 2468 #1 needs four 2s and four 8s. Your joker can be the fourth 2.' },
      { say: 'One more rule: a discarded joker is dead. Nobody can call it. So hang on to your jokers!' },
      {
        say: "Your turn isn't over yet. Finish it with a discard.",
        doThis: 'Discard the North.',
        until: (c) => myDiscards(c.view) >= 1,
      },
      { say: "That's jokers. Last stop at the table: winning!" },
    ],
  },
  {
    id: 'winning',
    title: 'Winning and paying',
    blurb: 'Declaring Mah Jongg, and how the payment works.',
    game: {
      east: 3,
      racks: [['b3', 'b3', 'b3', 'b4', 'b4', 'b4', 'b4', 'c3', 'c3', 'c3', 'c4', 'c4', 'c4'], 13, 13, { with: ['c4'], total: 14 }],
      play: { seat: 3, stage: 'discard' },
    },
    script: { 3: ['c4'] },
    steps: [
      {
        say: "You're one tile from Consecutive Run #2: you need a Four Crak. To win, you may call any discard, even one for a pair.",
        doThis: 'When the box pops up, press Mah Jongg!',
        until: (c) => c.view?.result?.winner === 0,
        // The box also offers Pung and Kong; taking one of those exposes the tiles instead of winning.
        missed: (v) => {
          if (v.phase !== 'play') return null
          if (iExposed(v)) return 'That called it for a group, not the win. Press Restart and choose Mah Jongg!'
          return passedOn(v, 3, 'c4') ? PASSED : null
        },
      },
      { say: payoutWorth },
      { say: payoutBonus },
      { say: payoutWho },
      { say: "Pick the winning tile from the wall yourself, and everyone pays double. In \"count wins\" Game Nights, skip the math: each win earns a mojito 🍸." },
      { say: "You know how to play! One more lesson: a tour of your family's card. Then come play a real Game Night. I'll be the normal one." },
    ],
  },
  {
    id: 'family',
    title: "Your family's card",
    blurb: 'A tour of the card your family plays, section by section.',
    panel: 'familyCard',
    steps: familySteps(),
  },
]

export function lesson(id: string): Lesson {
  const l = LESSONS.find((x) => x.id === id)
  if (!l) throw new Error(`No lesson ${id}`)
  return l
}
