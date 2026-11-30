import family from 'virtual:family'
import { describe, expect, it } from 'vitest'
import { isMahjongg, countKinds } from '../engine/card/match'
import { simulate } from '../engine/game/simulate'
import { testConfig } from '../engine/game/fixtures'
import { JOKER_INDEX, KINDS } from '../engine/tiles'
import { basicDecide } from '../opponents/basic'
import { CARD_FILES, defaultCardId, getCard } from './registry'

describe.each(CARD_FILES.map((f) => [f.id, f] as const))('card %s', (id) => {
  const card = getCard(id)

  it('expands every line into playable 14-tile hands', () => {
    expect(card.hands.length).toBeGreaterThan(0)
    for (const h of card.hands) expect(h.units.reduce((n, u) => n + u.count, 0)).toBe(14)
  })

  it('recognizes every concrete hand as Mah Jongg', () => {
    for (const hand of card.hands) {
      const tiles = hand.units.flatMap((u) =>
        Array.from({ length: u.count }, (_, i) => (u.jokers && i >= 4 ? JOKER_INDEX : u.kind)),
      )
      expect(isMahjongg(hand, countKinds(tiles), []), hand.id).toBe(true)
    }
  })

  it('plays full games with the basic opponents', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { state } = simulate(card, testConfig({ cardId: id, ruleSet: card.file.ruleSet, seed }), [
        basicDecide,
        basicDecide,
        basicDecide,
        basicDecide,
      ])
      expect(state.phase).toBe('ended')
    }
  }, 120_000)
})

describe('the card list', () => {
  it('has the Mahjitos Card as its only built-in card; real cards come from private/ in the family build', () => {
    expect(CARD_FILES.filter((f) => !family.cards.includes(f)).map((f) => f.id)).toEqual(['practice-card'])
    for (const f of family.cards) expect(f.private, f.id).toBe(true)
  })

  it("starts new Game Nights on the family build's chosen card, or else the Mahjitos Card", () => {
    const chosen = family.defaultCardId
    expect(defaultCardId()).toBe(chosen && family.cards.some((f) => f.id === chosen) ? chosen : 'practice-card')
    if (family.cards.length === 0) expect(defaultCardId()).toBe('practice-card')
  })
})

describe('the Mahjitos Card', () => {
  // It keeps the old Practice Card's id, so saved Game Nights and the lessons still find it.
  const card = getCard('practice-card')
  const lines = card.file.sections.flatMap((s) => s.lines)
  const handsOf = (section: string, line: number) => card.hands.filter((h) => h.section === section && h.line === line)

  it('is our own card of about 50 lines, played under Jumbo Card rules', () => {
    expect(card.file.name).toBe('The Mahjitos Card')
    expect(card.file.ruleSet).toBe('big-card')
    expect(card.file.private).toBeFalsy()
    expect(lines.length).toBeGreaterThanOrEqual(45)
    expect(lines.length).toBeLessThanOrEqual(55)
  })

  it('has the familiar section types, plus its own Mojito Hour', () => {
    expect(card.file.sections.map((s) => s.name)).toEqual([
      '2026',
      '2468',
      'Like Numbers',
      'Quints',
      'Consecutive Run',
      '13579',
      'Winds & Dragons',
      '369',
      'Singles & Pairs',
      'Mojito Hour',
    ])
    for (const s of card.file.sections) expect(s.lines.map((l) => l.line), s.name).toEqual(s.lines.map((_, i) => i + 1))
  })

  it('values every line on the Jumbo Card scale, 10 to 85 in steps of 5', () => {
    for (const l of lines) {
      expect(l.value).toBeGreaterThanOrEqual(10)
      expect(l.value).toBeLessThanOrEqual(85)
      expect(l.value % 5).toBe(0)
    }
  })

  it('mixes concealed hands, hands no joker can help and hands that need jokers', () => {
    expect(lines.filter((l) => l.concealed).length).toBeGreaterThanOrEqual(6)
    const noJokers = card.lines.filter((l) => handsOf(l.section, l.line).every((h) => h.units.every((u) => !u.jokers)))
    expect(noJokers.length).toBeGreaterThanOrEqual(4)
    // Only four of each tile but eight flowers: a quint of anything but flowers needs a joker.
    const needJokers = card.lines.filter((l) => handsOf(l.section, l.line).every((h) => h.units.some((u) => u.count > 4 && KINDS[u.kind] !== 'F')))
    expect(needJokers.length).toBeGreaterThanOrEqual(6)
  })
})
