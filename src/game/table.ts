import { EMPTY_TALLY, achievement, fromGame, fromNight, fromProfile, newlyEarned, type Achievement, type GameTally } from './achievements'
import { useSyncExternalStore } from 'react'
import { defaultCardId, getCard } from '../cards/registry'
import type { Card } from '../engine/card/expand'
import { RuleError, apply, newGame } from '../engine/game/engine'
import type { Action, GameEvent, GameState } from '../engine/game/types'
import { blankTargets, eventsFor, viewFor, type SeatView } from '../engine/game/view'
import { freshSeed } from '../engine/rng'
import type { Seat } from '../engine/seats'
import { tileName } from '../engine/tiles'
import { Opponent } from '../opponents/brain'
import { ScriptedOpponent } from '../tutorial/scripted'
import { LESSONS, lesson as lessonById } from '../tutorial/lessons'
import { rig } from '../tutorial/rig'
import { babble, playSfx, setMuted, setTension, setVolumes } from '../audio'
import { playEvents } from './sound'
import { newTileSets } from './tileSetUnlocks'
import { everywhere, kitTileSet, LESSON_TILE_SET, withSwap, type KitPart } from './kits'
import type { VenueId } from '../art/venues'
import { setActiveTileSet } from '../art/textures'
import type { TileSet } from '../art/tileSets'
import { CAST, character, type CharacterId } from '../cast/cast'
import { PEARL_NAPS, WEB_WHISTLES, type ChatEvent } from '../cast/chatter'
import {
  beatDelays,
  dogReactions,
  lineFor,
  linTaunt,
  pickBanter,
  rememberBanter,
  type BanterEvent,
  type BanterOptions,
  type BanterWho,
  type Bubble,
  type Dog,
} from './chatterPicker'
import { countFinishedGame, isUnlocked, loadProgress, migrateProgress, saveProgress, unlock, unlockByGame, unlockByGames, unlockByMahjonggs, type Progress } from './progress'
import {
  BIRD,
  NEAR_CALL_TALK,
  TalkPacer,
  birdLines,
  callLines,
  endLines,
  falseMahJonggLines,
  forced,
  heroicSaveLine,
  hotTileLine,
  hypothesisLine,
  isHotTile,
  jokerGrabLines,
  moveLine,
  newGameTalk,
  resolveLine,
  sawPlayLines,
  triesOnNow,
  type TalkLine,
  type TalkTable,
} from './tableTalk'
import { MOODS, type Mood } from '../art/portraits'
import type { AvatarSpec } from '../art/avatar'
import { activeAccount, createAccount, deleteAccount, setActiveAccount, updateAccount, type Account } from './accounts'
import { loadStats, recordGameStats, recordNightStats, saveStats, type Stats } from './stats'
import { deadReasonFrom } from '../engine/game/analysis'
import { viewCounts, viewShapes, viewUnseen, viewVisible } from '../engine/game/view'
import { callOptions, canDeclare, leavesNoHand, type CallOption } from './callOptions'
import {
  blankSwapHint,
  blankSwapPick,
  callHint,
  closestHands,
  coachRead,
  jokerHint,
  suggestDiscard,
  suggestPass,
  targetVersion,
  type CoachHand,
  type CoachRead,
  type CoachTarget,
} from './coach'
import { knowledgeOf } from './cardCheck'
import { finishGame, type Decider } from '../engine/game/simulate'
import { standIn } from './skipAhead'
import { distance, exposuresFit } from '../engine/card/match'
import {
  dealtRack,
  handLayout,
  handWords,
  placeTile,
  rackTiles,
  sortBySuit,
  sortByHand,
  syncRack,
  type RackChange,
  type RackState,
} from './rackOrder'
import type { ConcreteHand } from '../engine/card/expand'
import { SPEEDS, discardBeat, loadSettings, saveSettings, speedFactor, type Settings, type Speed } from './settings'
import {
  isOver,
  loadGameNight,
  newGameNight,
  recordGame,
  saveGameNight,
  standings,
  wins,
  type GameNight,
  type GameNightSetup,
} from './gameNight'

export const HUMAN: Seat = 0
/** The default table for a first Game Night. */
export const DEFAULT_OPPONENTS: [CharacterId, CharacterId, CharacterId] = ['gary', 'archie', 'biscuit']

export type Screen = 'players' | 'avatar' | 'menu' | 'setup' | 'table' | 'card' | 'settings' | 'happyHour' | 'lesson'
export interface JokerSwap {
  target: Seat
  exposure: number
  /** Your natural tile that goes in. */
  tile: number
}
export type Overlay = null | 'card' | 'help' | 'pause' | 'record' | 'rules' | 'achievements' | 'sort' | 'blank' | 'more' | 'firstNight'
/** The panels Settings & More opens over the title screen; closing one comes back to Settings & More. */
const MORE_PANELS: readonly Overlay[] = ['record', 'achievements', 'rules']
/** Overlays that cover the table and hold play until they close. */
const PAUSING: readonly Overlay[] = ['card', 'help', 'pause', 'rules']

export interface TableUi {
  screen: Screen
  cardId: string
  game: GameState | null
  view: SeatView | null
  /** Your rack: your own order, the tiles sitting apart (drawn, just received) and your last sort. */
  rack: RackState
  selected: number[]
  /** Keyboard focus on the rack (the arrow keys move it). */
  focus: number | null
  /** Tiles just received in the Charleston, highlighted for a moment. */
  fresh: number[]
  call: null | { key: string; deadline: number; options: CallOption[] }
  canMahjongg: boolean
  /** Opponents whose hands you could call dead, from what everyone can see. */
  deadCallable: Seat[]
  /** Jokers you could take right now: a matching tile from your rack for a joker in an exposure. */
  jokerSwaps: JokerSwap[]
  /**
   * Blanks table rule: the discards a blank on your rack could take right now (indexes into the
   * discards), and the one the Coach would take (null when none helps, or the Coach is off).
   */
  blankSwaps: number[]
  blankPick: number | null
  /**
   * The Coach's read on your rack (when the Coach is on): your closest hands, the suggestion H
   * selects and why, and the strip above the rack (null when no line on the card can be made).
   */
  coach: null | { hands: CoachHand[]; hint: number[]; reason: string; read: CoachRead | null }
  /** The line you picked in the card drawer for the coach to follow, or null for your closest. */
  coachTarget: CoachTarget | null
  /** The card drawer's view: the whole card, or your closest lines first. */
  drawerView: 'card' | 'closest'
  /** Your hand just went dead: the table holds with a notice until you choose how to go on. */
  deadNotice: null | { reason: string; by: Seat | null }
  /** "Watch the rest": the table plays at its fastest until the game ends. */
  watchFast: boolean
  /** No line on the card can still be made, though nobody has called your hand dead. */
  noHandLeft: boolean
  /** You waved off the quiet "no hand left" notice for this game. */
  quietDismissed: boolean
  /** A call that would leave you no hand, waiting for you to confirm it. */
  confirmCall: CallOption | null
  /** With the Coach on, your last discard can be taken back. */
  canUndo: boolean
  toast: null | { id: number; text: string }
  overlay: Overlay
  settings: Settings
  /** The Game Night in progress (saved after every move). */
  night: GameNight | null
  /** Speech bubbles showing now, one per seat at most. */
  bubbles: Bubble[]
  /** Seats whose hearing aid is switched off (Web). */
  aidOff: Seat[]
  /** A tile on your rack that Web just swapped in: it wiggles until your next discard. */
  wiggle: number | null
  /** Unlocks and records. */
  progress: Progress
  /** Opponents' faces for a moment after something happens (happy, sad). */
  moods: Partial<Record<Seat, Mood>>
  /** Who's playing on this computer right now. */
  account: Account | null
  /** The account being edited in the avatar builder (null for a new player). */
  editing: Account | null
  /** Your lifetime record. */
  stats: Stats
  /** A Happy Hour lesson in progress. */
  tutorial: null | { lessonId: string; step: number; complete: boolean }
  /** Opponents in the middle of a distraction spell (Leo). */
  distracted: Seat[]
  /** Tile sets just earned, shown in the tile-pack fanfare. */
  tilePack: TileSet[]
  /** Achievements just earned, shown one at a time in a banner. */
  achievementBanner: Achievement[]
  /** Seats doing something physical right now: a bark jolts the seat card, a nap floats Zs. */
  jolt: Seat[]
  napping: Seat[]
  /** The automatic-table animation at the start of a game (speed 1 full, lower is faster). */
  ritual: null | { startedAt: number; speed: number; sweep: boolean }
  /** What's open came from Settings & More, so closing it goes back there rather than to the title. */
  backToMore: boolean
}

// Point storage at the remembered player before loading anything of theirs.
const startingAccount = activeAccount()

let ui: TableUi = {
  screen: startingAccount ? 'menu' : 'players',
  cardId: defaultCardId(),
  game: null,
  view: null,
  rack: dealtRack([], () => 'J'),
  selected: [],
  focus: null,
  fresh: [],
  call: null,
  canMahjongg: false,
  canUndo: false,
  coach: null,
  coachTarget: null,
  drawerView: 'card',
  deadNotice: null,
  watchFast: false,
  noHandLeft: false,
  quietDismissed: false,
  confirmCall: null,
  jokerSwaps: [],
  blankSwaps: [],
  blankPick: null,
  deadCallable: [],
  toast: null,
  overlay: null,
  settings: loadSettings(),
  night: loadGameNight(loadSettings().secondCharleston),
  bubbles: [],
  aidOff: [],
  wiggle: null,
  progress: migrateProgress(loadProgress(), loadStats().games),
  moods: {},
  account: startingAccount,
  editing: null,
  stats: loadStats(),
  tutorial: null,
  ritual: null,
  tilePack: [],
  achievementBanner: [],
  jolt: [],
  napping: [],
  distracted: [],
  backToMore: false,
}

const listeners = new Set<() => void>()
function set(patch: Partial<TableUi>) {
  ui = { ...ui, ...patch }
  for (const l of listeners) l()
  syncPause()
}
export const getUi = () => ui
export function useTable(): TableUi {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    getUi,
  )
}

let card: Card | null = null
let botTimer: ReturnType<typeof setTimeout> | undefined
let pickTimer: ReturnType<typeof setTimeout> | undefined
let callTimer: ReturnType<typeof setTimeout> | undefined
let freshTimer: ReturnType<typeof setTimeout> | undefined
let toastTimer: ReturnType<typeof setTimeout> | undefined
let toastId = 0
let bubbleId = 0
const bubbleTimers = new Map<Seat, ReturnType<typeof setTimeout>>()
type Seated = Pick<Opponent, 'id' | 'quirks' | 'hearingAidOff' | 'decide'> &
  Partial<Pick<Opponent, 'distracted' | 'barksNow' | 'takeHypothesis' | 'takeSave' | 'takeTempted'>>
/** The opponents at the table this game, by seat (index 0 unused). */
let opponents: (Seated | null)[] = [null, null, null, null]
/** Your events since the current lesson step began. */
let lessonEvents: GameEvent[] = []
let stepTimer: ReturnType<typeof setTimeout> | undefined
/** The lesson step already scheduled to advance, so later moves don't push it back. */
let stepPending = ''
let ritualTimer: ReturnType<typeof setTimeout> | undefined
/** Full length of the table ritual, in seconds at full speed (see table/Ritual.tsx). */
const RITUAL_SECONDS = 7.2
/** Who sits with you in Happy Hour. */
export const LESSON_TABLE: [CharacterId, CharacterId, CharacterId] = ['biscuit', 'gary', 'bubbles']
/** The decision made for the current state, so a delayed move isn't re-rolled. */
let pending: { game: GameState; seat: Seat; action: Action } | null = null
/** States just before each of your discards, for undo. */
let undoStack: GameState[] = []
/** The call window the human already answered automatically (nothing worth calling). */
let autoDeclined = ''
/** Your automatic pass in that window, held until the pause after the discard is over. */
let declineTimer: ReturnType<typeof setTimeout> | undefined
/** When the pause after the latest discard ends (performance.now() time): the call window can't close before. */
let beatUntil = 0

export function currentCard(): Card {
  return card ?? getCard(ui.cardId)
}

// ---- holding play: the card drawer, the pause menu, a dead-hand notice, a call to confirm ----

/** Is the table holding play right now? Nobody moves and a timed call window stops counting. */
export function isPaused(u: Pick<TableUi, 'overlay' | 'deadNotice' | 'confirmCall'> = ui): boolean {
  return PAUSING.includes(u.overlay) || !!u.deadNotice || !!u.confirmCall
}

/** When the table started holding (performance.now()), or null while it plays. */
let pausedAt: number | null = null
/** What was left on a timed call window when the table paused, in ms. */
let callLeft = 0

/** Stops or restarts play when the table starts or stops holding (called after every change). */
function syncPause() {
  const paused = isPaused()
  if (paused && pausedAt === null) {
    pausedAt = performance.now()
    clearTimeout(botTimer)
    clearTimeout(pickTimer)
    if (ui.call?.deadline) {
      clearTimeout(callTimer)
      callLeft = Math.max(0, ui.call.deadline - Date.now())
    }
  } else if (!paused && pausedAt !== null) {
    pausedAt = null
    // Back at the table only: leaving it (Save and go to the menu) keeps the window open for your return.
    if (ui.screen !== 'table') return
    if (ui.call?.deadline && ui.view?.calls?.waitingOnMe) {
      clearTimeout(callTimer)
      callTimer = setTimeout(() => respondToCall(null), callLeft)
      set({ call: { ...ui.call, deadline: Date.now() + callLeft } })
    }
    schedule()
  }
}

/** The table's speed: your setting, or the fastest stop while you watch the rest of a dead hand. */
export function tableSpeed(u: Pick<TableUi, 'watchFast' | 'settings'> = ui): Speed {
  return u.watchFast ? ((SPEEDS.length - 1) as Speed) : u.settings.speed
}

/** Who sits in each opponent seat this Game Night. */
export function seatCharacter(seat: Seat): CharacterId | null {
  if (seat === HUMAN) return null
  if (ui.tutorial) return LESSON_TABLE[seat - 1]
  return (ui.night?.setup.opponents[seat - 1] as CharacterId | undefined) ?? DEFAULT_OPPONENTS[seat - 1]
}

export function seatName(seat: Seat): string {
  const id = seatCharacter(seat)
  return id ? character(id).name : 'You'
}

// ---- navigation ----

export function goTo(screen: Screen) {
  if (screen !== 'table') stopTimers()
  // Back from Settings or the card, when Settings & More opened them, lands on Settings & More again.
  const back = screen === 'menu' && ui.backToMore && (ui.screen === 'settings' || ui.screen === 'card')
  set({ screen, overlay: back ? 'more' : null, backToMore: false })
}

/** Where Settings & More can take you. */
export type MoreDestination = 'settings' | 'card' | 'record' | 'achievements' | 'rules'

/** Opens one of Settings & More's destinations; closing it comes back to Settings & More. */
export function openFromMore(dest: MoreDestination) {
  if (dest === 'settings' || dest === 'card') set({ screen: dest, overlay: null, backToMore: true })
  else set({ overlay: dest, backToMore: true })
}

/** A first-timer: no lessons, no games, and never said they know how to play. */
export function isFirstTime(u: Pick<TableUi, 'progress' | 'stats'> = ui): boolean {
  return !u.progress.skippedTutorial && u.progress.lessonsDone.length === 0 && u.stats.games === 0
}

/** New Game Night: a first-timer is asked about Gary's lessons first; everyone else goes to setup. */
export function openNewGameNight() {
  if (isFirstTime()) set({ overlay: 'firstNight' })
  else goTo('setup')
}

/**
 * The first-timer's answer: the lessons, or on to Game Night setup (also what dismissing the question
 * does), with a reminder of where the lessons live. Either way they aren't asked again.
 */
export function answerFirstNight(learn: boolean) {
  if (learn) return openHappyHour()
  skipTutorial()
  goTo('setup')
  toast("Gary's lessons are always on the main menu, under Learn to Play.", 5000)
}

export function chooseCard(cardId: string) {
  set({ cardId })
}

export function updateSettings(patch: Partial<Settings>) {
  const settings = { ...ui.settings, ...patch }
  saveSettings(settings)
  setVolumes({ music: settings.music, sfx: settings.sfx, voices: settings.voices })
  setMuted(settings.muted)
  set({ settings })
}

/** Swaps one part of a venue's kit (Game Night setup), remembered for this player. Undefined puts the kit's back. */
export function swapKit(venue: VenueId, part: KitPart, id: string | undefined) {
  updateSettings({ kits: withSwap(ui.settings.kits, venue, part, id) })
}

/** Uses one set or rack at every venue (Settings), or undefined to put every venue back on its kit. */
export function swapEverywhere(part: KitPart, id: string | undefined) {
  updateSettings({ kits: everywhere(ui.settings.kits, part, id) })
}

/** The master mute (the speaker button and V): all music, effects and voices. Remembered per player. */
export function toggleMute() {
  updateSettings({ muted: !ui.settings.muted })
}

/** How close anyone is to winning, 0 to 1, for the music's tension layer. */
function tensionOf(view: SeatView): number {
  if (view.phase !== 'play') return 0
  const mostExposed = Math.max(...view.exposures.map((e) => e.length))
  const mine = ui.coach?.hands[0]?.away ?? 9
  return Math.min(1, Math.max(mostExposed >= 3 ? 1 : mostExposed === 2 ? 0.5 : 0, mine <= 1 ? 1 : mine === 2 ? 0.5 : 0))
}

export function setOverlay(overlay: Overlay) {
  // Closing a panel that Settings & More opened goes back to Settings & More.
  if (overlay === null && ui.backToMore && ui.screen === 'menu' && MORE_PANELS.includes(ui.overlay)) return set({ overlay: 'more', backToMore: false })
  set(overlay === null || overlay === 'more' ? { overlay, backToMore: false } : { overlay })
}

export function toast(text: string, ms = 2600) {
  clearTimeout(toastTimer)
  set({ toast: { id: ++toastId, text } })
  toastTimer = setTimeout(() => set({ toast: null }), ms)
}

// ---- game lifecycle ----

/** Starts a new Game Night with these choices. */
export function startGameNight(setup: GameNightSetup) {
  recentBanter = []
  const night = newGameNight(setup)
  set({ night, cardId: setup.cardId })
  saveGameNight(night)
  startGame()
}

/** Picks up the saved Game Night where it left off. */
export function resumeGameNight() {
  ui = { ...ui, tutorial: null }
  const night = ui.night ?? loadGameNight()
  if (!night) return goTo('menu')
  set({ night, cardId: night.setup.cardId })
  if (night.current && night.current.phase !== 'ended') {
    stopTimers()
    undoStack = []
    freshTalk()
    card = getCard(night.setup.cardId)
    const game = night.current
    seatOpponents(night.setup.opponents as CharacterId[], game.config.seed, night.setup.straightUp)
    const view = viewFor(game, HUMAN)
    set({
      ...FRESH_GAME,
      // A hand that died before you left: the notice asks again how to go on.
      deadNotice: game.dead[HUMAN] ? { reason: game.dead[HUMAN]!, by: null } : null,
      screen: 'table',
      overlay: null,
      game,
      view,
      rack: dealtRack(game.racks[HUMAN], (id) => game.tiles[id]),
      selected: [],
      focus: null,
      fresh: [],
      call: null,
      canUndo: false,
    })
    commit(game, [])
  } else startGame()
}

export function quitGameNight() {
  stopTimers()
  saveGameNight(null)
  set({ night: null, game: null, view: null, screen: 'menu', overlay: null })
}

/** What resets with every new game: the coach's pick, a dead-hand notice and the quiet notice. */
const FRESH_GAME: Partial<TableUi> = {
  coachTarget: null,
  deadNotice: null,
  watchFast: false,
  noHandLeft: false,
  quietDismissed: false,
  confirmCall: null,
}

/** Things worth counting during the current game, for achievements. */
let tally: GameTally = { ...EMPTY_TALLY }

export function startGame() {
  stopTimers()
  undoStack = []
  tally = { ...EMPTY_TALLY }
  longWallSaid = false
  freshTalk()
  ui = { ...ui, tutorial: null }
  const night = ui.night
  if (!night) return goTo('setup')
  card = getCard(night.setup.cardId)
  const seed = freshSeed()
  const ids = night.setup.opponents as CharacterId[]
  const players = ids.map((id) => ({ name: character(id).name, cheats: !night.setup.straightUp && !!character(id).quirks.cheats }))
  const table = night.setup.table
  const game = newGame({
    cardId: card.file.id,
    ruleSet: card.file.ruleSet,
    east: night.east,
    players: [{ name: 'You' }, players[0], players[1], players[2]],
    secondCharleston: table.secondCharleston,
    seed,
    jokers: table.jokers,
    blanks: table.blanks,
    hotWall: table.hotWall,
  })
  hotWallSaid = false
  seatOpponents(ids, seed, night.setup.straightUp)
  if (night.games.length === 0) greet()
  // The automatic table does its thing; the first game skips the sweep (no tiles yet).
  const speed = ui.settings.fastTable ? 0.3 : 1
  const sweep = night.games.length > 0
  ui = { ...ui, ritual: { startedAt: performance.now(), speed, sweep } }
  clearTimeout(ritualTimer)
  ritualTimer = setTimeout(endRitual, (RITUAL_SECONDS - (sweep ? 0 : 1.2)) * speed * 1000)
  const kindOf = (id: number) => game.tiles[id]
  set({
    ...FRESH_GAME,
    screen: 'table',
    overlay: null,
    game,
    view: viewFor(game, HUMAN),
    rack: dealtRack(game.racks[HUMAN], kindOf),
    selected: [],
    focus: null,
    fresh: [],
    call: null,
    canMahjongg: false,
    canUndo: false,
    coach: null,
    night: { ...night, current: game },
  })
  ui = { ...ui, coach: coachFor(ui.view!) }
  schedule()
}

function seatOpponents(ids: CharacterId[], seed: number, straightUp: boolean) {
  opponents = [null, ...ids.map((id, i) => new Opponent(id, seed * 31 + i + 1, straightUp))]
  pending = null
}

const moodTimers = new Map<Seat, ReturnType<typeof setTimeout>>()

/** Shows an opponent's mood for a few seconds. */
// Reaction faces from the portrait polish; older builds without them fall back to sad and happy.
const ANNOYED: Mood = (MOODS as readonly string[]).includes('annoyed') ? ('annoyed' as Mood) : 'sad'
const SHOCK: Mood = (MOODS as readonly string[]).includes('shock') ? ('shock' as Mood) : 'think'

/** Shows a player's mood for a few seconds (yours too: your seat card reacts). */
function feel(seat: Seat, mood: Mood, ms = 3500) {
  clearTimeout(moodTimers.get(seat))
  set({ moods: { ...ui.moods, [seat]: mood } })
  moodTimers.set(
    seat,
    setTimeout(() => {
      const { [seat]: _, ...rest } = ui.moods
      set({ moods: rest })
    }, ms),
  )
}

/** Everyone says hello at the start of a Game Night, and maybe two of them get talking. */
function greet() {
  ;([1, 2, 3] as Seat[]).forEach((seat, i) => setTimeout(() => say(seat, 'greeting'), 400 + i * 1600))
  setTimeout(() => banter('greeting'), 5400)
}

// ---- banter between the opponents ----

/** Exchanges played recently this Game Night (so none repeats soon), and when the current one ends. */
let recentBanter: string[] = []
let banterUntil = 0
/** The "wall's getting long" exchange plays at most once a game. */
let longWallSaid = false
/** The hot wall is announced once a game, when it starts. */
let hotWallSaid = false

// ---- table talk: who reacts, and the pacing (tableTalk.ts) ----

/** Keeps bubbles to about one every 1.5 seconds; the always-speak events can come sooner. */
const pacer = new TalkPacer()
/** Bumped whenever the table stops or a new game starts, so lines planned for later don't land in the wrong game. */
let talkToken = 0
/** This game's toasts and Vizige's last try-on. */
let gameTalk = newGameTalk()
/** Opponents who claimed the discard in the current call window (a claimant who doesn't get it backs out). */
let claimants = new Set<Seat>()
/** Who voted to stop the second Charleston, for the notice. */
let stoppers: Seat[] = []
/** A false Mah Jongg just said its piece, so its dead-hand line is skipped. */
let falseDeclarer: Seat | null = null

/** What resets with every game (and every lesson). */
function freshTalk() {
  pacer.reset()
  gameTalk = newGameTalk()
  claimants = new Set()
  stoppers = []
  falseDeclarer = null
}

function talkTable(): TalkTable {
  return { seated: ([0, 1, 2, 3] as Seat[]).map((s) => seatCharacter(s)), rand: Math.random }
}

/**
 * Plays planned lines at their delays, through the pacing. Lines planned for a game that's gone are
 * dropped. Returns how many of the lines due now are on their way.
 */
function speak(lines: TalkLine[]): number {
  const token = talkToken
  let now = 0
  for (const l of lines) {
    const run = (): boolean => {
      if (token !== talkToken) return false
      const id = seatCharacter(l.seat)
      const said = id ? resolveLine(l, id, ui.settings.chatter) : null
      return !!id && !!said && show(l.seat, id, said.text, forced(said.event))
    }
    if (l.delay > 0) setTimeout(run, l.delay)
    else if (run()) now++
  }
  return now
}

function seatedIds(): CharacterId[] {
  return ([1, 2, 3] as Seat[]).map((s) => seatCharacter(s)).filter((id): id is CharacterId => !!id)
}

function seatOf(id: CharacterId): Seat | null {
  return ([1, 2, 3] as Seat[]).find((s) => seatCharacter(s) === id) ?? null
}

const whoAt = (s: Seat): BanterWho => (s === HUMAN ? 'you' : seatCharacter(s)!)

/** Plays a short exchange between opponents if one fits and nothing else is playing. */
function banter(event: BanterEvent, opts: BanterOptions = {}, delay = 0): boolean {
  if (ui.tutorial || performance.now() < banterUntil) return false
  const b = pickBanter(seatedIds(), event, Math.random, recentBanter, { chattiness: ui.settings.chatter, ...opts })
  if (!b) return false
  const delays = beatDelays(b.beats)
  banterUntil = performance.now() + delay + delays[delays.length - 1] + 2500
  recentBanter = rememberBanter(recentBanter, b.id)
  b.beats.forEach((beat, i) =>
    setTimeout(() => {
      const seat = seatOf(beat.speaker)
      if (seat !== null && ui.screen === 'table') say(seat, 'idle', beat.text, true)
    }, delay + delays[i]),
  )
  return true
}

/** The table reacts to Archie barking or Leo getting distracted, more fed up each time. */
function dogMoment(dog: Dog, count: number) {
  if (ui.tutorial) return
  dogReactions(dog, seatedIds(), count, Math.random, ui.settings.chatter).forEach((beat, i) =>
    setTimeout(() => {
      const seat = seatOf(beat.speaker)
      if (seat === null || ui.screen !== 'table') return
      say(seat, 'idle', beat.text, true)
      feel(seat, ANNOYED)
      if (i === 0) feel(HUMAN, ANNOYED, 2200)
    }, 900 + i * 900),
  )
}

/**
 * An opponent speaks, if they feel like it. With table talk off nobody speaks: no bubble, no voice.
 * `force` skips the pacing (the always-speak events do by default; banter beats and the dogs'
 * reactions are paced already). Returns whether a bubble is on its way.
 */
function say(seat: Seat, event: ChatEvent, text?: string | null, force = forced(event)): boolean {
  const id = seatCharacter(seat)
  if (!id || ui.settings.chatter === 'off') return false
  const line = text ?? lineFor(id, event, ui.settings.chatter)
  if (!line) return false
  return show(seat, id, line, force)
}

/** Shows a bubble now, or at the pacing's next free moment; false if it would come too late and is dropped. */
function show(seat: Seat, id: CharacterId, line: string, force: boolean): boolean {
  const now = performance.now()
  const at = pacer.slot(now, force)
  if (at === null) return false
  if (at <= now) bubbleUp(seat, id, line)
  else {
    const token = talkToken
    setTimeout(() => token === talkToken && bubbleUp(seat, id, line), at - now)
  }
  return true
}

function bubbleUp(seat: Seat, id: CharacterId, line: string) {
  if (ui.settings.chatter === 'off') return
  clearTimeout(bubbleTimers.get(seat))
  babble(line, character(id).voice)
  const bubble: Bubble = { seat, text: line, id: ++bubbleId }
  set({ bubbles: [...ui.bubbles.filter((b) => b.seat !== seat), bubble] })
  bubbleTimers.set(
    seat,
    setTimeout(() => set({ bubbles: ui.bubbles.filter((b) => b.id !== bubble.id) }), 2200 + line.length * 60),
  )
}

/** After a game ends: the next one, or back to the menu when the Game Night is over. */
export function nextGame() {
  const night = ui.night
  if (!night || isOver(night)) {
    saveGameNight(null)
    set({ night: null, game: null, view: null })
    return goTo('menu')
  }
  startGame()
}

/** Mojito glasses per seat this Game Night. */
export function nightWins(): number[] {
  return ui.night ? wins(ui.night) : [0, 0, 0, 0]
}

/** Ends (or skips) the table ritual and lets play begin. */
export function endRitual() {
  clearTimeout(ritualTimer)
  if (!ui.ritual) return
  set({ ritual: null })
  schedule()
}

function stopTimers() {
  talkToken++
  clearTimeout(ritualTimer)
  clearTimeout(stepTimer)
  stepPending = ''
  clearTimeout(botTimer)
  clearTimeout(pickTimer)
  clearTimeout(callTimer)
  // A held automatic pass is dropped with the timers, so the window is answered afresh on return.
  clearTimeout(declineTimer)
  autoDeclined = ''
}

/** Applies an action from any seat. Rule errors from the human become a toast. */
export function act(action: Action): boolean {
  const game = ui.game
  if (!game || !card) return false
  // Noted before the move, since it can settle the vote or the call window at once.
  if (action.type === 'vote' && action.stop && !stoppers.includes(action.seat)) stoppers.push(action.seat)
  if (action.type === 'call' && action.claim === 'expose' && action.seat !== HUMAN) claimants.add(action.seat)
  try {
    const { state, events } = apply(card, game, action)
    commit(state, events)
    return true
  } catch (e) {
    if (e instanceof RuleError) {
      if (action.seat === HUMAN) toast(e.message)
      else console.warn('Opponent made an illegal move', action, e.message)
      return false
    }
    throw e
  }
}

function commit(game: GameState, events: GameEvent[]) {
  const view = viewFor(game, HUMAN)
  const kindOf = (id: number) => game.tiles[id]
  const mine = eventsFor(events, HUMAN)
  const change: RackChange = { settleDrawn: view.turn?.seat !== HUMAN }
  let fresh = ui.fresh
  const patch: Partial<TableUi> = {}
  let wiggle = ui.wiggle
  for (const e of mine) {
    if (e.type === 'swapDetail' && e.victim === HUMAN) {
      wiggle = e.gained
      tally.swappedByWeb++
    }
    if (e.type === 'jokerExchanged' && e.seat === HUMAN) tally.jokersTaken++
    if (e.type === 'deadHand' && e.by === HUMAN) tally.deadCalls++
    // Your hand went dead: the table holds and says why, unless that ended the game.
    if (e.type === 'deadHand' && e.seat === HUMAN && !ui.tutorial && game.phase !== 'ended') patch.deadNotice = { reason: e.reason, by: e.by }
    if (e.type === 'discarded' && e.seat === HUMAN) wiggle = null
    if (e.type === 'drew' && e.seat === HUMAN) change.drew = e.tile
    // The tile a blank took joins your rack by your last sort, lit up for a moment.
    if (e.type === 'blankTaken' && e.seat === HUMAN) {
      fresh = [e.tile]
      clearTimeout(freshTimer)
      freshTimer = setTimeout(() => set({ fresh: [] }), 2500)
    }
    // The Charleston group joins the rack once you draw, discard, call or take a joker.
    if ((e.type === 'drew' || e.type === 'discarded' || e.type === 'called' || e.type === 'jokerExchanged') && e.seat === HUMAN)
      change.settleIncoming = true
    if (e.type === 'discarded') beatUntil = performance.now() + discardBeat(tableSpeed())
    if (e.type === 'received' && e.seat === HUMAN) {
      change.received = e.tiles
      fresh = e.tiles
      clearTimeout(freshTimer)
      freshTimer = setTimeout(() => set({ fresh: [] }), 2500)
    }
    announce(e, game)
  }
  const rack = syncRack(ui.rack, view.rack.map((t) => t.id), kindOf, change)
  const coach = coachFor(view)
  const blankSwaps = blankTargets(view)
  // A line you picked that can't be made any more: the coach goes back to your closest hand.
  if (ui.coachTarget && coach && !coach.read?.picked) {
    patch.coachTarget = null
    toast(`${ui.coachTarget.section} #${ui.coachTarget.line} can't be made any more, so the coach is back on your closest hand.`)
  }
  const held = new Set(rackTiles(rack))
  const selected = ui.selected.filter((id) => held.has(id))
  const focus = ui.focus !== null && held.has(ui.focus) ? ui.focus : null
  if (ui.tutorial) lessonEvents.push(...mine)
  playEvents(mine)
  setTension(tensionOf(view))
  if (ui.night && !ui.tutorial) {
    if (game.phase === 'ended' && game.result && ui.night.current?.phase !== 'ended') {
      patch.night = { ...recordGame(ui.night, game.result), current: game }
      patch.progress = recordProgress(patch.night, game)
    } else if (game.phase !== 'ended') {
      patch.night = { ...ui.night, current: game }
    }
    if (patch.night) saveGameNight(patch.night.current?.phase === 'ended' ? { ...patch.night, current: null } : patch.night)
  }
  set({
    ...patch,
    game,
    view,
    rack,
    selected,
    focus,
    fresh,
    wiggle,
    aidOff: ([1, 2, 3] as Seat[]).filter((seat) => opponents[seat]?.hearingAidOff),
    distracted: distractedNow(),
    canMahjongg:
      view.phase === 'play' &&
      view.turn?.seat === HUMAN &&
      view.turn.stage === 'discard' &&
      (!ui.settings.forgiving || canDeclare(card!, view)),
    canUndo: ui.settings.coach && undoStack.length > 0 && game.phase !== 'ended',
    coach,
    jokerSwaps: jokerSwapsFor(view),
    blankSwaps,
    blankPick: blankSwaps.length && coach?.read ? (blankSwapPick(view, coach.read)?.index ?? null) : null,
    // The blank menu closes once there's nothing left to swap.
    overlay: ui.overlay === 'blank' && blankSwaps.length === 0 ? null : (patch.overlay ?? ui.overlay),
    deadCallable: deadCallableFor(view),
    noHandLeft: !ui.tutorial && noLineLeft(view),
  })
  schedule()
  if (ui.tutorial) checkLesson()
}

/** Seats in a distraction spell; a spell that just started gets its bubble and reactions. */
function distractedNow(): Seat[] {
  const now = ([1, 2, 3] as Seat[]).filter((seat) => opponents[seat]?.distracted)
  for (const seat of now) {
    if (ui.distracted.includes(seat)) continue
    tally.distractions++
    say(seat, 'distracted')
    dogMoment('leo', tally.distractions)
  }
  return now
}

function deadCallableFor(view: SeatView): Seat[] {
  if (view.phase !== 'play' || view.dead[HUMAN] || !card) return []
  const visible = viewVisible(view)
  return ([1, 2, 3] as Seat[]).filter(
    (s) => !view.dead[s] && view.exposures[s].length > 0 && !!deadReasonFrom(card!, viewShapes(view, s), visible, { jokers: view.jokers, blanks: view.blanks }),
  )
}

export function callDead(target: Seat) {
  act({ type: 'callDead', seat: HUMAN, target })
}

function jokerSwapsFor(view: SeatView): JokerSwap[] {
  const t = view.turn
  if (view.phase !== 'play' || t?.seat !== HUMAN || t.stage !== 'discard' || t.source === 'deal') return []
  const swaps: JokerSwap[] = []
  view.exposures.forEach((list, target) =>
    list.forEach((e, exposure) => {
      if (!e.tiles.some((x) => x.kind === 'J')) return
      const mine = view.rack.find((x) => x.kind === e.kind)
      if (mine) swaps.push({ target: target as Seat, exposure, tile: mine.id })
    }),
  )
  return swaps
}

/** Opens or closes the blank menu (B), where you pick the discard a blank takes. */
export function toggleBlankMenu() {
  if (ui.blankSwaps.length === 0) return toast(ui.view?.blanks ? 'Swap a blank on your turn, after you pick: you need a blank on your rack and a tile in the discards.' : 'No blanks at this table.')
  set({ overlay: ui.overlay === 'blank' ? null : 'blank' })
}

/** Swaps a blank from your rack for the discard at `index` (the blank swap). */
export function swapBlank(index: number) {
  const view = ui.view
  const blank = view?.rack.find((t) => t.kind === 'X')
  const take = view?.discards[index]
  if (!view || !blank || !take) return toast('You have no blank to swap.')
  if (act({ type: 'swapBlank', seat: HUMAN, blank: blank.id, take: take.id })) set({ overlay: null })
}

/** Takes a joker from an exposure (J takes the first one available). */
export function swapJoker(swap?: JokerSwap) {
  const s = swap ?? ui.jokerSwaps[0]
  if (!s) return toast('No joker to take: you need the real tile that matches an exposure with a joker.')
  act({ type: 'exchangeJoker', seat: HUMAN, tile: s.tile, target: s.target, exposure: s.exposure })
}

/**
 * The Coach's read, recomputed when your rack or the step changes: the closest hands, the strip's
 * target hand with its hints (`options` are the calls on offer, when your call window is open),
 * and the suggestion H selects.
 */
function coachFor(view: SeatView, options: CallOption[] | null = null): TableUi['coach'] {
  // Lessons always have the Coach: Gary points at it.
  if (!(ui.settings.coach || ui.tutorial) || !card || view.dead[HUMAN] || view.phase === 'ended') return null
  const hands = closestHands(card, view, 3)
  const k = knowledgeOf(view)
  const read = coachRead(card, k, hands, ui.coachTarget)
  if (read) read.hints = hintsFor(view, k, read, options)
  const c = view.charleston
  if (c) {
    const need = c.mine ? 0 : c.step === 'courtesy-pass' ? c.agreed : c.step === 'vote' || c.step === 'courtesy-offer' ? 0 : 3
    if (need === 0) return { hands, hint: [], reason: '', read }
    const p = suggestPass(card, view, need)
    return { hands, hint: p.tiles, reason: p.reason, read }
  }
  if (view.turn?.seat === HUMAN && view.turn.stage === 'discard') {
    const d = suggestDiscard(card, view)
    return { hands, hint: d ? [d.tile] : [], reason: d?.reason ?? '', read }
  }
  return { hands, hint: [], reason: '', read }
}

/** The strip's hints right now: a joker worth taking, a call worth making, a blank worth swapping. */
function hintsFor(view: SeatView, k: ReturnType<typeof knowledgeOf>, read: CoachRead, options: CallOption[] | null): string[] {
  const out: string[] = []
  const swaps = jokerSwapsFor(view).map((s) => ({ target: s.target, kind: view.rack.find((t) => t.id === s.tile)!.kind }))
  const joker = jokerHint(read, k, swaps, HUMAN, seatName)
  if (joker) out.push(joker)
  const discard = view.calls?.discard
  if (discard && options?.length) {
    const call = callHint(read, k, discard.kind, options)
    if (call) out.push(call)
  }
  const blank = blankSwapHint(card!, view, read)
  if (blank) out.push(blank)
  return out
}

/** No line on the card can still be made from here (and the hand isn't dead). */
function noLineLeft(view: SeatView): boolean {
  if (!card || view.phase !== 'play' || view.dead[HUMAN]) return false
  const counts = viewCounts(view)
  const shapes = viewShapes(view)
  const unseen = viewUnseen(view)
  return !card.hands.some((h) => (!shapes.length || exposuresFit(h, shapes)) && distance(h, counts, shapes, unseen) !== Infinity)
}

/**
 * Picks a line from the card drawer for the coach to follow; picking it again (or null) goes back
 * to your closest hand.
 */
export function setCoachTarget(target: CoachTarget | null) {
  const t = ui.coachTarget
  const same = !!target && !!t && t.section === target.section && t.line === target.line && t.variant === target.variant
  const next = same ? null : target
  if (next && card && ui.view && !targetVersion(card, next, knowledgeOf(ui.view))) return toast("That line can't be made any more.")
  ui = { ...ui, coachTarget: next }
  set({ coach: ui.view ? coachFor(ui.view, ui.call?.options ?? null) : null })
  if (next && !ui.settings.coach && !ui.tutorial) toast('Turn the Coach on in Settings to see that hand laid out above your rack.')
}

export function setDrawerView(drawerView: TableUi['drawerView']) {
  set({ drawerView })
}

// ---- your dead hand ----

/** "Watch the rest": the notice closes and the table plays on at its fastest until the game ends. */
export function watchTheRest() {
  set({ deadNotice: null, watchFast: true })
}

/**
 * "Skip to the result": the others finish the game at once, then the finale and the results. Your
 * seat is skipped if your hand is dead, or else played by a stand-in that only picks and throws.
 * Every move goes through the engine, so the result is one the table could have played.
 */
export function skipToResult() {
  const game = ui.game
  if (!game || !card || game.phase === 'ended' || ui.tutorial) return
  stopTimers()
  pending = null
  const deciders: Decider[] = [
    standIn,
    ...([1, 2, 3] as Seat[]).map((seat): Decider => {
      const o = opponents[seat]
      return o ? (c, v) => o.decide(c, v) : () => null
    }),
  ]
  let finished: ReturnType<typeof finishGame>
  try {
    finished = finishGame(card, game, deciders)
  } catch (e) {
    // Never expected; play on at speed rather than leave the table stuck.
    console.warn('Could not skip ahead', e)
    return set({ deadNotice: null, quietDismissed: true, watchFast: true })
  }
  undoStack = []
  ui = { ...ui, deadNotice: null, quietDismissed: true, call: null, confirmCall: null, selected: [] }
  // Only the ending plays out: the skipped moves make no sound, talk or toasts.
  commit(finished.state, finished.events.filter((e) => e.type === 'ended'))
}

/** Waves off the quiet "no hand left" notice for this game. */
export function dismissNoHandNotice() {
  set({ quietDismissed: true })
}

/** H: select the Coach's suggestion. */
export function takeHint() {
  const c = ui.coach
  if (!c || c.hint.length === 0) return toast(ui.settings.coach || ui.tutorial ? 'No suggestion right now.' : 'Turn the Coach on for hints.')
  set({ selected: [...c.hint], focus: c.hint[0] })
}

function announce(e: GameEvent, game: GameState) {
  const others = (not: Seat | null) => ([1, 2, 3] as Seat[]).filter((s) => s !== not)
  const anyone = (not: Seat | null) => {
    const list = others(not)
    return list[Math.floor(Math.random() * list.length)]
  }
  switch (e.type) {
    case 'charlestonStep':
      say(anyone(null), 'charleston')
      break
    case 'called': {
      if (e.seat !== HUMAN && e.claim === 'expose') {
        toast(`${seatName(e.seat)} called ${tileName(game.tiles[e.tile])}`)
        say(e.seat, 'call')
        feel(e.seat, 'happy')
      }
      if (e.seat === HUMAN && e.claim === 'expose') feel(HUMAN, 'happy', 2200)
      const lost = [...claimants]
      claimants = new Set()
      if (ui.tutorial) break
      if (e.claim === 'mahjongg') {
        speak(callLines(talkTable(), { caller: e.seat, exposures: 0, claimants: lost, reactions: false }))
        break
      }
      const bantered = banter('call', { actor: whoAt(e.seat) }, 1000)
      speak(callLines(talkTable(), { caller: e.seat, exposures: game.exposures[e.seat].length, claimants: lost, triesOn: tryOn(e.seat), reactions: !bantered }))
      break
    }
    case 'discarded': {
      claimants = new Set()
      const o = opponents[e.seat]
      if (o?.barksNow && card && o.barksNow(card, viewFor(game, e.seat))) {
        playSfx('bark', { pan: e.seat === 1 ? 0.55 : e.seat === 3 ? -0.55 : 0 })
        say(e.seat, 'bark')
        tally.barks++
        set({ jolt: [...ui.jolt, e.seat] })
        setTimeout(() => set({ jolt: ui.jolt.filter((s) => s !== e.seat) }), 450)
        dogMoment('archie', tally.barks)
        break
      }
      const kind = game.tiles[e.tile]
      if (kind === BIRD && !ui.tutorial) cheers()
      else if (kind === 'J') {
        say(anyone(e.seat), 'discardJoker')
        banter('discardJoker', { actor: whoAt(e.seat) }, 1200)
      } else if (e.seat !== HUMAN && !ui.tutorial && isHotTile(kind, seenBefore(game, e.tile), game.wall.length)) speak([hotTileLine(e.seat)])
      else if (!banter('idle')) {
        // Now and then someone reacts to the play; failing that, someone pipes up.
        const reacted = !ui.tutorial && speak(sawPlayLines(talkTable(), e.seat)) > 0
        if (!reacted && Math.random() < 0.05) idleChatter()
      }
      if (!longWallSaid && game.phase === 'play' && viewFor(game, HUMAN).wallCount <= 20) {
        longWallSaid = true
        banter('longWall', {}, 600)
      }
      if (!hotWallSaid && game.phase === 'play' && viewFor(game, HUMAN).hotWall) {
        hotWallSaid = true
        toast('Hot wall! From now on, a discard can only be called for Mah Jongg.')
      }
      break
    }
    case 'swapped':
      // His hearing aid squeals as he does it: he blames it, loudly, then plays innocent.
      say(e.by, 'webSwap', WEB_WHISTLES[Math.floor(Math.random() * WEB_WHISTLES.length)], true)
      setTimeout(() => say(e.by, 'webSwap'), 1600)
      for (const s of [0, 1, 2, 3] as Seat[]) if (s !== e.by) feel(s, SHOCK, 1800)
      banter('webSwap', { actor: 'web' }, 3000)
      break
    case 'ended': {
      const r = e.result
      feel(HUMAN, r.winner === HUMAN ? 'happy' : 'sad', 9000)
      if (r.winner === HUMAN) for (const s of others(null)) feel(s, 'sad', 8000)
      else if (r.winner !== null) {
        feel(r.winner, 'happy', 8000)
        for (const s of others(r.winner)) feel(s, 'sad', 8000)
      }
      // The winner declares and says the win; the rest react a beat apart (tableTalk.ts, endLines).
      const lines = endLines(talkTable(), r, ui.tutorial ? 'count' : (ui.night?.setup.scoring ?? 'count'))
      speak(lines)
      if (r.winner !== null && r.winner !== HUMAN) banter('win', { actor: seatCharacter(r.winner)! }, Math.max(0, ...lines.map((l) => l.delay)) + 1700)
      break
    }
    case 'secondCharlestonStopped': {
      const who = stoppers.length ? stoppers.map(seatName).join(' and ') : 'Someone'
      toast(`${who} stopped the second Charleston.`)
      break
    }
    case 'blankSwapped':
      // The swap is quiet: the blank shows in the discards, but not what it took.
      if (e.seat !== HUMAN) toast(`${seatName(e.seat)} swapped a blank into the discards.`)
      break
    case 'jokerExchanged': {
      if (e.seat !== HUMAN) {
        toast(`${seatName(e.seat)} took a joker from ${e.target === HUMAN ? 'your' : `${seatName(e.target)}'s`} exposure`)
        feel(e.seat, 'happy')
      } else feel(HUMAN, 'happy', 2200)
      if (e.target === HUMAN && e.seat !== HUMAN) feel(HUMAN, ANNOYED, 2600)
      const bantered = banter('jokerExchange', { actor: whoAt(e.seat), target: whoAt(e.target) }, 1500)
      // The taker announces it, the player it came from protests, and someone else may react.
      speak(jokerGrabLines(talkTable(), { taker: e.seat, victim: e.target, onlookers: !bantered && !ui.tutorial }))
      break
    }
    case 'mahjonggInError':
      // Your own: the dead-hand notice says it.
      if (e.seat !== HUMAN || ui.tutorial) toast(`${seatName(e.seat)} declared Mah Jongg in error. That hand is dead.`)
      // They declare, then own up; someone reacts. Their dead-hand line is skipped (it would repeat it).
      if (!ui.tutorial) {
        speak(falseMahJonggLines(talkTable(), e.seat))
        falseDeclarer = e.seat
      }
      break
    case 'deadHand':
      if (e.by !== null && (e.seat !== HUMAN || ui.tutorial)) toast(`${seatName(e.by)} called ${e.seat === HUMAN ? 'your' : `${seatName(e.seat)}'s`} hand dead.`)
      if (e.by !== null && e.by !== HUMAN) say(e.by, 'calledDead')
      feel(e.seat, 'sad', 6000)
      if (e.seat !== HUMAN && !(e.by === null && falseDeclarer === e.seat)) setTimeout(() => say(e.seat, 'deadHand'), 800)
      if (falseDeclarer === e.seat) falseDeclarer = null
      break
  }
}

/** "Cheers!" for the 1 Bam: glasses up and a clink (the whole table the first time each game). */
function cheers() {
  const lines = birdLines(talkTable(), gameTalk)
  if (ui.settings.chatter === 'off') return
  playSfx('glassClink')
  speak(lines)
  for (const l of lines) feel(l.seat, 'happy', 1800)
}

/** Face-up copies of a just-thrown tile's kind from before it was thrown (for hot tiles). */
function seenBefore(game: GameState, tile: number): number {
  const kind = game.tiles[tile]
  let n = 0
  for (const d of game.discards) if (d.tile !== tile && game.tiles[d.tile] === kind) n++
  for (const list of game.exposures) for (const ex of list) for (const t of ex.tiles) if (game.tiles[t] === kind) n++
  return n
}

/**
 * Vizige's quirk (With a Twist): when someone new exposes, he tries them on. Returns who says it and
 * the name to fill, or null.
 */
function tryOn(exposer: Seat): { seat: Seat; name: string } | null {
  const at = seatOf('vizige')
  const seat = at !== null && opponents[at]?.quirks.triesOn ? at : null
  if (!triesOnNow(gameTalk, seat, exposer)) return null
  return { seat: seat!, name: exposer === HUMAN ? ui.account?.name.trim() || 'you' : seatName(exposer) }
}

/**
 * What an opponent says about its own move, once the move is made: a blind pass, stopping the
 * Charleston, the courtesy offer, a call it nearly made, and the quirks that speak (Ike's
 * hypothesis, Kapow's save).
 */
function afterMove(seat: Seat, a: Action) {
  if (ui.tutorial) return
  const o = opponents[seat]
  const lines: TalkLine[] = []
  const move = moveLine(seat, a)
  if (move) lines.push(move)
  const tempted = o?.takeTempted?.() ?? false
  if (a.type === 'decline' && tempted && Math.random() < NEAR_CALL_TALK) lines.push({ seat, events: ['backOut'], delay: 0 })
  const section = o?.takeHypothesis?.()
  if (section) lines.push(hypothesisLine(seat, section))
  if (o?.takeSave?.()) lines.push(heroicSaveLine(seat))
  speak(lines)
}

/** Now and then someone pipes up; Lin aims hers at someone in particular. */
function idleChatter() {
  const seat = ([1, 2, 3] as Seat[])[Math.floor(Math.random() * 3)]
  const id = seatCharacter(seat)
  if (id === 'lin' && Math.random() < 0.7) {
    const targets = ([0, 1, 2, 3] as Seat[]).filter((s) => s !== seat)
    const t = targets[Math.floor(Math.random() * targets.length)]
    return say(seat, 'idle', linTaunt(t === HUMAN ? 'you' : seatCharacter(t)!))
  }
  say(seat, 'idle')
}

/** Records the game in your progress and record, and announces any unlocks. */
function recordProgress(night: GameNight, game: GameState): Progress {
  const p: Progress = { ...ui.progress, unlocked: [...ui.progress.unlocked], beaten: [...ui.progress.beaten] }
  const r = game.result!
  const ids = night.setup.opponents as CharacterId[]
  let stats = recordGameStats(ui.stats, r, ids)
  // Unlock fanfares, one after another so no toast covers the last.
  const unlocked: string[] = []
  // Every finished game counts toward unlocks, won or not (lessons never come through here).
  countFinishedGame(p)
  if (r.winner === HUMAN) {
    p.mahjonggs++
    if (r.jokerless) p.jokerlessWins++
    if (unlock(p, 'pip')) unlocked.push('Unlocked: Little Pip! A tiny silhouette steps into the light.')
    if (unlockByMahjonggs(p).includes('lin')) unlocked.push('Unlocked: Grandmaster Lin! She has decided you are worth her time.')
  }
  // Rhonda opens on a game finished at the fastest speed, Captain Shell on a wall game.
  for (const id of unlockByGame(p, { fastest: ui.settings.speed === SPEEDS.length - 1, wallGame: r.winner === null && r.reason === 'wall' }))
    unlocked.push(id === 'rhonda' ? 'Unlocked: Rhonda Rush! Finally, a table that keeps up.' : 'Unlocked: Captain Shell! Nobody won. He loved every minute.')
  // The newcomers open after 4, 8, 12 and 16 finished games (Vizige, the Troll and the Bigfoot are open from the start).
  const newcomers = unlockByGames(p)
  if (newcomers.length === 1) unlocked.push(NEWCOMER_UNLOCKED[newcomers[0]] ?? `Unlocked: ${character(newcomers[0]).name}!`)
  else if (newcomers.length > 1) unlocked.push(`Unlocked: ${listNames(newcomers.map((id) => character(id).name))}! The table just got bigger.`)
  if (isOver(night)) {
    const order = standings(night)
    const mine = order.indexOf(HUMAN)
    const ahead = ([1, 2, 3] as Seat[]).filter((s) => order.indexOf(s) > mine).map((s) => seatCharacter(s)!)
    stats = recordNightStats(stats, ids, mine === 0, ahead)
    for (const seat of [1, 2, 3] as Seat[]) {
      if (order.indexOf(seat) <= mine) continue
      const id = seatCharacter(seat)!
      if (!p.beaten.includes(id)) p.beaten.push(id)
      if (character(id).stars >= 3 && unlock(p, 'pearl')) unlocked.push('Unlocked: Great-Grandma Pearl! She woke up for this.')
    }
  }
  unlocked.forEach((text, i) =>
    setTimeout(() => {
      playSfx('unlock')
      toast(text)
    }, 1500 + i * 2800),
  )
  // Achievements: this game, the night if it just ended, and anything the unlocks completed.
  const view = viewFor(game, HUMAN)
  const ids2 = fromGame({
    result: r,
    opponents: ids,
    wallLeft: view.wallCount,
    concealed: r.winner === HUMAN && (r.exposureCount ?? 0) === 0,
    coachOn: ui.settings.coach,
    privateCard: !!card?.file.private,
    tally,
    mahjonggs: p.mahjonggs,
    streak: (() => {
      let n = 0
      for (let i = night.games.length - 1; i >= 0 && night.games[i].winner === HUMAN; i--) n++
      return n
    })(),
  })
  if (isOver(night)) {
    const order = standings(night)
    const mine = order.indexOf(HUMAN)
    const venue = night.setup.venue ?? 'home-game'
    if (mine === 0) p.venuesWon = [...new Set([...(p.venuesWon ?? []), venue])]
    ids2.push(
      ...fromNight({
        won: mine === 0,
        length: night.games.length,
        venue,
        straightUp: night.setup.straightUp,
        ahead: ([1, 2, 3] as Seat[]).filter((s) => order.indexOf(s) > mine).map((s) => seatCharacter(s)!),
        venuesWon: p.venuesWon ?? [],
        month: new Date().getMonth(),
        hour: new Date().getHours(),
      }),
    )
  }
  earn(p, ids2, 2600)
  saveProgress(p)
  saveStats(stats)
  const earned = newTileSets(ui.progress, p)
  if (earned.length)
    setTimeout(() => {
      playSfx('unlock')
      set({ tilePack: earned })
    }, 3500)
  ui = { ...ui, stats }
  return p
}

/** What the unlock toast says for each newcomer, when one opens on its own. */
const NEWCOMER_UNLOCKED: Partial<Record<CharacterId, string>> = {
  frazzle: "Unlocked: Dr. Frazzle Heron! He's listening.",
  ike: 'Unlocked: Ike Isotope! Lab coat on.',
  kapow: 'Unlocked: Captain Kapow! The table is safe now.',
  lenin: 'Unlocked: Comrade Lenin! He has a plan.',
}

/** "A", "A and B", "A, B and C". */
function listNames(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/**
 * Adds newly earned achievements to the player's progress (plus any profile ones the change
 * completed) and queues their banners after `delay` ms. Returns what was new.
 */
function earn(p: Progress, candidates: string[], delay = 0): Achievement[] {
  const all = [
    ...candidates,
    ...fromProfile({ unlocked: (id) => isUnlocked(p, id), lessonsDone: p.lessonsDone.length, lessonsTotal: LESSONS.length }),
  ]
  const fresh = newlyEarned(p.achievements ?? [], all)
  if (fresh.length === 0) return fresh
  p.achievements = [...(p.achievements ?? []), ...fresh.map((a) => a.id)]
  setTimeout(() => set({ achievementBanner: [...ui.achievementBanner, ...fresh] }), delay)
  return fresh
}

/** Shows an achievement's banner without earning it (for trying it out from the console). */
export function previewAchievement(id: string) {
  const a = achievement(id)
  if (a) set({ achievementBanner: [...ui.achievementBanner, a] })
}

/** Shows the dead-hand notice or the quiet "no hand left" notice without the game getting there (for trying them out from the console). */
export function previewNotice(kind: 'dead' | 'noHand') {
  if (kind === 'dead') set({ deadNotice: { reason: 'Those exposures match no hand on the card.', by: 1 } })
  else set({ noHandLeft: true, quietDismissed: false })
}

/** Moves the achievement banner on to the next one. */
export function nextAchievement() {
  set({ achievementBanner: ui.achievementBanner.slice(1) })
}

export function closeTilePack() {
  set({ tilePack: [] })
}

/** The venue of the table about to be drawn: the Game Night's, or the Home Game for lessons. */
export function tableVenue(): VenueId {
  return ui.tutorial ? 'home-game' : (ui.night?.setup.venue ?? 'home-game')
}

/** Points the tile textures at the right set for the table about to be drawn: the venue's kit with the player's swap, or Classic in lessons. */
export function applyTileSet() {
  setActiveTileSet(ui.tutorial ? LESSON_TILE_SET : kitTileSet(ui.settings.kits, tableVenue(), ui.progress))
}

// ---- players ----

/** Switches to a player and loads everything of theirs. */
export function chooseAccount(account: Account) {
  stopTimers()
  setActiveAccount(account)
  const settings = loadSettings()
  setVolumes({ music: settings.music, sfx: settings.sfx, voices: settings.voices })
  setMuted(settings.muted)
  set({
    account,
    settings,
    progress: migrateProgress(loadProgress(), loadStats().games),
    stats: loadStats(),
    night: loadGameNight(settings.secondCharleston),
    game: null,
    view: null,
    screen: 'menu',
    overlay: null,
  })
}

export function editAvatar(account: Account | null) {
  set({ editing: account, screen: 'avatar' })
}

/** Saves the avatar builder: a new player, or changes to an existing one. */
export function saveAvatar(name: string, avatar: AvatarSpec) {
  if (ui.editing) {
    const account = { ...ui.editing, name: name.trim() || ui.editing.name, avatar }
    updateAccount(account)
    if (ui.account?.id === account.id) set({ account })
    set({ editing: null, screen: ui.account ? 'menu' : 'players' })
    return
  }
  chooseAccount(createAccount(name, avatar))
}

export function removeAccount(account: Account) {
  deleteAccount(account.id)
  if (ui.account?.id === account.id) {
    setActiveAccount(null)
    set({ account: null, screen: 'players' })
  } else set({ screen: 'players' })
}

/** Unlocks everyone (the secret code). */
export function unlockEveryone() {
  const p: Progress = { ...ui.progress, unlocked: CAST.filter((c) => c.unlock).map((c) => c.id) }
  saveProgress(p)
  set({ progress: p })
  toast('🍸 Secret menu unlocked: everyone is at the table.')
}

export function characterUnlocked(id: CharacterId): boolean {
  return isUnlocked(ui.progress, id)
}

// ---- the loop: opponents, automatic picks, the call window ----

function delayFor(a: Action): number {
  switch (a.type) {
    case 'charlestonPass':
    case 'courtesyPass':
      return 450
    case 'vote':
    case 'courtesyOffer':
      return 250
    case 'pick':
      return 450
    case 'discard':
      return 650
    case 'call':
    case 'decline':
      return 150
    default:
      return 600
  }
}

/** True when one answer is left in the call window: that answer closes it. */
function lastToAnswer(game: GameState): boolean {
  return (game.calls?.waiting.length ?? 0) <= 1
}

function schedule() {
  clearTimeout(botTimer)
  clearTimeout(pickTimer)
  const game = ui.game
  if (!game || game.phase === 'ended' || !card || ui.screen !== 'table' || ui.tutorial?.complete || ui.ritual || isPaused()) return
  for (const seat of [1, 2, 3] as Seat[]) {
    const opp = opponents[seat]
    if (!opp) continue
    const action = pending?.game === game && pending.seat === seat ? pending.action : opp.decide(card, viewFor(game, seat))
    if (!action) continue
    pending = { game, seat, action }
    const c = character(opp.id)
    const answer = action.type === 'call' || action.type === 'decline'
    let delay = delayFor(action) * speedFactor(tableSpeed()) * (answer ? 1 : c.pace)
    // The last answer to a discard waits out the pause after it, so everyone sees what was thrown.
    if (answer && lastToAnswer(game)) delay = Math.max(delay, beatUntil - performance.now())
    // Pearl dozes off now and then, then wakes up and plays.
    if (!ui.night?.setup.straightUp && c.quirks.naps && action.type === 'discard' && Math.random() < 0.18) {
      say(seat, 'idle', PEARL_NAPS[Math.floor(Math.random() * PEARL_NAPS.length)], true)
      delay += 2600
      set({ napping: [...ui.napping, seat] })
      setTimeout(() => set({ napping: ui.napping.filter((s) => s !== seat) }), delay)
    }
    botTimer = setTimeout(() => {
      const fresh = ui.game
      if (!fresh || !card) return
      const a = pending?.game === fresh && pending.seat === seat ? pending.action : opp.decide(card, viewFor(fresh, seat))
      pending = null
      if (!a) return
      if (act(a)) afterMove(seat, a)
      else botTimer = setTimeout(schedule, 300)
    }, delay)
    break
  }
  const view = ui.view!
  if (view.turn?.seat === HUMAN && view.turn.stage === 'pick') {
    pickTimer = setTimeout(() => act({ type: 'pick', seat: HUMAN }), 400)
  }
  // The call window: offer the human a call only when one is worth making.
  if (view.calls?.waitingOnMe) {
    const key = `${view.calls.discard.id}@${view.turnCount}`
    if (ui.call?.key !== key && autoDeclined !== key) {
      const options = callOptions(card, view, ui.tutorial ? true : ui.settings.forgiving)
      if (options.length === 0) {
        // Nothing worth calling: pass for you (after the pause, if yours is the last answer).
        autoDeclined = key
        if (ui.call) set({ call: null })
        clearTimeout(declineTimer)
        declineTimer = setTimeout(
          () => {
            const v = ui.view
            if (v?.calls?.waitingOnMe && `${v.calls.discard.id}@${v.turnCount}` === key) act({ type: 'decline', seat: HUMAN })
          },
          lastToAnswer(game) ? Math.max(0, beatUntil - performance.now()) : 0,
        )
      } else {
        clearTimeout(callTimer)
        // Lessons wait as long as you need.
        const seconds = ui.tutorial ? 0 : ui.settings.callSeconds
        if (seconds > 0) callTimer = setTimeout(() => respondToCall(null), seconds * 1000)
        set({ call: { key, deadline: seconds > 0 ? Date.now() + seconds * 1000 : 0, options }, coach: coachFor(view, options) })
      }
    }
  } else if (ui.call) set({ call: null })
}

/**
 * The human's answer in the call window: an option, or null to pass. A call that would leave you no
 * hand to make (only offered with forgiving mode off) asks first; `confirmed` is the answer.
 */
export function respondToCall(option: CallOption | null, confirmed = false) {
  if (option && !confirmed && card && ui.view?.calls?.waitingOnMe && leavesNoHand(card, ui.view, option)) return set({ confirmCall: option })
  clearTimeout(callTimer)
  if (!ui.view?.calls?.waitingOnMe) return set({ call: null, confirmCall: null })
  // Answer first, then let the table go on, so the closed window isn't offered again.
  if (!option) act({ type: 'decline', seat: HUMAN })
  else if (option.kind === 'mahjongg') act({ type: 'call', seat: HUMAN, claim: 'mahjongg' })
  else act({ type: 'call', seat: HUMAN, claim: 'expose', tiles: option.tiles })
  set({ call: null, confirmCall: null })
}

/** "Don't call": back to the call window. */
export function cancelCall() {
  set({ confirmCall: null })
}

// ---- the human's rack ----

function isMyDiscardTurn(): boolean {
  const v = ui.view
  return !!v && v.phase === 'play' && v.turn?.seat === HUMAN && v.turn.stage === 'discard'
}

/** How many tiles the human selects at this moment (3 in the Charleston, 1 in play). */
export function selectLimit(): number {
  const c = ui.view?.charleston
  if (c) {
    if (c.mine) return 0
    if (c.step === 'courtesy-pass') return c.agreed
    if (c.step === 'vote' || c.step === 'courtesy-offer') return 0
    return 3
  }
  return isMyDiscardTurn() ? 1 : 1
}

/** A click (or Space) on a rack tile. */
export function clickTile(id: number) {
  const v = ui.view
  if (!v) return
  if (v.charleston) {
    const limit = selectLimit()
    if (limit === 0) return
    if (v.rack.find((t) => t.id === id)?.kind === 'J') return toast('Jokers can never be passed.')
    if (ui.selected.includes(id)) {
      playSfx('deselect')
      return set({ selected: ui.selected.filter((x) => x !== id) })
    }
    playSfx('select')
    if (ui.selected.length >= limit) return set({ selected: [...ui.selected.slice(1), id] })
    return set({ selected: [...ui.selected, id] })
  }
  if (isMyDiscardTurn() && ui.selected.includes(id)) return discardSelected()
  playSfx('select')
  set({ selected: [id], focus: id })
}

export function discardSelected() {
  const id = ui.selected[0]
  if (id === undefined) return toast('Choose a tile to discard.')
  if (!isMyDiscardTurn()) return toast('Wait for your turn.')
  const before = ui.game!
  if (act({ type: 'discard', seat: HUMAN, tile: id })) {
    undoStack.push(before)
    if (undoStack.length > 20) undoStack.shift()
    set({ selected: [] })
  }
}

/** Takes back your last discard (Coach on only), rewinding everything since. */
export function undo() {
  if (!ui.settings.coach) return toast('Undo works while the Coach is on.')
  const game = ui.game
  const before = undoStack.pop()
  if (!game || !before || game.phase === 'ended') return toast('Nothing to undo.')
  clearTimeout(callTimer)
  clearTimeout(declineTimer)
  autoDeclined = ''
  beatUntil = 0
  const view = viewFor(before, HUMAN)
  set({
    game: before,
    view,
    rack: syncRack(ui.rack, view.rack.map((t) => t.id), (id) => before.tiles[id], { settleDrawn: true, settleIncoming: true }),
    selected: [],
    call: null,
    canMahjongg: canDeclare(card!, view),
    canUndo: undoStack.length > 0,
    coach: coachFor(view),
    blankSwaps: blankTargets(view),
  })
  schedule()
  toast('Took back your discard.')
}

/**
 * You dragged a tile into place: `index` in your order, counted without the tile. Dragging only
 * ever rearranges; it never discards. In play a dragged tile is no longer selected, so a later
 * click can't throw it by surprise.
 */
export function placeTileAt(id: number, index: number) {
  if (!rackTiles(ui.rack).includes(id)) return
  const selected = ui.view?.charleston ? ui.selected : ui.selected.filter((x) => x !== id)
  set({ rack: placeTile(ui.rack, id, index), selected })
}

/** Opens or closes the Sort menu (S). */
export function toggleSortMenu() {
  if (!ui.view || ui.view.phase === 'ended') return
  set({ overlay: ui.overlay === 'sort' ? null : 'sort' })
}

/** Sorts the whole rack by suit, including the tiles sitting apart. New tiles will join in suit order. */
export function sortRackBySuit() {
  const game = ui.game
  if (!game) return
  set({ rack: sortBySuit(ui.rack, (id) => game.tiles[id]), overlay: ui.overlay === 'sort' ? null : ui.overlay })
}

/**
 * The hands the Sort menu offers: your three closest lines on the card, by the Coach's reckoning
 * (the nearest version of each line, so a line never shows twice). Worked out once per view.
 */
let sortChoiceCache: { view: SeatView; hands: CoachHand[] } | null = null
export function sortChoices(): CoachHand[] {
  const view = ui.view
  if (!view || !card || view.dead[HUMAN]) return []
  if (sortChoiceCache?.view !== view) {
    const seen = new Set<string>()
    const hands = closestHands(card, view, 12).filter((c) => {
      const line = `${c.hand.section}#${c.hand.line}`
      if (seen.has(line)) return false
      seen.add(line)
      return true
    })
    sortChoiceCache = { view, hands: hands.slice(0, 3) }
  }
  return sortChoiceCache.hands
}

/**
 * Lays the rack out for a hand: its groups in card order, the rest set apart on the right. It
 * sorts once; afterwards, new tiles you leave alone join at the right end.
 */
export function sortRackByHand(hand: ConcreteHand) {
  const view = ui.view
  if (!view || !card) return
  const layout = handLayout(hand, view.rack, viewShapes(view), handWords(card, hand))
  set({ rack: sortByHand(layout), overlay: ui.overlay === 'sort' ? null : ui.overlay })
}

/** When the pause after the latest discard ends (performance.now() time). */
export function beatEnds(): number {
  return beatUntil
}

/** Moves the keyboard focus left or right along the rack. In play, focus is the selection. */
export function moveFocus(delta: number) {
  const tiles = rackTiles(ui.rack)
  if (tiles.length === 0) return
  const current = ui.focus ?? (ui.view?.charleston ? null : ui.selected[0] ?? null)
  const i = current === null ? (delta > 0 ? -1 : tiles.length) : tiles.indexOf(current)
  const next = tiles[(i + delta + tiles.length) % tiles.length]
  if (ui.view?.charleston) set({ focus: next })
  else set({ focus: next, selected: [next] })
}

/** Space: in the Charleston, mark the focused tile; in play, discard the selected tile. */
export function spaceKey() {
  if (ui.view?.charleston) {
    if (ui.focus !== null) clickTile(ui.focus)
    return
  }
  discardSelected()
}

export function declareMahjongg() {
  if (ui.call?.options.some((o) => o.kind === 'mahjongg')) return respondToCall(ui.call.options.find((o) => o.kind === 'mahjongg')!)
  if (!isMyDiscardTurn()) return toast('You can declare Mah Jongg on your turn, or by calling the winning discard.')
  if (!ui.canMahjongg) return toast(ui.settings.forgiving ? "That isn't Mah Jongg yet." : 'Not now.')
  act({ type: 'declareMahjongg', seat: HUMAN })
}

// ---- the human's Charleston ----

export function passSelected(blind = 0) {
  const c = ui.view?.charleston
  if (!c) return
  if (c.step === 'courtesy-pass') {
    if (act({ type: 'courtesyPass', seat: HUMAN, tiles: ui.selected })) set({ selected: [] })
    return
  }
  if (ui.selected.length + blind !== 3) return toast(blind ? `Choose ${3 - blind} more to go with the blind pass.` : 'Choose 3 tiles to pass.')
  if (act({ type: 'charlestonPass', seat: HUMAN, tiles: ui.selected, blind })) set({ selected: [] })
}

export function voteSecondCharleston(stop: boolean) {
  act({ type: 'vote', seat: HUMAN, stop })
}

export function offerCourtesy(count: number) {
  act({ type: 'courtesyOffer', seat: HUMAN, count })
}

// ---- Happy Hour ----

export function openHappyHour() {
  stopTimers()
  set({ screen: 'happyHour', tutorial: null, overlay: null, game: null, view: null })
}

export function skipTutorial() {
  const progress = { ...ui.progress, skippedTutorial: true }
  saveProgress(progress)
  set({ progress })
}

/** Starts a lesson: a guided panel, or a pre-arranged game on the Mahjitos Card. */
export function startLesson(id: string) {
  stopTimers()
  undoStack = []
  lessonEvents = []
  freshTalk()
  const l = lessonById(id)
  if (!l.game) return set({ screen: 'lesson', tutorial: { lessonId: id, step: 0, complete: false }, overlay: null })
  card = getCard('practice-card')
  const g = l.game
  const names = LESSON_TABLE.map((c) => ({ name: character(c).name }))
  const game = rig({
    ...g,
    config: { cardId: 'practice-card', ruleSet: 'big-card', east: g.east, players: [{ name: 'You' }, names[0], names[1], names[2]], secondCharleston: g.secondCharleston ?? true },
  })
  opponents = [null, ...LESSON_TABLE.map((c, i) => new ScriptedOpponent(new Opponent(c, 11 + i, true), [...(l.script?.[(i + 1) as Seat] ?? [])]))]
  pending = null
  const view = viewFor(game, HUMAN)
  set({
    ...FRESH_GAME,
    screen: 'table',
    overlay: null,
    tutorial: { lessonId: id, step: 0, complete: false },
    game,
    view,
    rack: dealtRack(game.racks[HUMAN], (t) => game.tiles[t]),
    selected: [],
    focus: null,
    fresh: [],
    call: null,
    bubbles: [],
    moods: {},
    canUndo: false,
  })
  commit(game, [])
}

/** Next (or Back, with -1) for the current lesson step. */
export function lessonStep(delta = 1) {
  const t = ui.tutorial
  if (!t) return
  const l = lessonById(t.lessonId)
  const step = Math.max(0, t.step + delta)
  lessonEvents = []
  if (step >= l.steps.length) return finishLesson()
  set({ tutorial: { ...t, step } })
  checkLesson()
}

function checkLesson() {
  const t = ui.tutorial
  if (!t || t.complete) return
  const step = lessonById(t.lessonId).steps[t.step]
  const key = `${t.lessonId}:${t.step}`
  if (stepPending !== key && step?.until?.({ view: ui.view, events: lessonEvents })) {
    stepPending = key
    stepTimer = setTimeout(() => {
      stepPending = ''
      lessonStep(1)
    }, 700)
  }
}

function finishLesson() {
  const t = ui.tutorial!
  const progress = { ...ui.progress, lessonsDone: [...new Set([...ui.progress.lessonsDone, t.lessonId])] }
  earn(progress, [], 1200)
  saveProgress(progress)
  clearTimeout(botTimer)
  set({ progress, tutorial: { ...t, complete: true } })
}

/** The lesson after this one, if any. */
export function nextLessonId(id: string): string | null {
  const i = LESSONS.findIndex((l) => l.id === id)
  return LESSONS[i + 1]?.id ?? null
}
