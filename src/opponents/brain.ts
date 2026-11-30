import type { Card, ConcreteHand } from '../engine/card/expand'
import { analyze, distance, exposuresFit, isMahjongg, type Counts, type ExposureShape } from '../engine/card/match'
import type { Action } from '../engine/game/types'
import { viewCounts, viewShapes, viewUnseen, type SeatView } from '../engine/game/view'
import { nextFloat, nextInt, type RngHolder } from '../engine/rng'
import { SEATS, type Seat } from '../engine/seats'
import { BLANK, BLANK_INDEX, JOKER_INDEX, KIND_COUNT, KINDS, kindIndex } from '../engine/tiles'
import { character, type CharacterId, type Quirks } from '../cast/cast'
import { blankSwapFor, callableDead } from './basic'

/** How well an opponent plays. Set by the star rating; quirks bend it. */
export interface Skill {
  /** How many of the closest hands it weighs. */
  considered: number
  /** Whether it tracks discards and exposures (tiles it knows are gone). */
  watchesTable: boolean
  /** Chance per discard of a careless throw. */
  mistakes: number
  /** How much it prefers higher-value hands. */
  greed: number
  /** How hard it avoids feeding players with exposures. */
  defense: number
  /** Whether it notices and calls dead hands. */
  callsDead: boolean
  /** Whether it notices it can take jokers from exposures. */
  exchangesJokers: boolean
}

export const SKILL_BY_STARS: Record<1 | 2 | 3 | 4 | 5, Skill> = {
  1: { considered: 8, watchesTable: false, mistakes: 0.3, greed: 0.1, defense: 0, callsDead: false, exchangesJokers: false },
  2: { considered: 20, watchesTable: false, mistakes: 0.16, greed: 0.2, defense: 0, callsDead: false, exchangesJokers: false },
  3: { considered: 50, watchesTable: true, mistakes: 0.08, greed: 0.25, defense: 0.3, callsDead: true, exchangesJokers: true },
  4: { considered: 100, watchesTable: true, mistakes: 0.03, greed: 0.25, defense: 0.6, callsDead: true, exchangesJokers: true },
  5: { considered: 200, watchesTable: true, mistakes: 0, greed: 0.25, defense: 0.9, callsDead: true, exchangesJokers: true },
}

/**
 * One opponent at the table for one game. Decides from its seat view only (never the full
 * state), with its own seeded randomness and a little memory (Bubbles' target, Web's habits).
 */
export class Opponent {
  readonly skill: Skill
  readonly quirks: Quirks
  private rng: RngHolder
  private target: string | null = null
  private forgetIn = 0
  private turnsToSwap: number
  private aidOn = true
  private aidToggleIn: number
  private lastTurnCount = -1
  /** Leo's distraction spells: turns until the next one, and turns left in the current one. */
  private nextSpellIn: number
  private spellLeft = 0
  /** Cache for dead-hand checks: they only change when exposures or discards change. */
  private deadKey = ''
  private deadTarget: Seat | null = null
  /** The table turn of the last false Mah Jongg roll, so it's rolled once a turn. */
  private falseRolled = -1
  /** Exposures per seat at the last look, to spot who exposed last (Vizige). */
  private seenExposures = [0, 0, 0, 0]
  /** Vizige: the sections of whoever exposed last, which he drifts toward. */
  private tryingOn: ReadonlySet<string> | null = null
  /** Lenin: the line he picked at the deal, as "section#line". */
  private plan: string | null = null
  /** Ike: his closest section last turn, the last one he settled on, and one waiting to be announced. */
  private lastSection: string | null = null
  private settledSection: string | null = null
  private hypothesis: string | null = null
  /** Kapow: seats he has already saved the table from this game, and a save waiting to be said aloud. */
  private savedFrom = new Set<Seat>()
  private saved = false
  /** The last call he weighed was a near thing: he could have called without losing ground, and passed. */
  private tempted = false

  constructor(
    readonly id: CharacterId,
    seed: number,
    /** True leaves the quirks out: a Game Night without With a Twist. */
    straightUp = false,
    /** For tuning experiments only. */
    skillOverride?: Partial<Skill>,
  ) {
    const c = character(id)
    this.quirks = straightUp ? {} : c.quirks
    const base = SKILL_BY_STARS[c.stars]
    let skill = this.quirks.wall ? { ...base, defense: 1 } : base
    // Quirks that cost wins come with sharper play elsewhere, so the stars stay honest.
    if (this.quirks.jokerless) skill = { ...skill, mistakes: 0, considered: Math.max(skill.considered, 200), watchesTable: true }
    // The Troll (no calls), Lenin (one line all game) and Frazzle (no cheap lines) play their own
    // tiles more carefully.
    if (this.quirks.neverCalls || this.quirks.fiveYearPlan || this.quirks.minHandValue)
      skill = { ...skill, mistakes: Math.min(skill.mistakes, 0.04), considered: Math.max(skill.considered, 100), watchesTable: true }
    this.skill = { ...skill, ...skillOverride }
    this.rng = { rng: seed | 0 }
    this.turnsToSwap = 3 + nextInt(this.rng, 3)
    this.aidToggleIn = 2 + nextInt(this.rng, 4)
    this.nextSpellIn = 8 + nextInt(this.rng, 8)
  }

  /** Is Leo in the middle of one of his distraction spells? */
  get distracted(): boolean {
    return !!this.quirks.distractible && this.spellLeft > 0
  }

  /**
   * Archie barks after his turn: always when he's a tile from Mah Jongg (his tell), and otherwise
   * far too often anyway. Everyone else stays quiet.
   */
  barksNow(card: Card, view: SeatView): boolean {
    if (!this.quirks.barks) return false
    const counts = viewCounts(view)
    const shapes = viewShapes(view)
    const close = card.hands.some((h) => (!shapes.length || exposuresFit(h, shapes)) && distance(h, counts, shapes) <= 1)
    return close || this.chance(0.35)
  }

  /** Is Web's hearing aid switched off right now? (Shown as an icon.) */
  get hearingAidOff(): boolean {
    return !!this.quirks.hearingAid && !this.aidOn
  }

  /** The lines it's weighing right now, closest first by its own reckoning (quirks included). */
  closestLines(card: Card, view: SeatView, n = 5): ConcreteHand[] {
    return this.ranked(card, view, viewCounts(view), viewShapes(view))
      .slice(0, n)
      .map((r) => r.hand)
  }

  /** Ike's quirk: the section he just settled on and chose to announce, once (then null). */
  takeHypothesis(): string | null {
    const h = this.hypothesis
    this.hypothesis = null
    return h
  }

  /** Kapow's quirk: true once after he held back a tile that would have handed someone the win. */
  takeSave(): boolean {
    const s = this.saved
    this.saved = false
    return s
  }

  /** True once after he passed on a call he could have made without losing ground (a near call, for 'backOut'). */
  takeTempted(): boolean {
    const t = this.tempted
    this.tempted = false
    return t
  }

  private chance(p: number) {
    return nextFloat(this.rng) < p
  }

  /**
   * Vizige ("Who am I?"): when someone else lays down a new exposure, he tries them on, drifting
   * toward the sections their exposures could belong to.
   */
  private watchExposures(card: Card, view: SeatView) {
    for (const s of SEATS) {
      const n = view.exposures[s].length
      if (n > this.seenExposures[s] && s !== view.seat) {
        const shapes = viewShapes(view, s)
        this.tryingOn = new Set(card.hands.filter((h) => exposuresFit(h, shapes)).map((h) => h.section))
      }
      this.seenExposures[s] = n
    }
  }

  /** The action this opponent takes now, or null if it has nothing to do. */
  decide(card: Card, view: SeatView): Action | null {
    const seat = view.seat
    if (view.phase === 'charleston' && view.charleston) return this.charleston(card, view)
    if (view.phase !== 'play' || view.dead[seat]) return null
    this.tick(view)
    if (this.quirks.triesOn) this.watchExposures(card, view)
    if (this.skill.callsDead) {
      // A blank swap changes the discards without changing how many there are, so blanks count too.
      const blanks = view.blanks ? view.discards.reduce((n, d) => n + (d.kind === BLANK ? 1 : 0), 0) : 0
      const key = `${view.discards.length}:${blanks}:${view.exposures.map((e) => e.length).join('')}:${view.dead.map(Boolean).join('')}`
      if (key !== this.deadKey) {
        this.deadKey = key
        this.deadTarget = callableDead(card, view)
      }
      if (this.deadTarget !== null && !view.dead[this.deadTarget]) return { type: 'callDead', seat, target: this.deadTarget }
    }
    if (view.calls?.waitingOnMe) return this.call(card, view)
    const t = view.turn
    if (!t || t.seat !== seat) return null
    if (t.stage === 'pick') return { type: 'pick', seat }
    return this.turn(card, view)
  }

  /** Once per turn of play: Web's hearing aid and Bubbles' memory drift. */
  private tick(view: SeatView) {
    if (view.turnCount === this.lastTurnCount) return
    this.lastTurnCount = view.turnCount
    if (this.quirks.forgetful) this.forgetIn--
    // Leo: every handful of turns, a spell of one or two turns where he isn't really playing.
    if (this.quirks.distractible) {
      if (this.spellLeft > 0) this.spellLeft--
      else if (--this.nextSpellIn <= 0) {
        // Turns here are table turns (anyone's discard): a spell covers about one of his own turns.
        this.spellLeft = 3 + nextInt(this.rng, 3)
        this.nextSpellIn = 12 + nextInt(this.rng, 10)
      }
    }
    if (this.quirks.hearingAid && --this.aidToggleIn <= 0) {
      this.aidOn = !this.aidOn
      this.aidToggleIn = this.aidOn ? 3 + nextInt(this.rng, 5) : 1 + nextInt(this.rng, 3)
    }
  }

  // ---- ranking hands ----

  /** `whatIf` marks a look at a hand he doesn't hold yet (weighing a call): it never changes his plans. */
  private ranked(card: Card, view: SeatView, counts: Counts, shapes: ExposureShape[], whatIf = false) {
    const unseen = this.skill.watchesTable ? viewUnseen(view) : undefined
    const jokerlessCounts = this.quirks.jokerless ? withoutJokers(counts) : counts
    let list: { hand: ConcreteHand; away: number; score: number; keep: Int8Array }[] = []
    for (const hand of card.hands) {
      if (shapes.length && !exposuresFit(hand, shapes)) continue
      // Cloudy only plays for hands she can make without a single joker.
      const away = distance(hand, jokerlessCounts, shapes, unseen)
      if (away === Infinity) continue
      let score = away - (this.skill.greed * (hand.value - 25)) / 20
      if (this.quirks.flashy) score -= (hand.value - 25) / 12
      if (this.quirks.pretty && hand.units.some((u) => KINDS[u.kind] === 'F' || KINDS[u.kind].startsWith('D'))) score -= 0.6
      if (this.quirks.prefersConcealed && hand.concealed) score -= CONCEALED_PULL
      if (this.tryingOn?.has(hand.section)) score -= TRY_ON_PULL
      list.push({ hand, away, score, keep: EMPTY })
    }
    list.sort((x, y) => x.score - y.score)
    // Frazzle won't stoop below his price, as long as a line worth it can still be made.
    const min = this.quirks.minHandValue
    if (min) {
      const pricey = list.filter((r) => r.hand.value >= min)
      if (pricey.length) list = pricey
    }
    // Lenin picks his line the first time he looks (at the deal) and sticks to it. Only a line that
    // can no longer be made at all gets a new plan.
    if (this.quirks.fiveYearPlan && list.length) {
      if (!whatIf && (this.plan === null || !list.some((r) => lineKey(r.hand) === this.plan))) this.plan = lineKey(list[0].hand)
      list = list.filter((r) => lineKey(r.hand) === this.plan)
    }
    let top = list.slice(0, this.skill.considered)
    for (const r of top) r.keep = analyze(r.hand, jokerlessCounts, shapes, unseen).keep
    // Bubbles fixates on one hand for a few turns, then forgets and picks another at random.
    if (this.quirks.forgetful && top.length) {
      if (this.forgetIn <= 0 || !top.some((r) => r.hand.id === this.target)) {
        this.target = top[nextInt(this.rng, Math.min(10, top.length))].hand.id
        this.forgetIn = 2 + nextInt(this.rng, 3)
      }
      top = top.filter((r) => r.hand.id === this.target)
    }
    return top
  }

  private usefulness(ranked: { away: number; keep: Int8Array }[], counts: Counts): Float64Array {
    const u = new Float64Array(KIND_COUNT)
    // Weigh only the handful of closest hands: chasing too many at once is a beginner's mistake.
    for (const r of ranked.slice(0, 12)) {
      const w = 1 / (1 + r.away) ** 2
      for (let k = 0; k < KIND_COUNT; k++) if (counts[k] > 0) u[k] += (w * r.keep[k]) / counts[k]
    }
    return u
  }

  private leastUseful(card: Card, view: SeatView, n: number): number[] {
    if (n === 0) return []
    const counts = viewCounts(view)
    const u = this.usefulness(this.ranked(card, view, counts, viewShapes(view)), counts)
    // Never a joker; a blank only when there's nothing else (it fetches a discard later).
    const naturals = view.rack.filter((t) => t.kind !== 'J' && t.kind !== BLANK)
    const candidates = naturals.length >= n ? naturals : view.rack.filter((t) => t.kind !== 'J')
    if (this.skill.mistakes && this.chance(this.skill.mistakes)) {
      // A careless pass: shuffle in a random tile.
      const i = nextInt(this.rng, candidates.length)
      u[kindIndex(candidates[i].kind)] = -1
    }
    return candidates
      .map((t) => ({ id: t.id, score: u[kindIndex(t.kind)] }))
      .sort((a, b) => a.score - b.score)
      .slice(0, n)
      .map((t) => t.id)
  }

  // ---- Charleston ----

  private charleston(card: Card, view: SeatView): Action | null {
    const seat = view.seat
    const c = view.charleston!
    switch (c.step) {
      case 'vote': {
        if (c.myVote !== null) return null
        // Strong players stop the second Charleston when their hand is already close.
        const best = this.ranked(card, view, viewCounts(view), [])[0]
        const stop = !this.quirks.callsEverything && this.skill.considered >= 140 && !!best && best.away <= 5
        return { type: 'vote', seat, stop }
      }
      case 'courtesy-offer':
        return c.myOffer === null ? { type: 'courtesyOffer', seat, count: nextInt(this.rng, 4) } : null
      case 'courtesy-pass':
        return c.mine ? null : { type: 'courtesyPass', seat, tiles: this.leastUseful(card, view, c.agreed) }
      default: {
        if (c.mine) return null
        const blind = c.blindAllowed ? this.blindCount(card, view) : 0
        const tiles = this.leastUseful(card, view, 3 - blind)
        return blind ? { type: 'charlestonPass', seat, tiles, blind } : { type: 'charlestonPass', seat, tiles }
      }
    }
  }

  /**
   * On the last pass of a Charleston, a hand already close to a line passes the incoming tiles on
   * unseen (a blind pass) rather than break up tiles that line uses: as many as it lacks spare tiles.
   */
  private blindCount(card: Card, view: SeatView): number {
    const counts = viewCounts(view)
    const top = this.ranked(card, view, counts, viewShapes(view))[0]
    if (!top || top.away > BLIND_CLOSE) return 0
    // Spare tiles: naturals beyond what the line keeps (jokers and blanks can't be passed anyway).
    let spare = 0
    for (let k = 0; k < KIND_COUNT; k++) if (k !== JOKER_INDEX && k !== BLANK_INDEX) spare += Math.max(0, counts[k] - top.keep[k])
    return Math.max(0, Math.min(3, 3 - spare))
  }

  // ---- own turn ----

  private turn(card: Card, view: SeatView): Action {
    const seat = view.seat
    const t = view.turn!
    const counts = viewCounts(view)
    const shapes = viewShapes(view)
    if (card.hands.some((h) => isMahjongg(h, counts, shapes))) return { type: 'declareMahjongg', seat }
    if (this.jumpsTheGun(card, view, counts, shapes)) return { type: 'declareMahjongg', seat }

    // Blanks table rule: swap a blank for a discard that brings the hand closer.
    if (view.blanks && view.rack.some((x) => x.kind === BLANK)) {
      const swap = blankSwapFor(view, this.ranked(card, view, counts, shapes).slice(0, 12))
      if (swap) return swap
    }

    // Web's habit: every few turns, a quiet swap.
    if (this.quirks.cheats && t.source === 'wall' && !t.swapped && --this.turnsToSwap <= 0) {
      this.turnsToSwap = 3 + nextInt(this.rng, 3)
      // He takes a random tile from a random player, and gives back his least useful one.
      return { type: 'cheatSwap', seat, give: this.leastUseful(card, view, 1)[0] }
    }

    // Take a joker from an exposure when holding its tile (Cloudy never wants one).
    if ((this.skill.exchangesJokers || this.quirks.hoardsJokers) && !this.quirks.jokerless && t.source !== 'deal') {
      for (const s of SEATS)
        for (let e = 0; e < view.exposures[s].length; e++) {
          const ex = view.exposures[s][e]
          if (!ex.tiles.some((x) => x.kind === 'J')) continue
          const mine = view.rack.find((x) => x.kind === ex.kind)
          if (mine) return { type: 'exchangeJoker', seat, tile: mine.id, target: s, exposure: e }
        }
    }

    return { type: 'discard', seat, tile: this.chooseDiscard(card, view, counts, shapes) }
  }

  private chooseDiscard(card: Card, view: SeatView, counts: Counts, shapes: ExposureShape[]): number {
    const jokers = view.rack.filter((t) => t.kind === 'J')
    // Biscuit sometimes chews up a joker; Cloudy throws hers away once a jokerless hand is close.
    if (jokers.length && this.quirks.chewsJokers && this.chance(this.quirks.chewsJokers)) return jokers[0].id
    // A purist: every joker goes straight back to the table.
    if (jokers.length && this.quirks.jokerless) return jokers[0].id
    const naturals = view.rack.filter((t) => t.kind !== 'J')
    if (naturals.length === 0) return view.rack[0].id
    // Kapow: tiles that would visibly hand someone the win, which he won't throw while he has another.
    const winners = this.quirks.heroicSave ? visibleWinners(card, view) : null
    const safe = winners ? naturals.filter((t) => !winners.has(kindIndex(t.kind))) : naturals
    if (this.distracted || (this.skill.mistakes && this.chance(this.skill.mistakes))) {
      const pool = safe.length ? safe : naturals
      return pool[nextInt(this.rng, pool.length)].id
    }

    const ranked = this.ranked(card, view, counts, shapes)
    if (this.quirks.announcesSection) this.noteSection(ranked[0]?.hand.section ?? null)
    const u = this.usefulness(ranked, counts)
    const unseen = this.skill.watchesTable ? viewUnseen(view) : undefined
    const danger = this.skill.defense > 0 ? dangerByKind(card, view) : null
    type Choice = { id: number; score: number; k: number }
    let best: Choice | null = null
    let bestSafe: Choice | null = null
    const tried = new Set<string>()
    for (const t of naturals) {
      if (tried.has(t.kind)) continue
      tried.add(t.kind)
      const k = kindIndex(t.kind)
      counts[k]--
      let away = Infinity
      const c = this.quirks.jokerless ? withoutJokers(counts) : counts
      for (const r of ranked) {
        const d = distance(r.hand, c, shapes, unseen)
        if (d < away) away = d
      }
      counts[k]++
      // A blank is kept over a tile no close hand wants (it can fetch a discard later), but thrown
      // before a needed one; nobody can call it, so it's always safe.
      let score = (away === Infinity ? 20 : away) + (k === BLANK_INDEX ? BLANK_KEEP : u[k] * 0.5)
      if (danger) score += this.skill.defense * danger[k] * 3
      if (!best || score < best.score) best = { id: t.id, score, k }
      if (winners && !winners.has(k) && (!bestSafe || score < bestSafe.score)) bestSafe = { id: t.id, score, k }
    }
    // A defender whose own hand is hopeless throws a joker rather than feed a big hand.
    if (danger && jokers.length && !this.quirks.hoardsJokers && best && best.score > 12 && this.skill.defense >= 0.8) return jokers[0].id
    // Kapow's heroic save: the tile he'd have thrown wins for someone, so another one goes.
    if (winners && bestSafe && best && winners.has(best.k)) {
      const from = winners.get(best.k)!
      if (!this.savedFrom.has(from)) {
        this.savedFrom.add(from)
        this.saved = true
      }
      return bestSafe.id
    }
    return best!.id
  }

  /**
   * Ike: when his closest section holds for two of his turns, he has settled on it, and now and then
   * announces it (once per section he settles on).
   */
  private noteSection(section: string | null) {
    const p = this.quirks.announcesSection
    if (!p || !section) return
    if (section === this.lastSection && section !== this.settledSection) {
      this.settledSection = section
      if (this.chance(p)) this.hypothesis = section
    }
    this.lastSection = section
  }

  // ---- calls ----

  private call(card: Card, view: SeatView): Action {
    const seat = view.seat
    const discard = view.calls!.discard
    this.tempted = false
    // The Troll never calls a discard, not even for Mah Jongg: he only draws from the wall.
    if (this.quirks.neverCalls) return { type: 'decline', seat }
    // Web with his hearing aid off doesn't always hear the discard named; Leo is busy.
    if (this.hearingAidOff && this.chance(0.4)) return { type: 'decline', seat }
    if (this.distracted) return { type: 'decline', seat }
    const shapes = viewShapes(view)
    if (card.hands.some((h) => isMahjongg(h, viewCounts(view, [discard.kind]), shapes))) return { type: 'call', seat, claim: 'mahjongg' }
    if (this.jumpsTheGun(card, view, viewCounts(view, [discard.kind]), shapes)) return { type: 'call', seat, claim: 'mahjongg' }
    // Hot wall: only a Mah Jongg can be called.
    if (view.hotWall) return { type: 'decline', seat }

    const naturals = view.rack.filter((t) => t.kind === discard.kind).map((t) => t.id)
    // Calling with only jokers is rarely wise, and checking it is costly: skip it.
    if (naturals.length === 0) return { type: 'decline', seat }
    const counts = viewCounts(view)
    const top = this.ranked(card, view, counts, shapes)[0]
    // The Bigfoot won't give up a concealed line for an exposure.
    if (this.quirks.prefersConcealed && top?.hand.concealed) return { type: 'decline', seat }
    const current = top?.away ?? Infinity
    const keepJokers = this.quirks.hoardsJokers || this.quirks.jokerless
    const jokers = keepJokers ? [] : view.rack.filter((t) => t.kind === 'J').map((t) => t.id)
    const k = kindIndex(discard.kind)
    let best: { tiles: number[]; away: number } | null = null
    for (let size = 3; size <= 6; size++) {
      const needed = size - 1
      if (naturals.length + jokers.length < needed) break
      const useNat = Math.min(naturals.length, needed)
      const tiles = [...naturals.slice(0, useNat), ...jokers.slice(0, needed - useNat)]
      const after = Int8Array.from(counts)
      after[k] -= useNat
      after[JOKER_INDEX] -= needed - useNat
      const newShapes = [...shapes, { kind: k, size, jokers: needed - useNat }]
      const away = this.ranked(card, view, after, newShapes, true)[0]?.away ?? Infinity
      if (!best || away < best.away) best = { tiles, away }
    }
    if (!best || best.away === Infinity) return { type: 'decline', seat }
    // Rhonda calls anything that doesn't set her back; everyone else only calls to get closer.
    const worth = this.quirks.callsEverything ? best.away <= current : best.away < current
    if (!worth && best.away === current) this.tempted = true
    return worth ? { type: 'call', seat, claim: 'expose', tiles: best.tiles } : { type: 'decline', seat }
  }

  /**
   * Pip, Pearl and Biscuit's quirk (With a Twist): a tile from Mah Jongg, now and then they think
   * they have it and declare. The referee checks at once and the hand goes dead. Rolled once a turn,
   * with 14 tiles in view (`counts` holds the called discard on a call).
   */
  private jumpsTheGun(card: Card, view: SeatView, counts: Counts, shapes: ExposureShape[]): boolean {
    const p = this.quirks.falseMahjongg
    if (!p || this.falseRolled === view.turnCount) return false
    this.falseRolled = view.turnCount
    const close = card.hands.some((h) => (!shapes.length || exposuresFit(h, shapes)) && distance(h, counts, shapes) === 1)
    return close && this.chance(p)
  }
}

/** See chooseDiscard: a blank's worth, between a tile nobody wants and one a close hand needs. */
const BLANK_KEEP = 0.3
/** How strongly the Bigfoot leans to concealed lines, and Vizige to the sections he's trying on (in tiles). */
const CONCEALED_PULL = 1
const TRY_ON_PULL = 1
/** A hand this close to a line (tiles away) passes blind rather than break it up on the last pass. */
const BLIND_CLOSE = 4
/** Kapow can tell what someone needs once their exposures fit this few printed lines. */
const READABLE_LINES = 4

/** A printed line on the card, whichever version (suits, numbers) of it. */
function lineKey(hand: ConcreteHand): string {
  return `${hand.section}#${hand.line}`
}

/**
 * Kapow's read: tile kinds that could complete a hand anyone can see coming, each with the seat it
 * would win for. A seat counts when it has three or more exposures and they fit only a few printed
 * lines; its winners are the parts of those lines its exposures don't cover yet.
 */
export function visibleWinners(card: Card, view: SeatView): Map<number, Seat> {
  const out = new Map<number, Seat>()
  for (const s of SEATS) {
    if (s === view.seat || view.dead[s]) continue
    const shapes = viewShapes(view, s)
    if (shapes.length < 3) continue
    const fitting = card.hands.filter((h) => exposuresFit(h, shapes))
    if (fitting.length === 0 || new Set(fitting.map(lineKey)).size > READABLE_LINES) continue
    for (const h of fitting) for (const k of uncovered(h, shapes)) if (!out.has(k)) out.set(k, s)
  }
  out.delete(JOKER_INDEX)
  out.delete(BLANK_INDEX)
  return out
}

/** The kinds in a hand's units that the exposures haven't taken. */
function uncovered(hand: ConcreteHand, shapes: readonly ExposureShape[]): number[] {
  const taken = hand.units.map(() => false)
  for (const e of shapes) {
    const i = hand.units.findIndex((u, j) => !taken[j] && u.jokers && u.kind === e.kind && u.count === e.size)
    if (i >= 0) taken[i] = true
  }
  return hand.units.filter((_, i) => !taken[i]).map((u) => u.kind)
}

const EMPTY = new Int8Array(KIND_COUNT)

function withoutJokers(counts: Counts): Counts {
  const c = Int8Array.from(counts)
  c[JOKER_INDEX] = 0
  return c
}

/**
 * Per kind: how dangerous it is to discard, judged from opponents' exposures. A third exposure
 * means a hand is close, so feeding it is the worst mistake in the game.
 */
export function dangerByKind(card: Card, view: SeatView): Float64Array {
  const danger = new Float64Array(KIND_COUNT)
  for (const s of SEATS as readonly Seat[]) {
    if (s === view.seat || view.dead[s]) continue
    const shapes = viewShapes(view, s)
    if (shapes.length === 0) continue
    // Experts' one firm rule: never feed a third exposure. Earlier caution costs more than it saves.
    if (shapes.length < 3) continue
    const weight = 4
    let checked = 0
    for (const h of card.hands) {
      if (!exposuresFit(h, shapes)) continue
      for (const u of h.units) danger[u.kind] = Math.max(danger[u.kind], weight)
      if (++checked > 250) break
    }
  }
  danger[JOKER_INDEX] = 0
  return danger
}
