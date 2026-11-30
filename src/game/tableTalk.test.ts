import { describe, expect, it } from 'vitest'
import { CAST, type CharacterId } from '../cast/cast'
import { CHATTER, OTHER_WINS_BY, PEARL_NAPS, WEB_WHISTLES } from '../cast/chatter'
import type { GameResult } from '../engine/game/types'
import { CHATTINESS } from './chatterPicker'
import {
  BEAT,
  TALK_GAP,
  TalkPacer,
  backOutLines,
  birdLines,
  callLines,
  endLines,
  falseMahJonggLines,
  hotTileLine,
  hypothesisLine,
  isHotTile,
  jokerGrabLines,
  moveLine,
  newGameTalk,
  resolveLine,
  sawPlayLines,
  triesOnLine,
  triesOnNow,
  type TalkLine,
  type TalkTable,
} from './tableTalk'

/** A small seeded random source (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const table = (seated: [CharacterId, CharacterId, CharacterId], seed = 1): TalkTable => ({ seated: [null, ...seated], rand: seeded(seed) })
const gang = (seed = 1) => table(['gary', 'kapow', 'troll'], seed)
const seatsOf = (lines: TalkLine[]) => lines.map((l) => l.seat)
const result = (r: Partial<GameResult>): GameResult => ({ winner: null, payments: [0, 0, 0, 0], ...r })

describe('table talk: the 1 Bam toast', () => {
  it('has the whole table raise a glass the first time each game, then one or two', () => {
    const g = newGameTalk()
    const first = birdLines(gang(), g)
    expect(seatsOf(first)).toEqual([1, 2, 3])
    for (const l of first) expect(l.events).toEqual(['cheers'])
    const counts = new Set<number>()
    for (let seed = 1; seed <= 60; seed++) {
      const later = birdLines(gang(seed), g)
      counts.add(later.length)
      expect(new Set(seatsOf(later)).size).toBe(later.length)
    }
    expect([...counts].sort()).toEqual([1, 2])
    // A new game: the whole table again.
    expect(birdLines(gang(), newGameTalk())).toHaveLength(3)
  })

  it('gives every character a toast to say', () => {
    for (const c of CAST) expect(CHATTER[c.id].cheers?.length, c.id).toBeGreaterThan(0)
  })
})

describe('table talk: discards', () => {
  it('calls a tile hot only when nobody has seen one and the wall is low', () => {
    expect(isHotTile('c5', 0, 20)).toBe(true)
    expect(isHotTile('c5', 1, 20)).toBe(false)
    expect(isHotTile('c5', 0, 21)).toBe(false)
    expect(isHotTile('J', 0, 5)).toBe(false)
    expect(isHotTile('X', 0, 5)).toBe(false)
    expect(hotTileLine(2)).toEqual({ seat: 2, events: ['hotTile'], delay: 0 })
  })

  it('has someone other than the thrower react to a play now and then', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const [line] = sawPlayLines(gang(seed), 2)
      expect(line.seat).not.toBe(2)
      expect(line.events).toEqual(['sawPlay'])
    }
    // Your discard: any opponent may react.
    expect(sawPlayLines(gang(), 0)).toHaveLength(1)
  })

  it('reacts to plays only now and then, more often when Chatty, never when Off', () => {
    const rate = (chattiness: (typeof CHATTINESS)[number]) => {
      const r = seeded(7)
      let n = 0
      for (let i = 0; i < 4000; i++) if (resolveLine({ seat: 1, events: ['sawPlay'], delay: 0 }, 'gary', chattiness, r)) n++
      return n / 4000
    }
    expect(rate('some')).toBeGreaterThan(0.05)
    expect(rate('some')).toBeLessThan(0.16)
    expect(rate('chatty')).toBeGreaterThan(rate('some'))
    expect(rate('off')).toBe(0)
  })
})

describe('table talk: calls and joker grabs', () => {
  it('has a claimant who lost the discard back out, and an onlooker react to the call or the exposure', () => {
    const lines = callLines(gang(), { caller: 1, exposures: 1, claimants: [2, 1] })
    expect(lines[0]).toMatchObject({ seat: 2, events: ['backOut'] })
    const react = lines.filter((l) => !l.events.includes('backOut'))
    expect(react).toHaveLength(1)
    expect(react[0].seat).not.toBe(1)
    expect(react[0].events).toEqual(['sawCall'])
    expect(callLines(gang(), { caller: 0, exposures: 2 })[0].events).toEqual(['sawExposure'])
    // A Mah Jongg claim takes it: claimants back out, nothing else.
    expect(callLines(gang(), { caller: 3, exposures: 0, claimants: [1], reactions: false })).toEqual(backOutLines(gang(), [1], 3))
  })

  it("lets Vizige try on someone new, filling in their name, instead of an onlooker's reaction", () => {
    const g = newGameTalk()
    expect(triesOnNow(g, 2, 1)).toBe(true)
    // The same player again, or Vizige himself: nothing new to try on.
    expect(triesOnNow(g, 2, 1)).toBe(false)
    expect(triesOnNow(g, 2, 2)).toBe(false)
    expect(triesOnNow(g, 2, 0)).toBe(true)
    // Not at the table, or quirks off.
    expect(triesOnNow(newGameTalk(), null, 1)).toBe(false)
    const t = table(['gary', 'vizige', 'troll'])
    const lines = callLines(t, { caller: 1, exposures: 1, triesOn: { seat: 2, name: 'Gary' } })
    expect(lines).toEqual([triesOnLine(2, 'Gary', BEAT)])
    const said = resolveLine(lines[0], 'vizige', 'some')!
    expect(said.text).toContain('Gary')
    expect(said.text).not.toContain('{name}')
  })

  it('has the taker announce or gloat, the victim protest, and an onlooker react', () => {
    const lines = jokerGrabLines(gang(), { taker: 1, victim: 2 })
    expect(lines[0].seat).toBe(1)
    expect([...lines[0].events].sort()).toEqual(['announceSwap', 'jokerExchange'])
    expect(lines[1]).toMatchObject({ seat: 2, events: ['jokerTaken'] })
    expect(lines[2]).toMatchObject({ seat: 3, events: ['sawJokerGrab'] })
    // You took it: the victim and an onlooker. Banter covering it: no onlooker.
    const yours = jokerGrabLines(gang(), { taker: 0, victim: 3 })
    expect(yours.map((l) => l.events[0])).toEqual(['jokerTaken', 'sawJokerGrab'])
    expect(jokerGrabLines(gang(), { taker: 1, victim: 0, onlookers: false })).toHaveLength(1)
  })
})

describe('table talk: their own moves and quirks', () => {
  it('says blind passes, stopping the Charleston and the courtesy offer, and nothing for other moves', () => {
    expect(moveLine(1, { type: 'charlestonPass', seat: 1, tiles: [1, 2], blind: 1 })?.events).toEqual(['blindPass'])
    expect(moveLine(1, { type: 'charlestonPass', seat: 1, tiles: [1, 2, 3] })).toBeNull()
    expect(moveLine(2, { type: 'vote', seat: 2, stop: true })?.events).toEqual(['stopCharleston'])
    expect(moveLine(2, { type: 'vote', seat: 2, stop: false })).toBeNull()
    expect(moveLine(3, { type: 'courtesyOffer', seat: 3, count: 2 })?.events).toEqual(['courtesy'])
    expect(moveLine(3, { type: 'discard', seat: 3, tile: 4 })).toBeNull()
  })

  it("fills Ike's hypothesis with the section, and always says it and Kapow's save", () => {
    const said = resolveLine(hypothesisLine(1, 'Winds & Dragons'), 'ike', 'some', () => 0.99)!
    expect(said.text).toContain('Winds & Dragons')
    expect(resolveLine({ seat: 2, events: ['heroicSave'], delay: 0 }, 'kapow', 'some', () => 0.99)).not.toBeNull()
  })
})

describe('table talk: Mah Jongg and the end of a game', () => {
  it('has a false declarer declare, then own up, and someone react', () => {
    const t = table(['pip', 'gary', 'troll'])
    const lines = falseMahJonggLines(t, 1)
    expect(lines.slice(0, 2)).toEqual([
      { seat: 1, events: ['declare'], delay: 0 },
      { seat: 1, events: ['falseMahJongg'], delay: BEAT },
    ])
    expect(lines[2]).toMatchObject({ events: ['sawFalseMahJongg'], delay: 2 * BEAT })
    expect(lines[2].seat).not.toBe(1)
    expect(resolveLine(lines[1], 'pip', 'some')).not.toBeNull()
    // Yours: only someone else reacts.
    expect(falseMahJonggLines(t, 0).map((l) => l.events)).toEqual([['sawFalseMahJongg']])
  })

  it('has a winning opponent declare, then say the win, jokerless or self-picked as it was', () => {
    const t = gang()
    const win = endLines(t, result({ winner: 2, how: 'discard' }), 'count')
    expect(win.slice(0, 2)).toEqual([
      { seat: 2, events: ['declare'], delay: 0 },
      { seat: 2, events: ['win'], delay: BEAT },
    ])
    expect(endLines(gang(), result({ winner: 2, how: 'self' }), 'count')[1].events).toEqual(['selfPick'])
    expect(endLines(gang(), result({ winner: 2, how: 'self', jokerless: true }), 'count')[1].events).toEqual(['jokerless'])
    // The others react a beat apart, never at once.
    const delays = win.map((l) => l.delay)
    expect(new Set(delays).size).toBe(delays.length)
    for (const d of delays) expect(d % BEAT).toBe(0)
  })

  it('has the losers show off, pay up (money only) or react, and uses a character\'s own line for that winner', () => {
    const money = endLines(gang(), result({ winner: 0 }), 'money')
    expect(money.map((l) => l.events)).toEqual([
      ['soreLoser', 'payUp', 'youWin'],
      ['soreLoser', 'payUp', 'youWin'],
      ['soreLoser', 'payUp', 'youWin'],
    ])
    expect(endLines(gang(), result({ winner: 0 }), 'points')[0].events).toEqual(['soreLoser', 'youWin'])
    // Gary has his own line for the Troll winning.
    const garyOnTroll = endLines(gang(), result({ winner: 3, how: 'discard' }), 'money').find((l) => l.seat === 1)!
    expect(OTHER_WINS_BY.gary!.troll).toContain(garyOnTroll.text)
    // A wall game: one line.
    expect(endLines(gang(), result({ winner: null, reason: 'wall' }), 'count').map((l) => l.events)).toEqual([['wallGame']])
  })

  it('gives sore-loser lines only to the cheeky ones, so the rest fall through to paying or reacting', () => {
    const cheeky = CAST.filter((c) => CHATTER[c.id].soreLoser?.length).map((c) => c.id).sort()
    expect(cheeky).toEqual(['cloudy', 'frazzle', 'kapow', 'leo', 'lin', 'pip', 'rhonda', 'troll', 'web'])
    const line: TalkLine = { seat: 1, events: ['soreLoser', 'payUp', 'otherWins'], delay: 0 }
    const said = new Set<string>()
    const r = seeded(3)
    for (let i = 0; i < 200; i++) {
      const s = resolveLine(line, 'gary', 'chatty', r)
      if (s) said.add(s.event)
    }
    expect([...said].sort()).toEqual(['otherWins', 'payUp'])
  })
})

describe('table talk: the setting and the pacing', () => {
  it('says nothing at all with table talk Off, whatever the moment', () => {
    const t = table(['ike', 'vizige', 'pip'])
    const moments: TalkLine[] = [
      ...birdLines(t, newGameTalk()),
      ...callLines(t, { caller: 1, exposures: 2, claimants: [3], triesOn: { seat: 2, name: 'Ike' } }),
      ...jokerGrabLines(t, { taker: 1, victim: 2 }),
      ...falseMahJonggLines(t, 3),
      ...endLines(t, result({ winner: 1, how: 'self', jokerless: true }), 'money'),
      hypothesisLine(1, 'Quints'),
      hotTileLine(3),
    ]
    for (const l of moments) expect(resolveLine(l, t.seated[l.seat]!, 'off')).toBeNull()
    // Some and Chatty always say the always-speak moments.
    for (const chattiness of ['some', 'chatty'] as const)
      for (const l of [...birdLines(t, newGameTalk()), hypothesisLine(1, 'Quints'), triesOnLine(2, 'Ike')])
        expect(resolveLine(l, t.seated[l.seat]!, chattiness, () => 0.99), `${chattiness} ${l.events}`).not.toBeNull()
  })

  it('keeps bubbles about 1.5 seconds apart, lets the always-speak ones through, and drops ones that would come late', () => {
    const p = new TalkPacer()
    expect(p.slot(1000, false)).toBe(1000)
    // Too soon: it waits for the gap.
    expect(p.slot(1200, false)).toBe(1000 + TALK_GAP)
    // Another right behind would wait more than a gap: dropped.
    expect(p.slot(1300, false)).toBeNull()
    // An always-speak line shows at once, and the next ordinary one waits after it.
    expect(p.slot(2600, true)).toBe(2600)
    expect(p.slot(2700, false)).toBe(2600 + TALK_GAP)
    // After a quiet spell, straight away.
    expect(p.slot(9000, false)).toBe(9000)
    p.reset()
    expect(p.slot(9100, false)).toBe(9100)
  })

  it('never names a discard: no moment line says a tile', () => {
    const tileWords = /\b(?:[1-9] ?(?:bam|crak|dot)s?|north|south|east|west|soap|red dragon|green dragon|white dragon)\b/i
    const events = ['sawPlay', 'hotTile', 'cheers', 'sawCall', 'sawExposure'] as const
    for (const c of CAST) for (const e of events) for (const line of CHATTER[c.id][e] ?? []) expect(line, `${c.id} ${e}`).not.toMatch(tileWords)
  })
})

describe("Web's whistle and Pearl's naps", () => {
  it('are in-character English: no emoji, no Chinese', () => {
    for (const line of [...WEB_WHISTLES, ...PEARL_NAPS]) {
      expect(line).toMatch(/[a-z]/i)
      expect(line).not.toMatch(/\p{Extended_Pictographic}/u)
      expect(line).not.toMatch(/[㐀-鿿]/)
    }
    expect(WEB_WHISTLES.some((l) => /hearing aid/i.test(l))).toBe(true)
  })
})
