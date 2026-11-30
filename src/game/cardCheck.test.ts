import { describe, expect, it } from 'vitest'
import { loadCard, type Card } from '../engine/card/expand'
import { analyze } from '../engine/card/match'
import { apply, newGame } from '../engine/game/engine'
import { fixtureCard as card, playState, testConfig, tileOn } from '../engine/game/fixtures'
import { finishGame } from '../engine/game/simulate'
import type { GameState } from '../engine/game/types'
import { viewFor } from '../engine/game/view'
import type { Seat } from '../engine/seats'
import { kindIndex } from '../engine/tiles'
import { basicDecide } from '../opponents/basic'
import { callOptions, leavesNoHand } from './callOptions'
import {
  blockedReason,
  checkCard,
  checkVariant,
  choiceTags,
  differenceOf,
  flaggedLines,
  groupLabel,
  knowledgeOf,
  planHand,
  sameHandAlternative,
  versionsOf,
  type VariantCheck,
} from './cardCheck'
import { blankSwapHint, blankSwapPick, callHint, closestHands, coachRead, jokerHint } from './coach'
import { standIn } from './skipAhead'
import { isPaused, tableSpeed } from './table'
import { DEFAULT_SETTINGS } from './settings'

/** Moves tiles of a kind from the wall to the discards, as if another player had thrown them. */
function discard(s: GameState, kind: string, n: number) {
  const ids = s.wall.filter((id) => s.tiles[id] === kind).slice(0, n)
  if (ids.length < n) throw new Error(`Only ${ids.length} ${kind} in the wall`)
  s.wall = s.wall.filter((id) => !ids.includes(id))
  for (const tile of ids) s.discards.push({ tile, seat: 2 })
}

/** Gives a seat an exposure made from wall tiles (`jokers` of them jokers). */
function expose(s: GameState, seat: Seat, kind: string, size: number, jokers = 0) {
  const naturals = s.wall.filter((id) => s.tiles[id] === kind).slice(0, size - jokers)
  const js = s.wall.filter((id) => s.tiles[id] === 'J').slice(0, jokers)
  const tiles = [...naturals, ...js]
  s.wall = s.wall.filter((id) => !tiles.includes(id))
  s.exposures[seat].push({ kind, tiles, calledTile: naturals[0], calledFrom: ((seat + 1) % 4) as Seat })
}

const check = (checks: VariantCheck[], section: string, line = 1, variant = 0) =>
  checks.find((c) => c.line.section === section && c.line.line === line && c.variant === variant)!

const knows = (s: GameState, seat: Seat = 0) => knowledgeOf(viewFor(s, seat))

describe('impossible lines', () => {
  it('grays a line once every tile it needs as a single is gone, and keeps one a version can still make', () => {
    const s = playState([['b1'], [], [], []], { turn: 1 })
    discard(s, 'DW', 4)
    const checks = checkCard(card, knows(s))
    // "2026" needs a Soap (the 0) in every version.
    expect(check(checks, 'Year').blocked).toBe('all four Soaps are gone')
    expect(check(checks, 'Year').away).toBe(Infinity)
    // Winds needs a pair of one dragon; Red and Green are still there.
    expect(check(checks, 'Winds').blocked).toBeNull()
    expect(check(checks, 'Winds').away).toBeLessThan(Infinity)
  })

  it('names every tile when each version needs a different one', () => {
    const s = playState([['b1'], [], [], []], { turn: 1 })
    for (const kind of ['DR', 'DG', 'DW']) discard(s, kind, 3)
    // Runs #3 ends in a pair of another suit's dragon: one of each is left, and a pair needs two.
    expect(check(checkCard(card, knows(s)), 'Runs', 3).blocked).toBe('the Red Dragons, Green Dragons and Soaps it needs are gone')
  })

  it('says how many are left when a pair has only one tile left', () => {
    const winds: Card = loadCard({
      id: 't',
      name: 'T',
      year: 2026,
      publisher: 'Tests',
      ruleSet: 'big-card',
      sections: [{ name: 'Winds', lines: [{ line: 1, value: 25, variants: [{ groups: ['NN', 'EEEE', 'WWWW', 'SSSS'] }] }] }],
    })
    const s = playState([['b1'], [], [], []], { turn: 1 })
    discard(s, 'N', 3)
    expect(blockedReason(versionsOf(winds, 'Winds', 1, 0), knows(s))).toBe('only 1 North left, and it needs 2')
  })

  it('grays concealed lines and lines your exposures do not fit', () => {
    const s = playState([['b1'], [], [], []], { turn: 1 })
    expose(s, 0, 'N', 3)
    const checks = checkCard(card, knows(s))
    expect(check(checks, 'Pairs').blocked).toBe("it's concealed, and you've exposed tiles")
    expect(check(checks, 'Runs', 1).blocked).toBe("your exposures don't fit it")
    expect(check(checks, 'Winds').blocked).toBeNull()
  })

  it('counts dead jokers: a pung whose tiles are all gone needs three jokers', () => {
    const s = playState([['b1'], [], [], []], { turn: 1 })
    discard(s, 'N', 4)
    discard(s, 'J', 6)
    expect(check(checkCard(card, knows(s)), 'Winds').blocked).toBe('not enough jokers left for its groups')
  })

  it('never lets the coach aim at a line the drawer grays out', () => {
    const s = playState([['N', 'N', 'E', 'b1', 'b2', 'J'], [], [], []], { turn: 1 })
    expose(s, 0, 'S', 3)
    discard(s, 'DW', 4)
    const blocked = new Set(checkCard(card, knows(s)).filter((c) => c.blocked).map((c) => `${c.line.section}#${c.line.line}`))
    expect(blocked.size).toBeGreaterThan(0)
    for (const c of closestHands(card, viewFor(s, 0), 10)) expect(blocked.has(`${c.hand.section}#${c.hand.line}`)).toBe(false)
  })
})

describe('your tiles on each line', () => {
  it('lights the tiles you hold, a joker included, and dims the rest', () => {
    const s = playState([['N', 'N', 'J', 'E'], [], [], []], { turn: 1 })
    const winds = check(checkCard(card, knows(s)), 'Winds')
    expect(winds.lit!.slice(0, 4)).toEqual([
      [true, true, true],
      [true, false, false],
      [false, false, false],
      [false, false, false],
    ])
  })

  it('counts what you hold and need exactly as the tiles-away analysis does', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = newGame(testConfig({ seed }))
      const k = knows(s)
      for (const c of checkCard(card, k)) {
        if (!c.plan) continue
        expect(c.plan.need, `${c.line.section} #${c.line.line}, seed ${seed}`).toBe(c.away)
        expect(c.plan.need).toBe(analyze(c.best!, k.rack, k.shapes, k.unseen).away)
        expect(c.plan.have + c.plan.need).toBe(14)
      }
    }
  })
})

describe('slot labels', () => {
  const plan = (rack: string[], section: string, line = 1, exposures: [string, number, number][] = []) => {
    const s = playState([rack, [], [], []], { turn: 1 })
    for (const [kind, size, jokers] of exposures) expose(s, 0, kind, size, jokers)
    return checkVariant(card, card.lines.find((l) => l.section === section && l.line === line)!, 0, knows(s)).plan!
  }

  it('names singles and pairs exactly', () => {
    expect(plan(['b1'], 'Pairs').groups.map((g) => g.label)).toEqual(['1 Bam', '2 Bam', '3 Bam', '4 Bam', '5 Bam', '6 Bam', '7 Bam'])
  })

  it('allows a joker in groups of three or more', () => {
    expect(plan(['N'], 'Winds').groups.map((g) => g.label).slice(0, 4)).toEqual(['North or joker', 'East or joker', 'West or joker', 'South or joker'])
  })

  it('takes any flower', () => {
    expect(plan(['b1'], 'Runs', 1).groups[0].label).toBe('any Flower')
    expect(plan(['b2'], 'Like').groups[3].label).toBe('any Flower or joker')
    expect(groupLabel([{ kind: kindIndex('F'), count: 2, jokers: false }], ['F'])).toBe('any Flower')
    expect(groupLabel([{ kind: kindIndex('d2'), count: 3, jokers: true }], ['d2'])).toBe('2 Dot or joker')
    expect(groupLabel([{ kind: kindIndex('d2'), count: 2, jokers: false }], ['d2'])).toBe('2 Dot')
  })

  it('lists the exact tiles a mixed group like 2026 still needs', () => {
    const year = plan(['b2', 'DW', 'c2'], 'Year')
    expect(year.groups[0].label).toBe('2 Bam, 6 Bam')
    expect(year.groups[0].slots.map((x) => x.state)).toEqual(['held', 'held', 'need', 'need'])
  })

  it('leaves a complete group without a label', () => {
    expect(plan(['N', 'N', 'N'], 'Winds').groups[0].label).toBeNull()
  })

  it('marks a group your exposure made, joker and all', () => {
    const g = plan(['E'], 'Winds', 1, [['N', 3, 1]]).groups[0]
    expect(g.exposed).toBe(true)
    expect(g.label).toBeNull()
    expect(g.slots.map((x) => [x.state, x.shows])).toEqual([
      ['exposed', 'N'],
      ['exposed', 'N'],
      ['exposed', 'J'],
    ])
  })

  it('puts jokers in the groups that allow them, never in a pair', () => {
    const k = knows(playState([['J', 'J'], [], [], []], { turn: 1 }))
    const p = planHand(card, check(checkCard(card, k), 'Winds').best!, k.rack, [])
    const pair = p.groups[4]
    expect(pair.slots.every((x) => x.state === 'need')).toBe(true)
    expect(p.groups.slice(0, 4).flatMap((g) => g.slots).filter((x) => x.state === 'joker')).toHaveLength(2)
  })
})

describe('open and locked choices', () => {
  it('tags the suit and the run as open, with the version shown', () => {
    const s = playState([['b1', 'b2', 'b3', 'F'], [], [], []], { turn: 1 })
    const k = knows(s)
    const best = check(checkCard(card, k), 'Runs', 1).best!
    expect(choiceTags(card, best, k)).toEqual([
      { text: 'any suit: showing Bams', locked: false },
      { text: 'any run: showing 1 to 4', locked: false },
    ])
  })

  it('locks the suit an exposure has fixed', () => {
    const s = playState([['b1', 'F'], [], [], []], { turn: 1 })
    expose(s, 0, 'b3', 3)
    const k = knows(s)
    const tags = choiceTags(card, check(checkCard(card, k), 'Runs', 1).best!, k)
    expect(tags[0]).toEqual({ text: 'Bams fixed by your exposure', locked: true })
    // A pung of 3s can still be the run's first, second or third group.
    expect(tags.find((t) => t.text.startsWith('any run'))).toBeTruthy()
  })

  it('locks a like number an exposure has fixed', () => {
    const s = playState([['F'], [], [], []], { turn: 1 })
    expose(s, 0, 'd5', 4)
    const k = knows(s)
    const tags = choiceTags(card, check(checkCard(card, k), 'Like').best!, k)
    expect(tags).toContainEqual({ text: '5s fixed by your exposure', locked: true })
  })

  it('tags a like number as open before anything is exposed', () => {
    const s = playState([['b7', 'c7', 'F'], [], [], []], { turn: 1 })
    const k = knows(s)
    expect(choiceTags(card, check(checkCard(card, k), 'Like').best!, k)).toContainEqual({ text: 'any number: showing 7s', locked: false })
  })
})

describe('close alternatives', () => {
  it('names the same hand another way, and how much further it is', () => {
    const s = playState([['b1', 'b2', 'b3', 'b4', 'F'], [], [], []], { turn: 1 })
    const k = knows(s)
    const c = check(checkCard(card, k), 'Runs', 1)
    expect(sameHandAlternative(card, c.best!, c.away, k)).toMatch(/^Same hand (in \w+|starting at \d): \d+ more away$/)
  })

  it('describes suits, numbers and runs', () => {
    const like = card.lines.find((l) => l.section === 'Like')!.variants[0]
    const runs = card.lines.find((l) => l.section === 'Runs')!.variants[0]
    const base = { suits: { a: 'bam' as const, b: 'crak' as const, c: 'dot' as const }, vars: { x: 5 }, shift: 0 }
    expect(differenceOf(like, base, { ...base, vars: { x: 7 } })).toBe('with 7s')
    expect(differenceOf(runs, { ...base, suits: { a: 'bam' } }, { ...base, suits: { a: 'crak' } })).toBe('in Craks')
    expect(differenceOf(runs, base, { ...base, shift: 3 })).toBe('starting at 4')
  })

  it('follows a picked line, naming the same hand another way', () => {
    const s = playState([['N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'W'], [], [], []], { turn: 1 })
    const view = viewFor(s, 0)
    const read = coachRead(card, knows(s), closestHands(card, view, 3), { section: 'Winds', line: 1, variant: 0 })!
    expect(read.picked).toBe(true)
    expect(read.plan.hand.section).toBe('Winds')
    // Winds has three versions (its dragon pair), so its alternative is the same hand.
    expect(read.alternative).toMatch(/^Same hand with (Red Dragons|Green Dragons|Soaps): just as close$/)
    expect(read.tags).toContainEqual({ text: expect.stringMatching(/^any dragon: showing (Red Dragons|Green Dragons|Soaps)$/), locked: false })
  })

  it('falls back to the next closest line when the hand has only one version', () => {
    const fixed: Card = loadCard({
      id: 't',
      name: 'T',
      year: 2026,
      publisher: 'Tests',
      ruleSet: 'big-card',
      sections: [
        {
          name: 'Winds',
          lines: [
            { line: 1, value: 25, variants: [{ groups: ['NN', 'EEEE', 'WWWW', 'SSSS'] }] },
            { line: 2, value: 25, variants: [{ groups: ['NNNN', 'EE', 'WWWW', 'SSSS'] }] },
          ],
        },
      ],
    })
    const s = playState([['N', 'N', 'E', 'E', 'E'], [], [], []], { turn: 1 })
    const view = viewFor(s, 0)
    const read = coachRead(fixed, knows(s), closestHands(fixed, view, 3), null)!
    expect(read.plan.hand.line).toBe(1)
    expect(read.alternative).toBe('Next closest: Winds #2, 10 away')
    expect(read.tags).toEqual([])
  })
})

describe('coach hints', () => {
  it('suggests a call that finishes a group of the target hand', () => {
    const t = playState([['S', 'b1'], ['S', 'S', 'N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'b9', 'DR', 'DR'], ['c1'], ['c2']], { turn: 0 })
    const after = apply(card, t, { type: 'discard', seat: 0, tile: tileOn(t, 0, 'S') }).state
    const view = viewFor(after, 1)
    const k = knowledgeOf(view)
    const read = coachRead(card, k, closestHands(card, view, 3), { section: 'Winds', line: 1, variant: 0 })!
    expect(callHint(read, k, 'S', callOptions(card, view))).toBe('Call that South to finish your pung')
  })

  it('calls out a winning discard', () => {
    const t = playState([['S', 'b1'], ['S', 'S', 'N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'W', 'DR', 'DR'], ['c1'], ['c2']], { turn: 0 })
    const after = apply(card, t, { type: 'discard', seat: 0, tile: tileOn(t, 0, 'S') }).state
    const view = viewFor(after, 1)
    const k = knowledgeOf(view)
    const read = coachRead(card, k, closestHands(card, view, 3), null)!
    expect(callHint(read, k, 'S', callOptions(card, view))).toBe('Call it: that South is Mah Jongg!')
  })

  it("suggests a joker swap that keeps you as close, naming whose joker it is", () => {
    const s = playState([['E', 'N', 'N', 'b1'], [], [], []], { turn: 0 })
    expose(s, 2, 'E', 3, 1)
    const k = knows(s)
    const read = coachRead(card, k, closestHands(card, viewFor(s, 0), 3), { section: 'Winds', line: 1, variant: 0 })!
    expect(jokerHint(read, k, [{ target: 2, kind: 'E' }], 0, () => 'Rhonda')).toBe("Swap your East for Rhonda's joker")
  })

  it('skips a joker swap that gives up a tile a pair needs', () => {
    const s = playState([['b1', 'N'], [], [], []], { turn: 0 })
    expose(s, 2, 'b1', 3, 1)
    const k = knows(s)
    const read = coachRead(card, k, closestHands(card, viewFor(s, 0), 3), { section: 'Pairs', line: 1, variant: 0 })!
    expect(jokerHint(read, k, [{ target: 2, kind: 'b1' }], 0, () => 'Rhonda')).toBeNull()
  })

  describe('blank swaps', () => {
    const winds13 = ['N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'W', 'S', 'S', 'DR', 'DR']
    /** Your turn with the Winds hand a South short and a blank; the discards hold `older`, then a just-thrown 9 Bam. */
    function withBlank(older: string[], blank = true) {
      const s = playState([[...winds13, blank ? 'X' : 'b1'], [], [], []], { turn: 0, config: { jokers: 10, blanks: 4 } })
      discard(s, older[0], 1)
      for (const kind of older.slice(1)) discard(s, kind, 1)
      discard(s, 'b9', 1)
      const view = viewFor(s, 0)
      return { s, view, read: coachRead(card, knowledgeOf(view), closestHands(card, view, 3), null)! }
    }

    it('suggests a discard the target hand needs', () => {
      const { view, read } = withBlank(['c4', 'J', 'S'])
      expect(blankSwapHint(card, view, read)).toBe('Swap a blank for the South in the discards')
      expect(blankSwapPick(view, read)).toEqual({ index: 2, kind: 'S' })
    })

    it('stays quiet with no blank, or nothing worth taking', () => {
      expect(blankSwapHint(card, withBlank(['S'], false).view, withBlank(['S'], false).read)).toBeNull()
      const { view, read } = withBlank(['c4', 'J'])
      expect(blankSwapHint(card, view, read)).toBeNull()
    })

    it('never points at the tile just thrown', () => {
      // The South is the newest discard: it's claimed by calling it, not with a blank.
      const s = playState([[...winds13, 'X'], [], [], []], { turn: 0, config: { jokers: 10, blanks: 4 } })
      discard(s, 'c4', 1)
      discard(s, 'S', 1)
      const view = viewFor(s, 0)
      const read = coachRead(card, knowledgeOf(view), closestHands(card, view, 3), null)!
      expect(blankSwapHint(card, view, read)).toBeNull()
    })
  })
})

describe('the call warning', () => {
  it('asks before a call that leaves no hand to make, and not before one that fits', () => {
    // With forgiving mode off, a kong of Souths is offered though it fits nothing on this card.
    let s = playState([['S', 'b1'], ['S', 'S', 'J', 'b2'], ['c1'], ['c2']], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    const view = viewFor(s, 1)
    const options = callOptions(card, view, false)
    const pung = options.find((o) => o.kind === 'expose' && o.size === 3)!
    const kong = options.find((o) => o.kind === 'expose' && o.size === 4)!
    expect(leavesNoHand(card, view, pung)).toBe(false)
    expect(leavesNoHand(card, view, kong)).toBe(true)
    // Forgiving mode never offers it at all.
    expect(callOptions(card, view, true).some((o) => o.kind === 'expose' && o.size === 4)).toBe(false)
  })
})

describe('skip to the result', () => {
  /** Plays a dealt game with the plain opponent until it's someone else's turn in play. */
  function midGame(seed: number): GameState {
    let s = newGame(testConfig({ seed }))
    for (let i = 0; i < 400; i++) {
      if (s.phase === 'play' && s.turnCount >= 12 && s.turn && s.turn.seat !== 0 && !s.calls) return s
      const seat = ([0, 1, 2, 3] as Seat[]).find((x) => basicDecide(card, viewFor(s, x)))
      if (seat === undefined) break
      s = apply(card, s, basicDecide(card, viewFor(s, seat))!).state
      if (s.phase === 'ended') s = newGame(testConfig({ seed: seed + 1000 + i }))
    }
    throw new Error('no mid-game state')
  }

  const allTiles = (s: GameState) =>
    [...s.racks.flat(), ...s.exposures.flat().flatMap((e) => e.tiles), ...s.discards.map((d) => d.tile), ...s.wall].sort((a, b) => a - b)

  it('finishes a game legally with your hand dead, every tile accounted for', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = midGame(seed)
      s.dead[0] = 'Declared Mah Jongg in error.'
      const { state } = finishGame(card, s, [standIn, basicDecide, basicDecide, basicDecide])
      expect(state.phase).toBe('ended')
      expect(state.result!.winner).not.toBe(0)
      expect(allTiles(state)).toEqual(allTiles(s))
      // Your rack never changed: a dead hand doesn't pick or discard.
      expect(state.racks[0]).toEqual(s.racks[0])
    }
  })

  it('finishes a game legally when your seat is still live, played by the stand-in', () => {
    for (let seed = 11; seed <= 16; seed++) {
      const s = midGame(seed)
      const { state } = finishGame(card, s, [standIn, basicDecide, basicDecide, basicDecide])
      expect(state.phase).toBe('ended')
      expect(allTiles(state)).toEqual(allTiles(s))
      // The stand-in never calls.
      expect(state.exposures[0].length).toBe(s.exposures[0].length)
    }
  })

  it('leaves the state it started from untouched', () => {
    const s = midGame(3)
    const before = structuredClone(s)
    finishGame(card, s, [standIn, basicDecide, basicDecide, basicDecide])
    expect(s).toEqual(before)
  })

  it('still ends the game at once when three hands are dead', () => {
    const s = playState([['b1'], [], [], []], { turn: 0 })
    s.dead[1] = 'Declared Mah Jongg in error.'
    s.dead[2] = 'Declared Mah Jongg in error.'
    expose(s, 3, 'N', 4)
    const { state, events } = apply(card, s, { type: 'callDead', seat: 0, target: 3 })
    expect(state.phase).toBe('ended')
    expect(state.result).toMatchObject({ winner: null, reason: 'dead', payments: [0, 0, 0, 0] })
    expect(events.map((e) => e.type)).toEqual(['deadHand', 'ended'])
  })
})

describe('checking an encoded card', () => {
  it('flags the lines its proof notes name, a bare number taking the section before it', () => {
    const noted = { ...card, file: { ...card.file, proofNotes: 'Check these first: Runs #2 and #3, Winds #1 (the pair), Like #9.' } }
    expect([...flaggedLines(noted)].sort()).toEqual(['Runs#2', 'Runs#3', 'Winds#1'])
    expect(flaggedLines(card).size).toBe(0)
  })
})

describe('holding play', () => {
  const calm = { overlay: null, deadNotice: null, confirmCall: null } as const
  it('holds while the card drawer, the pause menu, help or the rules are open, and for a dead-hand notice or a call to confirm', () => {
    for (const overlay of ['card', 'pause', 'help', 'rules'] as const) expect(isPaused({ ...calm, overlay })).toBe(true)
    expect(isPaused(calm)).toBe(false)
    expect(isPaused({ ...calm, overlay: 'sort' })).toBe(false)
    expect(isPaused({ ...calm, deadNotice: { reason: 'x', by: null } })).toBe(true)
    expect(isPaused({ ...calm, confirmCall: { kind: 'expose', size: 4, tiles: [], label: 'Kong' } })).toBe(true)
  })

  it('plays at the fastest stop while you watch the rest of a dead hand', () => {
    expect(tableSpeed({ watchFast: true, settings: { ...DEFAULT_SETTINGS, speed: 0 } })).toBe(4)
    expect(tableSpeed({ watchFast: false, settings: { ...DEFAULT_SETTINGS, speed: 1 } })).toBe(1)
  })
})
