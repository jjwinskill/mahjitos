import { describe, expect, it } from 'vitest'
import { familyCardId, getCard } from '../cards/registry'
import { loadCard } from '../engine/card/expand'
import type { CardFile } from '../engine/card/types'
import { apply } from '../engine/game/engine'
import type { Action, GameState } from '../engine/game/types'
import { viewFor, type SeatView } from '../engine/game/view'
import type { Seat } from '../engine/seats'
import { suggestPass } from '../game/coach'
import { callOptions } from '../game/callOptions'
import { Opponent } from '../opponents/brain'
import practice from '../../cards/practice-card.json'
import { TILE_COUNT } from '../engine/tiles'
import { doText, familySteps, LESSONS, lesson, sayText, type Lesson } from './lessons'
import { rig } from './rig'
import { ScriptedOpponent } from './scripted'

const card = loadCard(practice as CardFile)
const TABLE: ['biscuit', 'gary', 'bubbles'] = ['biscuit', 'gary', 'bubbles']

function deal(l: Lesson): GameState {
  const g = l.game!
  return rig({
    ...g,
    config: {
      cardId: 'practice-card',
      ruleSet: 'big-card',
      east: g.east,
      players: [{ name: 'You' }, { name: 'Biscuit' }, { name: 'Gary' }, { name: 'Bubbles' }],
      secondCharleston: g.secondCharleston ?? true,
    },
  })
}

/** What a student does, given the table and the step Gary is on. Null: nothing to do right now. */
type Student = (v: SeatView, step: number) => Action | null

const tile = (v: SeatView, kind: string) => v.rack.find((t) => t.kind === kind)?.id

/** Does what Gary asks, the obvious way. */
const FOLLOWS_GARY: Record<string, Student> = {
  charleston: (v) => {
    const c = v.charleston
    if (!c) return null
    if (c.step === 'courtesy-offer') return c.myOffer === null ? { type: 'courtesyOffer', seat: 0, count: 0 } : null
    if (c.mine) return null
    const tiles = c.step === 'first-right' ? ['N', 'DR', 'b9'].map((k) => tile(v, k)!) : suggestPass(card, v, 3).tiles
    return { type: 'charlestonPass', seat: 0, tiles }
  },
  turns: (v, step) => {
    if (v.turn?.seat !== 0 || v.turn.stage !== 'discard') return null
    return { type: 'discard', seat: 0, tile: tile(v, step <= 2 ? 'W' : 'N')! }
  },
  calling: (v) => {
    if (v.calls?.waitingOnMe) {
      const pung = callOptions(card, v).find((o) => o.kind === 'expose')
      return pung?.kind === 'expose' ? { type: 'call', seat: 0, claim: 'expose', tiles: pung.tiles } : { type: 'decline', seat: 0 }
    }
    if (v.turn?.seat === 0 && v.turn.stage === 'discard') return { type: 'discard', seat: 0, tile: tile(v, 'N')! }
    return null
  },
  jokers: (v) => {
    if (v.turn?.seat !== 0 || v.turn.stage !== 'discard') return null
    const ex = v.exposures[1][0]
    if (ex?.tiles.some((t) => t.kind === 'J') && tile(v, 'S') !== undefined) return { type: 'exchangeJoker', seat: 0, tile: tile(v, 'S')!, target: 1, exposure: 0 }
    return { type: 'discard', seat: 0, tile: tile(v, 'N')! }
  },
  winning: (v) => {
    if (v.calls?.waitingOnMe) return callOptions(card, v).some((o) => o.kind === 'mahjongg') ? { type: 'call', seat: 0, claim: 'mahjongg' } : { type: 'decline', seat: 0 }
    return null
  },
}

/** Passes on every call and discards the first tile: the student who isn't listening. */
const DISTRACTED: Student = (v) => {
  if (v.calls?.waitingOnMe) return { type: 'decline', seat: 0 }
  if (v.turn?.seat === 0 && v.turn.stage === 'discard') return { type: 'discard', seat: 0, tile: v.rack.find((t) => t.kind === 'N')?.id ?? v.rack[0].id }
  return null
}

/**
 * Plays a lesson the way the table does: opponents move, the game picks for you, Next is pressed
 * as soon as a step doesn't wait, and a waiting step moves on when its check passes.
 */
function playLesson(l: Lesson, student: Student, maxMoves = 400) {
  let s = deal(l)
  const opps = TABLE.map((c, i) => new ScriptedOpponent(new Opponent(c, 11 + i, true), [...(l.script?.[(i + 1) as Seat] ?? [])]))
  let step = 0
  const missed: string[] = []
  const options: string[][] = []
  /** Calls offered after the last step that waits, while Gary wraps up (there should be none). */
  const late: string[][] = []
  let finishedAt = -1
  const act = (a: Action) => {
    s = apply(card, s, a).state
  }
  for (let n = 0; n < maxMoves; n++) {
    const v = viewFor(s, 0)
    while (step < l.steps.length) {
      const st = l.steps[step]
      if (st.until && !st.until({ view: v, events: [] })) break
      step++
    }
    const m = l.steps[step]?.missed?.(v)
    if (m) missed.push(m)
    if (m || s.phase === 'ended') break
    // Once every step is done, play on until it's your turn again (as if you lingered on Gary's last words).
    if (step >= l.steps.length) {
      if (finishedAt < 0) finishedAt = s.turnCount
      else if (s.turnCount > finishedAt && v.turn?.seat === 0 && v.turn.stage === 'discard') break
      if (v.calls?.waitingOnMe) {
        const offered = callOptions(card, v).map((o) => o.label)
        if (offered.length) late.push(offered)
        act({ type: 'decline', seat: 0 })
        continue
      }
      if (v.turn?.seat === 0 && v.turn.stage === 'pick') {
        act({ type: 'pick', seat: 0 })
        continue
      }
    }
    // Like the table: the game picks for you, and passes on calls with nothing worth calling.
    let mine: Action | null = null
    if (v.turn?.seat === 0 && v.turn.stage === 'pick') mine = { type: 'pick', seat: 0 }
    else if (v.calls?.waitingOnMe) {
      const offered = callOptions(card, v).map((o) => o.label)
      if (offered.length) {
        options.push(offered)
        mine = student(v, step)
      } else mine = { type: 'decline', seat: 0 }
    } else mine = student(v, step)
    if (mine) {
      act(mine)
      continue
    }
    let theirs: Action | null = null
    for (const seat of [1, 2, 3] as Seat[]) if ((theirs = opps[seat - 1].decide(card, viewFor(s, seat)))) break
    if (!theirs) break
    act(theirs)
  }
  return { state: s, view: viewFor(s, 0), step, missed, options, late }
}

describe('Happy Hour lessons', () => {
  for (const lesson of LESSONS.filter((l) => l.game)) {
    it(`${lesson.id}: deals a legal pre-arranged game`, () => {
      const g = lesson.game!
      const s = deal(lesson)
      const all = [...s.wall, ...s.racks.flat(), ...s.exposures.flat().flatMap((e) => e.tiles)]
      expect(new Set(all).size).toBe(TILE_COUNT)
      // Everyone holds 13 (with exposures counted), plus one for whoever is about to discard.
      s.racks.forEach((r, seat) => {
        const held = r.length + s.exposures[seat].reduce((n, e) => n + e.tiles.length, 0)
        const extra = (s.phase === 'charleston' && seat === g.east) || (s.turn?.seat === seat && s.turn.stage === 'discard') ? 1 : 0
        expect(held, `seat ${seat}`).toBe(13 + extra)
      })
      for (const [seat, kinds] of Object.entries(lesson.script ?? {}))
        for (const k of new Set(kinds!)) {
          const want = kinds!.filter((x) => x === k).length
          expect(s.racks[Number(seat)].filter((id) => s.tiles[id] === k).length, `seat ${seat} holds ${want} ${k}`).toBeGreaterThanOrEqual(want)
        }
    })

    it(`${lesson.id}: following Gary's instructions finishes every step`, () => {
      const run = playLesson(lesson, FOLLOWS_GARY[lesson.id])
      expect(run.missed).toEqual([])
      expect(run.step).toBe(lesson.steps.length)
    })

    it(`${lesson.id}: no call pops up while Gary wraps up`, () => {
      expect(playLesson(lesson, FOLLOWS_GARY[lesson.id]).late).toEqual([])
    })
  }

  it('every step that waits says what to do, and only those do', () => {
    for (const l of LESSONS)
      for (const [i, step] of l.steps.entries()) {
        expect(!!step.doThis, `${l.id} step ${i + 1}`).toBe(!!step.until)
        if (step.missed) expect(step.until, `${l.id} step ${i + 1}`).toBeDefined()
      }
  })

  it("keeps Gary's table lines short enough for his panel", () => {
    // The panel sits above the call prompt (see .gary in ui.css): three lines of Gary plus one
    // line of "what to do". Measured in Pixelify Sans, about 52 characters fit on a line.
    for (const l of LESSONS.filter((x) => x.game))
      for (const [i, step] of l.steps.entries()) {
        const say = sayText(step, null)
        expect(say.length, `${l.id} step ${i + 1}: ${say}`).toBeLessThanOrEqual(150)
        const todo = doText(step, null)
        if (todo) expect(todo.length, `${l.id} step ${i + 1}: ${todo}`).toBeLessThanOrEqual(55)
      }
  })

  it('points the card lesson at lines that exist on the Mahjitos Card', () => {
    for (const step of lesson('card').steps)
      if (step.focus) expect(card.lines.some((l) => l.section === step.focus!.section && (!step.focus!.line || l.line === step.focus!.line))).toBe(true)
  })

  it("tours every section of the family's card, and only real ones", () => {
    const steps = lesson('family').steps
    const toured = steps.flatMap((s) => (s.focus ? [s.focus.section] : []))
    expect(toured).toEqual(getCard(familyCardId()).file.sections.map((s) => s.name))
    // Without a family card, the tour falls back to the Mahjitos Card and says so.
    const fallback = familySteps('practice-card')
    expect(sayText(fallback[0], null)).toMatch(/No family card/)
    expect(fallback.filter((s) => s.focus).map((s) => s.focus!.section)).toEqual(card.file.sections.map((s) => s.name))
    const talk = Object.fromEntries(fallback.filter((s) => s.focus).map((s) => [s.focus!.section, sayText(s, null)]))
    expect(talk['2026']).toMatch(/Year hands/)
    expect(talk['2468']).toMatch(/Even numbers/)
    expect(talk['Like Numbers']).toMatch(/pick the number/)
  })

  it('the Charleston lesson asks for the courtesy tiles when a courtesy swap is agreed', () => {
    const l = lesson('charleston')
    let asked = 0
    const generous: Student = (v, step) => {
      const c = v.charleston
      if (c?.step === 'courtesy-offer') return c.myOffer === null ? { type: 'courtesyOffer', seat: 0, count: 3 } : null
      if (c?.step === 'courtesy-pass') {
        if (c.mine) return null
        expect(doText(l.steps[step], v)).toBe(`Choose ${c.agreed} tile${c.agreed === 1 ? '' : 's'} to swap. Then Pass.`)
        asked = c.agreed
        return { type: 'courtesyPass', seat: 0, tiles: suggestPass(card, v, c.agreed).tiles }
      }
      return FOLLOWS_GARY.charleston(v, step)
    }
    const run = playLesson(l, generous)
    expect(run.step).toBe(l.steps.length)
    // (With these seeds, the player across offers some tiles too, so the swap really happens.)
    expect(asked).toBeGreaterThan(0)
  })

  describe('the calling lesson', () => {
    it('offers exactly one call: the pung', () => {
      expect(playLesson(lesson('calling'), FOLLOWS_GARY.calling).options[0]).toEqual(['Pung'])
    })
    it('notices when you pass on the call', () => {
      expect(playLesson(lesson('calling'), DISTRACTED).missed[0]).toMatch(/Restart/)
    })
  })

  describe('the jokers lesson', () => {
    it('notices when you discard before taking the joker', () => {
      expect(playLesson(lesson('jokers'), DISTRACTED).missed[0]).toMatch(/Restart/)
    })
  })

  describe('the winning lesson', () => {
    it('notices when you pass on the winning tile', () => {
      expect(playLesson(lesson('winning'), DISTRACTED).missed[0]).toMatch(/Restart/)
    })

    it('offers Mah Jongg first, and notices when you call a group instead', () => {
      expect(playLesson(lesson('winning'), FOLLOWS_GARY.winning).options[0]).toEqual(['Mah Jongg!', 'Pung', 'Kong'])
      const grabsPung: Student = (v) => {
        const pung = v.calls?.waitingOnMe ? callOptions(card, v).find((o) => o.kind === 'expose') : undefined
        return pung?.kind === 'expose' ? { type: 'call', seat: 0, claim: 'expose', tiles: pung.tiles } : null
      }
      expect(playLesson(lesson('winning'), grabsPung).missed[0]).toMatch(/choose Mah Jongg/)
    })

    it("walks through the payout with the table's real numbers", () => {
      const l = lesson('winning')
      const { view } = playLesson(l, FOLLOWS_GARY.winning)
      // The card's values come from simulation and can change, so the numbers follow the card.
      const value = card.lines.find((x) => x.section === 'Consecutive Run' && x.line === 2)!.value
      const base = value + 10
      const each = base * 2
      expect(view.result?.payments).toEqual([4 * each, -each, -each, -2 * each])
      const said = l.steps.map((s) => sayText(s, view)).join(' ')
      expect(said).toContain(`Consecutive Run #2 is worth ${value} points`)
      expect(said).toContain(`add 10. That's ${base}`)
      expect(said).toContain(`it doubles: ${each}`)
      expect(said).toContain(`Bubbles threw your winning tile and pays double: ${2 * each}. Biscuit and I pay ${each} each. You collect ${4 * each}.`)
    })
  })

  describe('the turns lesson', () => {
    it('never interrupts with a call before calling is taught, and your first pick is the Three Crak', () => {
      const run = playLesson(lesson('turns'), FOLLOWS_GARY.turns)
      expect(run.options).toEqual([])
      expect(run.view.rack.filter((t) => t.kind === 'c3').length).toBe(3)
    })
  })
})
