import type { Card, ConcreteHand } from '../card/expand'
import { nextInt } from '../rng'
import { hotWallFrom, payments, ruleSet, wallGamePoints, winPoints, type WinHow } from '../rules'
import { SEATS, acrossFrom, leftOf, rightOf, seatsAfter, turnDistance, type Seat } from '../seats'
import { BLANK, JOKER, tileSet } from '../tiles'
import { shuffleAndDeal } from '../wall'
import { bestWin, deadReason, exposureShapes, rackCounts } from './analysis'
import type {
  Action,
  CharlestonState,
  CharlestonStep,
  GameConfig,
  GameEvent,
  GameState,
  PassSubmission,
} from './types'

/** An action the rules don't allow right now. The message is shown to the player. */
export class RuleError extends Error {}

const BLIND_STEPS = new Set<CharlestonStep>(['first-left', 'second-right'])
const PASS_STEPS = new Set<CharlestonStep>([
  'first-right',
  'first-across',
  'first-left',
  'second-left',
  'second-across',
  'second-right',
])
const NEXT_STEP: Partial<Record<CharlestonStep, CharlestonStep>> = {
  'first-right': 'first-across',
  'first-across': 'first-left',
  'second-left': 'second-across',
  'second-across': 'second-right',
  'second-right': 'courtesy-offer',
}

const blank = <T>(v: T): T[] => [v, v, v, v]

function passTarget(step: CharlestonStep, seat: Seat): Seat {
  if (step.endsWith('right')) return rightOf(seat)
  if (step.endsWith('left')) return leftOf(seat)
  return acrossFrom(seat)
}

function freshCharleston(step: CharlestonStep, prev?: CharlestonState): CharlestonState {
  return {
    step,
    submissions: blank(null),
    votes: blank(null),
    courtesyOffers: prev?.courtesyOffers ?? blank(null),
    courtesyAgreed: prev?.courtesyAgreed ?? blank(0),
  }
}

/** Shuffles, deals and opens the Charleston. Extra jokers and blanks (table rules) join the set. */
export function newGame(config: GameConfig): GameState {
  const holder = { rng: config.seed | 0 }
  const tiles = tileSet({ jokers: config.jokers ?? 8, blanks: config.blanks ?? 0 })
  const deal = shuffleAndDeal(holder, config.east, tiles.length)
  return {
    config,
    rng: holder.rng,
    tiles,
    phase: 'charleston',
    dice: deal.dice,
    wall: deal.wall,
    racks: deal.racks,
    exposures: [[], [], [], []],
    discards: [],
    dead: blank(null),
    charleston: freshCharleston('first-right'),
    turn: null,
    calls: null,
    result: null,
    turnCount: 0,
  }
}

export interface Applied {
  state: GameState
  events: GameEvent[]
}

/**
 * Is the hot wall on right now? With the table rule, once only the last wall is left (rules.ts,
 * hotWallFrom), a discard can only be called for Mah Jongg.
 */
export function hotWallNow(state: Pick<GameState, 'config' | 'wall' | 'tiles'>): boolean {
  return !!state.config.hotWall && state.wall.length <= hotWallFrom(state.tiles.length)
}

/**
 * Why a blank on `seat`'s rack can't take the discard at `index` right now, or null if it can. The
 * blank swap happens on your own turn, once you hold your 14th tile: the blank takes the place of
 * any tile already in the discards except a joker or a dead blank, and the tile just thrown (still
 * the newest discard after a pick) is claimed the normal way.
 */
export function blankSwapBlock(state: GameState, seat: Seat, index: number): string | null {
  const t = state.turn
  if (state.phase !== 'play' || !t || t.seat !== seat || t.stage !== 'discard') return 'Swap a blank on your own turn, after you pick.'
  if (!state.racks[seat].some((id) => state.tiles[id] === BLANK)) return 'You have no blank to swap.'
  const d = state.discards[index]
  if (!d) return 'That tile is not in the discards.'
  const kind = state.tiles[d.tile]
  if (kind === JOKER) return 'A blank can never take a joker.'
  if (kind === BLANK) return 'A discarded blank is dead.'
  if (t.source === 'wall' && index === state.discards.length - 1) return 'The tile just thrown is claimed by calling it, not with a blank.'
  return null
}

/** Applies an action to a copy of the state. Throws RuleError if it isn't allowed. */
export function apply(card: Card, state: GameState, action: Action): Applied {
  const s = structuredClone(state)
  const events: GameEvent[] = []
  applyInPlace(card, s, action, events)
  return { state: s, events }
}

/** Applies an action by mutating the state (for fast simulations). */
export function applyInPlace(card: Card, s: GameState, action: Action, events: GameEvent[]): void {
  new Referee(card, s, events).run(action)
}

class Referee {
  constructor(
    private card: Card,
    private s: GameState,
    private events: GameEvent[],
  ) {}

  run(a: Action) {
    const s = this.s
    if (s.phase === 'ended') throw new RuleError('This game is over.')
    switch (a.type) {
      case 'charlestonPass':
        return this.charlestonPass(a.seat, a.tiles, a.blind ?? 0)
      case 'vote':
        return this.vote(a.seat, a.stop)
      case 'courtesyOffer':
        return this.courtesyOffer(a.seat, a.count)
      case 'courtesyPass':
        return this.courtesyPass(a.seat, a.tiles)
      case 'pick':
        return this.pick(a.seat)
      case 'discard':
        return this.discard(a.seat, a.tile)
      case 'exchangeJoker':
        return this.exchangeJoker(a.seat, a.tile, a.target, a.exposure)
      case 'swapBlank':
        return this.swapBlank(a.seat, a.blank, a.take)
      case 'declareMahjongg':
        return this.declareMahjongg(a.seat)
      case 'call':
        return this.call(a.seat, a.claim, a.tiles ?? [])
      case 'decline':
        return this.decline(a.seat)
      case 'callDead':
        return this.callDead(a.seat, a.target)
      case 'cheatSwap':
        return this.cheatSwap(a.seat, a.give)
    }
  }

  // ---- helpers ----

  private emit(e: GameEvent) {
    this.events.push(e)
  }

  private kind(id: number) {
    return this.s.tiles[id]
  }

  private removeFromRack(seat: Seat, ids: number[]) {
    const rack = this.s.racks[seat]
    for (const id of ids) {
      const i = rack.indexOf(id)
      if (i < 0) throw new RuleError('That tile is not on your rack.')
      rack.splice(i, 1)
    }
  }

  private requireOwnTiles(seat: Seat, ids: number[]) {
    if (new Set(ids).size !== ids.length) throw new RuleError('Choose each tile only once.')
    for (const id of ids) if (!this.s.racks[seat].includes(id)) throw new RuleError('That tile is not on your rack.')
  }

  private requireCharleston(...steps: CharlestonStep[]): CharlestonState {
    const c = this.s.charleston
    if (this.s.phase !== 'charleston' || !c || !steps.includes(c.step))
      throw new RuleError('That is not part of this step of the Charleston.')
    return c
  }

  private requireTurn(seat: Seat, stage: 'pick' | 'discard') {
    const t = this.s.turn
    if (this.s.phase !== 'play' || !t || t.seat !== seat || t.stage !== stage)
      throw new RuleError(stage === 'pick' ? 'It is not your turn to pick.' : 'It is not your turn.')
    return t
  }

  // ---- Charleston ----

  private charlestonPass(seat: Seat, tiles: number[], blind: number) {
    const c = this.requireCharleston(...PASS_STEPS)
    if (c.submissions[seat]) throw new RuleError('You already passed.')
    if (!Number.isInteger(blind) || blind < 0 || blind > 3) throw new RuleError('A blind pass is 1 to 3 tiles.')
    if (blind > 0 && !BLIND_STEPS.has(c.step))
      throw new RuleError('Blind passes are only allowed on the last pass of a Charleston.')
    if (tiles.length + blind !== 3) throw new RuleError('Pass exactly 3 tiles.')
    this.requireOwnTiles(seat, tiles)
    if (tiles.some((id) => this.kind(id) === 'J')) throw new RuleError('Jokers can never be passed.')
    c.submissions[seat] = { tiles, blind }
    if (c.submissions.every(Boolean)) this.resolvePass(c)
  }

  private resolvePass(c: CharlestonState) {
    const step = c.step
    const subs = c.submissions as PassSubmission[]
    for (const seat of SEATS) this.removeFromRack(seat, subs[seat].tiles)
    // Tiles travel to the target; a blind passer forwards the first tiles that reach them, unseen.
    const forwardsLeft = subs.map((x) => x.blind)
    const kept: number[][] = [[], [], [], []]
    const queue: { tile: number; to: Seat }[] = []
    for (const seat of SEATS) for (const tile of subs[seat].tiles) queue.push({ tile, to: passTarget(step, seat) })
    while (queue.length) {
      const { tile, to } = queue.shift()!
      if (forwardsLeft[to] > 0) {
        forwardsLeft[to]--
        queue.push({ tile, to: passTarget(step, to) })
      } else kept[to].push(tile)
    }
    this.emit({ type: 'charlestonPassed', step })
    for (const seat of SEATS) {
      this.s.racks[seat].push(...kept[seat])
      this.emit({ type: 'received', seat, tiles: kept[seat], step, to: [seat] })
    }
    let next = NEXT_STEP[step]
    if (step === 'first-left') next = this.s.config.secondCharleston ? 'vote' : 'courtesy-offer'
    this.goTo(next!)
  }

  private goTo(step: CharlestonStep) {
    this.s.charleston = freshCharleston(step, this.s.charleston!)
    this.emit({ type: 'charlestonStep', step })
  }

  private vote(seat: Seat, stop: boolean) {
    const c = this.requireCharleston('vote')
    c.votes[seat] = stop
    if (c.votes.every((v) => v !== null)) {
      if (c.votes.some((v) => v)) {
        this.emit({ type: 'secondCharlestonStopped' })
        this.goTo('courtesy-offer')
      } else this.goTo('second-left')
    }
  }

  private courtesyOffer(seat: Seat, count: number) {
    const c = this.requireCharleston('courtesy-offer')
    if (!Number.isInteger(count) || count < 0 || count > 3) throw new RuleError('A courtesy pass is 0 to 3 tiles.')
    c.courtesyOffers[seat] = count
    if (c.courtesyOffers.every((v) => v !== null)) {
      const offers = c.courtesyOffers as number[]
      c.courtesyAgreed = SEATS.map((seat) => Math.min(offers[seat], offers[acrossFrom(seat)]))
      if (c.courtesyAgreed.every((n) => n === 0)) return this.startPlay()
      this.goTo('courtesy-pass')
      const next = this.s.charleston!
      for (const seat of SEATS) if (next.courtesyAgreed[seat] === 0) next.submissions[seat] = { tiles: [], blind: 0 }
    }
  }

  private courtesyPass(seat: Seat, tiles: number[]) {
    const c = this.requireCharleston('courtesy-pass')
    if (c.submissions[seat]) throw new RuleError('You already passed.')
    if (tiles.length !== c.courtesyAgreed[seat]) throw new RuleError(`Pass exactly ${c.courtesyAgreed[seat]} tiles.`)
    this.requireOwnTiles(seat, tiles)
    if (tiles.some((id) => this.kind(id) === 'J')) throw new RuleError('Jokers can never be passed.')
    c.submissions[seat] = { tiles, blind: 0 }
    if (!c.submissions.every(Boolean)) return
    const subs = c.submissions as PassSubmission[]
    for (const seat of SEATS) this.removeFromRack(seat, subs[seat].tiles)
    this.emit({ type: 'charlestonPassed', step: 'courtesy-pass' })
    for (const seat of SEATS) {
      const incoming = subs[acrossFrom(seat)].tiles
      this.s.racks[seat].push(...incoming)
      this.emit({ type: 'received', seat, tiles: incoming, step: 'courtesy-pass', to: [seat] })
    }
    this.startPlay()
  }

  private startPlay() {
    const s = this.s
    s.phase = 'play'
    s.charleston = null
    s.turn = { seat: s.config.east, stage: 'discard', source: 'deal', exchanged: false, swapped: false }
    this.emit({ type: 'playStarted', east: s.config.east })
  }

  // ---- play ----

  private aliveAfter(from: Seat): Seat | null {
    return seatsAfter(from).find((seat) => !this.s.dead[seat]) ?? null
  }

  /** Moves play to the next living player after `from`, or ends the game if the wall is empty. */
  private advance(from: Seat) {
    const s = this.s
    s.calls = null
    const next = this.aliveAfter(from)
    if (next === null) return this.endNoWinner('dead')
    if (s.wall.length === 0) return this.endNoWinner('wall')
    s.turn = { seat: next, stage: 'pick', source: 'wall', exchanged: false, swapped: false }
  }

  private pick(seat: Seat) {
    const t = this.requireTurn(seat, 'pick')
    const s = this.s
    if (s.wall.length === 0) return this.endNoWinner('wall')
    const tile = s.wall.shift()!
    s.racks[seat].push(tile)
    t.stage = 'discard'
    t.source = 'wall'
    this.emit({ type: 'picked', seat })
    this.emit({ type: 'drew', seat, tile, to: [seat] })
  }

  private discard(seat: Seat, tile: number) {
    this.requireTurn(seat, 'discard')
    const s = this.s
    this.removeFromRack(seat, [tile])
    s.discards.push({ tile, seat })
    s.turnCount++
    s.turn = null
    this.emit({ type: 'discarded', seat, tile })
    // A discarded joker is dead: no one can call it. So is a discarded blank.
    const waiting = this.kind(tile) === JOKER || this.kind(tile) === BLANK ? [] : seatsAfter(seat).filter((x) => !s.dead[x])
    if (waiting.length === 0) return this.advance(seat)
    s.calls = { discard: { tile, seat }, waiting, claims: [] }
  }

  private requireWaiting(seat: Seat) {
    const w = this.s.calls
    if (this.s.phase !== 'play' || !w || !w.waiting.includes(seat)) throw new RuleError('There is no discard for you to call.')
    return w
  }

  private call(seat: Seat, claim: 'mahjongg' | 'expose', tiles: number[]) {
    const w = this.requireWaiting(seat)
    if (claim === 'expose') {
      const kind = this.kind(w.discard.tile)
      this.requireOwnTiles(seat, tiles)
      if (tiles.some((id) => this.kind(id) !== kind && this.kind(id) !== 'J'))
        throw new RuleError('An exposure is identical tiles (jokers may fill in).')
      if (tiles.length + 1 < 3 || tiles.length + 1 > 6)
        throw new RuleError('You can only call a discard to make a pung, kong, quint or sextet, or to win.')
      if (hotWallNow(this.s)) throw new RuleError('Hot wall: in the last wall, a discard can only be called for Mah Jongg.')
    }
    w.waiting = w.waiting.filter((x) => x !== seat)
    w.claims.push({ seat, claim, tiles: claim === 'expose' ? tiles : [] })
    if (w.waiting.length === 0) this.resolveCalls()
  }

  private decline(seat: Seat) {
    const w = this.requireWaiting(seat)
    w.waiting = w.waiting.filter((x) => x !== seat)
    if (w.waiting.length === 0) this.resolveCalls()
  }

  private resolveCalls() {
    const s = this.s
    const { discard, claims } = s.calls!
    s.calls = null
    const nearest = (a: { seat: Seat }, b: { seat: Seat }) =>
      turnDistance(discard.seat, a.seat) - turnDistance(discard.seat, b.seat)

    // Mah Jongg beats an exposure; between equal claims, the player next in turn wins.
    for (const c of claims.filter((x) => x.claim === 'mahjongg').sort(nearest)) {
      if (s.dead[c.seat]) continue
      const hand = bestWin(this.card, ruleSet(s.config.ruleSet), rackCounts(s, c.seat, [discard.tile]), exposureShapes(s, c.seat))
      if (hand) {
        this.takeDiscard(discard.tile)
        s.racks[c.seat].push(discard.tile)
        this.emit({ type: 'called', seat: c.seat, claim: 'mahjongg', tile: discard.tile })
        return this.endWithWin(c.seat, hand, 'discard', discard.seat)
      }
      this.emit({ type: 'mahjonggInError', seat: c.seat })
      if (this.markDead(c.seat, 'Declared Mah Jongg in error.', null)) return
    }

    const expose = claims.filter((x) => x.claim === 'expose' && !s.dead[x.seat]).sort(nearest)[0]
    if (expose) {
      this.takeDiscard(discard.tile)
      this.removeFromRack(expose.seat, expose.tiles)
      s.exposures[expose.seat].push({
        kind: this.kind(discard.tile),
        tiles: [discard.tile, ...expose.tiles],
        calledTile: discard.tile,
        calledFrom: discard.seat,
      })
      this.emit({ type: 'called', seat: expose.seat, claim: 'expose', tile: discard.tile })
      this.emit({ type: 'exposed', seat: expose.seat, exposure: s.exposures[expose.seat].length - 1 })
      s.turn = {
        seat: expose.seat,
        stage: 'discard',
        source: 'call',
        calledFrom: discard.seat,
        exchanged: false,
        swapped: false,
      }
      return
    }
    this.advance(discard.seat)
  }

  private takeDiscard(tile: number) {
    const last = this.s.discards[this.s.discards.length - 1]
    if (!last || last.tile !== tile) throw new Error('Only the latest discard can be called.')
    this.s.discards.pop()
  }

  private exchangeJoker(seat: Seat, tile: number, target: Seat, exposureIndex: number) {
    const t = this.requireTurn(seat, 'discard')
    const s = this.s
    if (t.source === 'deal') throw new RuleError('Exchange jokers after you pick or call a tile.')
    this.requireOwnTiles(seat, [tile])
    const kind = this.kind(tile)
    if (kind === 'J') throw new RuleError('Exchange a real tile for a joker, not a joker.')
    const exposure = s.exposures[target]?.[exposureIndex]
    if (!exposure || exposure.kind !== kind) throw new RuleError('Your tile has to match that exposure.')
    const j = exposure.tiles.findIndex((id) => this.kind(id) === 'J')
    if (j < 0) throw new RuleError('That exposure has no joker.')
    const joker = exposure.tiles[j]
    exposure.tiles[j] = tile
    this.removeFromRack(seat, [tile])
    s.racks[seat].push(joker)
    t.exchanged = true
    this.emit({ type: 'jokerExchanged', seat, target, exposure: exposureIndex, tile })
  }

  private swapBlank(seat: Seat, blank: number, take: number) {
    const s = this.s
    this.requireTurn(seat, 'discard')
    this.requireOwnTiles(seat, [blank])
    if (this.kind(blank) !== BLANK) throw new RuleError('Only a blank can be swapped into the discards.')
    const index = s.discards.findIndex((d) => d.tile === take)
    const why = blankSwapBlock(s, seat, index)
    if (why) throw new RuleError(why)
    // The blank goes where the tile was, quietly; the tile joins the swapper's rack.
    this.removeFromRack(seat, [blank])
    s.racks[seat].push(take)
    s.discards[index] = { tile: blank, seat: s.discards[index].seat }
    s.turn!.exchanged = true
    this.emit({ type: 'blankSwapped', seat, index })
    this.emit({ type: 'blankTaken', seat, blank, tile: take, to: [seat] })
  }

  private declareMahjongg(seat: Seat) {
    const s = this.s
    const rules = ruleSet(s.config.ruleSet)
    if (s.phase === 'charleston') {
      // A Heavenly Hand: East holds Mah Jongg before the Charleston starts.
      const c = s.charleston!
      if (seat !== s.config.east || c.step !== 'first-right' || c.submissions.some(Boolean))
        throw new RuleError('You can only declare Mah Jongg on your turn.')
      const hand = bestWin(this.card, rules, rackCounts(s, seat), [])
      if (!hand) throw new RuleError('That is not Mah Jongg yet.')
      return this.endWithWin(seat, hand, 'heavenly')
    }
    const t = this.requireTurn(seat, 'discard')
    const hand = bestWin(this.card, rules, rackCounts(s, seat), exposureShapes(s, seat))
    if (!hand) {
      // The hand is dead; markDead moves play on to the next player.
      this.emit({ type: 'mahjonggInError', seat })
      this.markDead(seat, 'Declared Mah Jongg in error.', null)
      return
    }
    // A joker exchange (or blank swap) that completes the hand is paid as self-picked, like a wall pick.
    if (t.source === 'call' && !t.exchanged) return this.endWithWin(seat, hand, 'discard', t.calledFrom)
    return this.endWithWin(seat, hand, 'self')
  }

  private callDead(seat: Seat, target: Seat) {
    const s = this.s
    if (s.phase !== 'play') throw new RuleError('Hands can only be called dead during play.')
    if (seat === target) throw new RuleError('You cannot call your own hand dead.')
    if (s.dead[target]) throw new RuleError('That hand is already dead.')
    const reason = deadReason(s, this.card, target)
    if (!reason) throw new RuleError('That hand can still win.')
    this.markDead(target, reason, seat)
  }

  /** Marks a hand dead. Returns true if that ended the game. */
  private markDead(seat: Seat, reason: string, by: Seat | null): boolean {
    const s = this.s
    s.dead[seat] = reason
    this.emit({ type: 'deadHand', seat, by, reason })
    if (s.dead.filter(Boolean).length >= 3) {
      this.endNoWinner('dead')
      return true
    }
    if (s.turn?.seat === seat) this.advance(seat)
    if (s.calls?.waiting.includes(seat)) {
      s.calls.waiting = s.calls.waiting.filter((x) => x !== seat)
      s.calls.claims = s.calls.claims.filter((c) => c.seat !== seat)
      if (s.calls.waiting.length === 0) this.resolveCalls()
    }
    return s.phase === 'ended'
  }

  private cheatSwap(seat: Seat, give?: number) {
    const s = this.s
    if (!s.config.players[seat].cheats) throw new RuleError('Only Web does that.')
    const t = this.requireTurn(seat, 'discard')
    if (t.source !== 'wall' || t.swapped) throw new RuleError('Not now.')
    const victims = seatsAfter(seat).filter((v) => !s.dead[v] && s.racks[v].length > 0)
    if (victims.length === 0) throw new RuleError('No one to swap with.')
    const holder = { rng: s.rng }
    const victim = victims[nextInt(holder, victims.length)]
    const lost = s.racks[victim][nextInt(holder, s.racks[victim].length)]
    if (give !== undefined && !s.racks[seat].includes(give)) throw new RuleError('That tile is not on your rack.')
    const gained = give ?? s.racks[seat][nextInt(holder, s.racks[seat].length)]
    s.rng = holder.rng
    this.removeFromRack(victim, [lost])
    this.removeFromRack(seat, [gained])
    s.racks[victim].push(gained)
    s.racks[seat].push(lost)
    t.swapped = true
    this.emit({ type: 'swapped', by: seat, victim })
    // From the victim's side: they lost `lost` and gained `gained`.
    this.emit({ type: 'swapDetail', by: seat, victim, lost, gained, to: [seat, victim] })
  }

  // ---- endings ----

  private endWithWin(winner: Seat, hand: ConcreteHand, how: WinHow, discarder?: Seat) {
    const s = this.s
    const tiles = [...s.racks[winner], ...s.exposures[winner].flatMap((e) => e.tiles)]
    const jokerless = !tiles.some((id) => this.kind(id) === 'J')
    const exposureCount = s.exposures[winner].length
    const rules = ruleSet(s.config.ruleSet)
    const ctx = { hand, winner, how, discarder, exposureCount, jokerless }
    s.result = {
      winner,
      handId: hand.id,
      section: hand.section,
      line: hand.line,
      value: hand.value,
      how,
      discarder,
      jokerless,
      exposureCount,
      payments: payments(rules, ctx),
      points: winPoints(rules, ctx),
      winningTiles: tiles.map((id) => this.kind(id)),
    }
    this.finish()
  }

  private endNoWinner(reason: 'wall' | 'dead') {
    // Points scoring gives every live hand a flat score for a wall game; dead hands ending it score nothing.
    const points = reason === 'wall' ? wallGamePoints(ruleSet(this.s.config.ruleSet), this.s.dead) : [0, 0, 0, 0]
    this.s.result = { winner: null, reason, payments: [0, 0, 0, 0], points }
    this.finish()
  }

  private finish() {
    const s = this.s
    s.phase = 'ended'
    s.turn = null
    s.calls = null
    s.charleston = null
    this.emit({ type: 'ended', result: s.result! })
  }
}
