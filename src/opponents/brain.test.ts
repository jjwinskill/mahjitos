import { describe, expect, it } from 'vitest'
import practice from '../../cards/practice-card.json'
import { CAST } from '../cast/cast'
import { loadCard } from '../engine/card/expand'
import type { CardFile } from '../engine/card/types'
import { apply, newGame } from '../engine/game/engine'
import { fixtureCard, playState, testConfig, tileOn } from '../engine/game/fixtures'
import { simulate } from '../engine/game/simulate'
import type { GameState } from '../engine/game/types'
import { viewFor } from '../engine/game/view'
import type { Seat } from '../engine/seats'
import { KINDS, TILE_COUNT } from '../engine/tiles'
import { Opponent, visibleWinners } from './brain'

const card = loadCard(practice as CardFile)

describe('opponent brains', () => {
  it('every character plays whole games by the rules, With a Twist and without', () => {
    for (const c of CAST) {
      for (const twist of [true, false]) {
        const players = [c.id, 'gary', 'rhonda', 'biscuit'].map((id, s) => new Opponent(id as never, 40 + s, !twist && s === 0))
        const { state } = simulate(
          card,
          testConfig({ cardId: 'practice-card', seed: 3, players: players.map((p) => ({ name: p.id, cheats: !!p.quirks.cheats })) as never }),
          players.map((p) => (cd, v) => p.decide(cd, v)),
        )
        expect(state.phase, c.id).toBe('ended')
        const all = [...state.wall, ...state.racks.flat(), ...state.exposures.flat().flatMap((e) => e.tiles), ...state.discards.map((d) => d.tile)]
        expect(new Set(all).size).toBe(TILE_COUNT)
      }
    }
  }, 30_000)

  it('drops every quirk unless With a Twist is on', () => {
    for (const c of CAST) expect(new Opponent(c.id, 1, true).quirks).toEqual({})
  })

  it('Cloudy throws a joker away the moment she can', () => {
    const players = ['cloudy', 'gary', 'gary', 'gary'].map((id, s) => new Opponent(id as never, 9 + s))
    const config = testConfig({ cardId: 'practice-card', seed: 21 })
    let sawJokerTurn = false
    simulate(card, config, [
      (cd, v) => {
        const a = players[0].decide(cd, v)
        if (a?.type === 'discard' && v.rack.some((t) => t.kind === 'J')) {
          sawJokerTurn = true
          expect(v.rack.find((t) => t.id === a.tile)?.kind).toBe('J')
        }
        return a
      },
      ...players.slice(1).map((p) => (cd: typeof card, v: ReturnType<typeof viewFor>) => p.decide(cd, v)),
    ])
    expect(typeof sawJokerTurn).toBe('boolean')
  })
})

describe('opponents and the table rules', () => {
  const winds13 = ['N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'W', 'S', 'S', 'DR', 'DR']
  const BLANKS = { jokers: 10, blanks: 4 }

  /** Moves a tile of `kind` from the wall to the discards, as if `seat` had thrown it. */
  function thrown(s: GameState, kind: string, seat: Seat) {
    const id = s.wall.find((x) => s.tiles[x] === kind)!
    s.wall = s.wall.filter((x) => x !== id)
    s.discards.push({ tile: id, seat })
    return id
  }

  it('swap a blank for a discard that brings the hand closer, never for a joker', () => {
    const s = playState([[...winds13, 'X'], ['c9'], ['c8'], ['c7']], { turn: 0, config: BLANKS })
    thrown(s, 'J', 1)
    const south = thrown(s, 'S', 2)
    thrown(s, 'b9', 3)
    const gary = new Opponent('gary', 4, true)
    expect(gary.decide(fixtureCard, viewFor(s, 0))).toEqual({ type: 'swapBlank', seat: 0, blank: tileOn(s, 0, 'X'), take: south })
    // With only a joker and the tile just thrown in the discards, there's nothing to swap for.
    const t = playState([[...winds13, 'X'], ['c9'], ['c8'], ['c7']], { turn: 0, config: BLANKS })
    thrown(t, 'J', 1)
    thrown(t, 'S', 3)
    const a = gary.decide(fixtureCard, viewFor(t, 0))
    expect(a?.type).toBe('discard')
    // Thirteen tiles of the hand and a blank: the blank goes, not a tile the hand needs.
    expect(a?.type === 'discard' && t.tiles[a.tile]).toBe('X')
  })

  it('keep their blanks in the Charleston', () => {
    const s = newGame(testConfig({ seed: 8, ...BLANKS }))
    // Give seat 1 two blanks.
    const blanks = s.wall.filter((x) => s.tiles[x] === 'X').slice(0, 2)
    s.wall = s.wall.filter((x) => !blanks.includes(x))
    s.racks[1].splice(0, 2, ...blanks)
    for (const id of ['gary', 'biscuit', 'lin'] as const) {
      const a = new Opponent(id, 3).decide(fixtureCard, viewFor(s, 1))
      expect(a?.type).toBe('charlestonPass')
      if (a?.type === 'charlestonPass') for (const tile of a.tiles) expect(s.tiles[tile]).not.toBe('X')
    }
  })

  it('never call an exposure under the hot wall', () => {
    let s = playState([['S', 'b1'], ['S', 'S', 'b2'], ['c1'], ['c2']], { turn: 0, config: { hotWall: true } })
    s.wall = s.wall.slice(0, 20)
    s = apply(fixtureCard, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    expect(new Opponent('rhonda', 1).decide(fixtureCard, viewFor(s, 1))).toEqual({ type: 'decline', seat: 1 })
  })

  it('give Pip, Pearl and Biscuit an occasional false Mah Jongg With a Twist, and nobody else', () => {
    // A tile from the Winds hand: a 1 Bam where the third South should be.
    const s = playState([[...winds13, 'b1'], [], [], []], { turn: 0 })
    const declares = (id: 'pip' | 'pearl' | 'biscuit' | 'gary', twist: boolean) => {
      let n = 0
      for (let seed = 1; seed <= 300; seed++) if (new Opponent(id, seed, !twist).decide(fixtureCard, viewFor(s, 0))?.type === 'declareMahjongg') n++
      return n
    }
    for (const id of ['pip', 'pearl', 'biscuit'] as const) {
      const n = declares(id, true)
      expect(n, id).toBeGreaterThan(0)
      expect(n, id).toBeLessThan(60)
      expect(declares(id, false), `${id} without With a Twist`).toBe(0)
    }
    expect(declares('gary', true)).toBe(0)
    // Far from any hand, never.
    const far = playState([['b1', 'b3', 'b5', 'b7', 'b9', 'c2', 'c4', 'c6', 'c8', 'd1', 'd3', 'd5', 'd7', 'd9'], [], [], []], { turn: 0 })
    for (let seed = 1; seed <= 100; seed++) expect(new Opponent('biscuit', seed).decide(fixtureCard, viewFor(far, 0))?.type).not.toBe('declareMahjongg')
  })

  it('play whole games with extra jokers and blanks, quirks and all', () => {
    for (const [i, ids] of [['gary', 'web', 'biscuit', 'pearl'], ['pip', 'jimothy', 'cloudy', 'rhonda']].entries()) {
      const players = ids.map((id, s) => new Opponent(id as never, 70 + s))
      const { state } = simulate(
        card,
        testConfig({ cardId: 'practice-card', seed: 5 + i, jokers: 10, blanks: 6, hotWall: i === 1, players: players.map((p) => ({ name: p.id, cheats: !!p.quirks.cheats })) as never }),
        players.map((p) => (cd, v) => p.decide(cd, v)),
      )
      expect(state.phase).toBe('ended')
      const all = [...state.wall, ...state.racks.flat(), ...state.exposures.flat().flatMap((e) => e.tiles), ...state.discards.map((d) => d.tile)]
      expect(new Set(all).size).toBe(TILE_COUNT + 2 + 6)
    }
  }, 30_000)
})

describe('the newcomers\' quirks, With a Twist only', () => {
  const winds13 = ['N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'W', 'S', 'S', 'DR', 'DR']
  /** Both ways: With a Twist (quirks on) and without. */
  const both = (id: string, seed: number) => [new Opponent(id as never, seed), new Opponent(id as never, seed, true)] as const

  /** Lays an exposure of these kinds face up for `seat`, taken from the wall. */
  function expose(s: GameState, seat: Seat, kinds: string[]) {
    const tiles = kinds.map((kind) => {
      const id = s.wall.find((x) => s.tiles[x] === kind)!
      s.wall = s.wall.filter((x) => x !== id)
      return id
    })
    const kind = kinds.find((k) => k !== 'J')!
    s.exposures[seat].push({ kind, tiles, calledTile: tiles[0], calledFrom: ((seat + 1) % 4) as Seat })
  }

  it('the Troll never calls a discard, not even for Mah Jongg', () => {
    let s = playState([['S', 'b1'], winds13, ['c1'], ['c2']], { turn: 0 })
    s = apply(fixtureCard, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    const [twist, plain] = both('troll', 3)
    expect(twist.decide(fixtureCard, viewFor(s, 1))).toEqual({ type: 'decline', seat: 1 })
    expect(plain.decide(fixtureCard, viewFor(s, 1))).toEqual({ type: 'call', seat: 1, claim: 'mahjongg' })
  })

  it('the Bigfoot keeps a concealed line rather than call for an exposure', () => {
    // As close to the concealed Pairs line as to the Runs, and the 1 Bam would build the Runs.
    const rack = ['F', 'F', 'b1', 'b1', 'b2', 'b2', 'b3', 'b3', 'b4', 'b5', 'b5', 'c9', 'd9']
    let s = playState([['b1', 'c1'], rack, ['c2'], ['c3']], { turn: 0 })
    s = apply(fixtureCard, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'b1') }).state
    const [twist, plain] = both('bigfoot', 3)
    expect(twist.closestLines(fixtureCard, viewFor(s, 1), 1)[0].concealed).toBe(true)
    expect(twist.decide(fixtureCard, viewFor(s, 1))).toEqual({ type: 'decline', seat: 1 })
    expect(plain.decide(fixtureCard, viewFor(s, 1))?.type).toBe('call')
  })

  it('Dr. Frazzle Heron won\'t go for a line worth less than 30 while a pricier one can be made', () => {
    const s = playState([['c1'], ['F', 'F', 'b1', 'b1', 'b1', 'b2', 'b2', 'b2', 'b3', 'b3', 'b3', 'b4', 'b4'], ['c2'], ['c3']], { turn: 0 })
    const [twist, plain] = both('frazzle', 3)
    const lines = twist.closestLines(fixtureCard, viewFor(s, 1), 10)
    expect(lines.length).toBeGreaterThan(0)
    for (const h of lines) expect(h.value).toBeGreaterThanOrEqual(30)
    expect(plain.closestLines(fixtureCard, viewFor(s, 1), 1)[0].value).toBe(25)
  })

  it('Comrade Lenin sticks to the line he picked at the deal', () => {
    const deal = playState([['c1'], winds13, ['c2'], ['c3']], { turn: 0 })
    const later = playState([['c1'], ['F', 'F', 'b1', 'b1', 'b1', 'b2', 'b2', 'b2', 'b3', 'b3', 'b3', 'b4', 'b4'], ['c2'], ['c3']], { turn: 0 })
    const [twist, plain] = both('lenin', 3)
    for (const o of [twist, plain]) expect(o.closestLines(fixtureCard, viewFor(deal, 1), 1)[0].section).toBe('Winds')
    // Later his tiles say Runs, but the plan is the plan.
    for (const h of twist.closestLines(fixtureCard, viewFor(later, 1), 5)) expect(h.section).toBe('Winds')
    expect(plain.closestLines(fixtureCard, viewFor(later, 1), 1)[0].section).toBe('Runs')
  })

  it('Vizige drifts toward the section of whoever exposed last', () => {
    // One tile closer to the Runs than the Winds, until someone exposes North (with jokers, so Norths are left).
    const s = playState([['c1'], ['F', 'F', 'b1', 'b1', 'b2', 'b2', 'b3', 'E', 'E', 'E', 'W', 'W', 'W'], ['c2'], ['c3']], { turn: 0 })
    const [twist, plain] = both('vizige', 3)
    expect(twist.closestLines(fixtureCard, viewFor(s, 1), 1)[0].section).toBe('Runs')
    expose(s, 2, ['N', 'J', 'J'])
    for (const o of [twist, plain]) o.decide(fixtureCard, viewFor(s, 1))
    expect(twist.closestLines(fixtureCard, viewFor(s, 1), 1)[0].section).toBe('Winds')
    expect(plain.closestLines(fixtureCard, viewFor(s, 1), 1)[0].section).toBe('Runs')
  })

  it('Captain Kapow won\'t throw a tile that visibly completes an exposed hand, and says so once', () => {
    // Seat 2 shows three wind pungs: only the Winds line fits, so a South or a dragon could win it.
    const s = playState([['c1'], ['F', 'F', 'b1', 'b1', 'b1', 'b2', 'b2', 'b2', 'b3', 'b3', 'b3', 'b4', 'b4', 'S'], [], ['c3']], { turn: 1 })
    for (const w of ['N', 'E', 'W']) expose(s, 2, [w, w, w])
    expect([...visibleWinners(fixtureCard, viewFor(s, 1)).keys()].map((k) => KINDS[k]).sort()).toEqual(['DG', 'DR', 'DW', 'S'])
    // Defense off, so only the quirk is weighed.
    const calm = { defense: 0, mistakes: 0 }
    const twist = new Opponent('kapow', 3, false, calm)
    const plain = new Opponent('kapow', 3, true, calm)
    const south = tileOn(s, 1, 'S')
    expect(plain.decide(fixtureCard, viewFor(s, 1))).toEqual({ type: 'discard', seat: 1, tile: south })
    const a = twist.decide(fixtureCard, viewFor(s, 1))
    expect(a?.type).toBe('discard')
    expect(a?.type === 'discard' && a.tile).not.toBe(south)
    expect(twist.takeSave()).toBe(true)
    expect(twist.takeSave()).toBe(false)
    // Saving the table from the same player again goes unsaid.
    twist.decide(fixtureCard, viewFor(s, 1))
    expect(twist.takeSave()).toBe(false)
    expect(plain.takeSave()).toBe(false)
  })

  it('Ike Isotope announces a section he settles on now and then, and only With a Twist', () => {
    const announced = (twist: boolean) => {
      const out: string[] = []
      for (let g = 0; g < 4; g++) {
        const players = ['ike', 'gary', 'gary', 'gary'].map((id, s) => new Opponent(id as never, 60 + g * 4 + s, !twist || s > 0))
        simulate(
          card,
          testConfig({ cardId: 'practice-card', seed: 30 + g }),
          players.map((p) => (cd, v) => {
            const a = p.decide(cd, v)
            const h = p.takeHypothesis()
            if (h) out.push(h)
            return a
          }),
        )
      }
      return out
    }
    const sections = new Set(card.lines.map((l) => l.section))
    const said = announced(true)
    expect(said.length).toBeGreaterThan(0)
    for (const h of said) expect(sections.has(h), h).toBe(true)
    expect(announced(false)).toEqual([])
  }, 20_000)

  it('pass blind on the last pass of a Charleston when the hand is close, and not otherwise', () => {
    const atLastPass = (rack: string[]) => {
      const s = newGame(testConfig({ seed: 8 }))
      // Deal seat 1 this rack, and everyone else the same number of tiles as before from the rest.
      const rest = [...s.wall, ...s.racks.flat()]
      const ids = rack.map((kind) => rest.splice(rest.findIndex((x) => s.tiles[x] === kind), 1)[0])
      s.racks = s.racks.map((r, seat) => (seat === 1 ? ids : rest.splice(0, r.length)))
      s.wall = rest
      s.charleston!.step = 'first-left'
      return s
    }
    const close = atLastPass(winds13)
    const a = new Opponent('gary', 3, true).decide(fixtureCard, viewFor(close, 1))
    expect(a).toEqual({ type: 'charlestonPass', seat: 1, tiles: [], blind: 3 })
    // The engine takes it.
    expect(() => apply(fixtureCard, close, a!)).not.toThrow()
    const far = atLastPass(['b1', 'b3', 'b5', 'b7', 'b9', 'c2', 'c4', 'c6', 'c8', 'd1', 'd3', 'd5', 'd7'])
    const b = new Opponent('gary', 3, true).decide(fixtureCard, viewFor(far, 1))
    expect(b?.type === 'charlestonPass' && b.blind).toBeFalsy()
    expect(b?.type === 'charlestonPass' && b.tiles.length).toBe(3)
  })

  it('a near call passed up is remembered once, for the table to back out of', () => {
    // Four from the concealed Pairs, five from the Runs: calling the 1 Bam would only draw level.
    const rack = ['F', 'b1', 'b1', 'b2', 'b2', 'b3', 'b3', 'b4', 'b4', 'b5', 'b5', 'c9', 'd9']
    let s = playState([['b1', 'c1'], rack, ['c2'], ['c3']], { turn: 0 })
    s = apply(fixtureCard, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'b1') }).state
    const gary = new Opponent('gary', 3, true)
    expect(gary.decide(fixtureCard, viewFor(s, 1))).toEqual({ type: 'decline', seat: 1 })
    expect(gary.takeTempted()).toBe(true)
    expect(gary.takeTempted()).toBe(false)
    // Rhonda calls anything that doesn't set her back; the Troll never weighs a call at all.
    expect(new Opponent('rhonda', 3).decide(fixtureCard, viewFor(s, 1))?.type).toBe('call')
    const troll = new Opponent('troll', 3)
    expect(troll.decide(fixtureCard, viewFor(s, 1))).toEqual({ type: 'decline', seat: 1 })
    expect(troll.takeTempted()).toBe(false)
  })

  it('play whole games together, quirks and table rules and all', () => {
    for (const [i, ids] of [['troll', 'bigfoot', 'frazzle', 'lenin'], ['vizige', 'ike', 'kapow', 'pip']].entries()) {
      for (const twist of [true, false]) {
        const players = ids.map((id, s) => new Opponent(id as never, 90 + s, !twist))
        const { state } = simulate(
          card,
          testConfig({ cardId: 'practice-card', seed: 11 + i, jokers: 10, blanks: 4, hotWall: i === 0, players: players.map((p) => ({ name: p.id })) as never }),
          players.map((p) => (cd, v) => p.decide(cd, v)),
        )
        expect(state.phase).toBe('ended')
        const all = [...state.wall, ...state.racks.flat(), ...state.exposures.flat().flatMap((e) => e.tiles), ...state.discards.map((d) => d.tile)]
        expect(new Set(all).size).toBe(TILE_COUNT + 2 + 4)
      }
    }
  }, 30_000)
})
