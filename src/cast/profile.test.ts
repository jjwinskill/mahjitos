import { describe, expect, it } from 'vitest'
import { CAST, character } from './cast'
import { PORTRAIT_IDS } from '../art/portraits'
import {
  NO_QUIRKS,
  QUIRKS_OFF,
  SECRET_NAME,
  TWIST_INFO,
  galleryEntry,
  quirkLines,
  quirkTags,
  recordLine,
  sampleLines,
  seatProfile,
  talksLabel,
} from './profile'

describe('the hover card at the table', () => {
  it('shows quirks in color With a Twist, and grayed under "Quirks off tonight" without', () => {
    const on = seatProfile('web', true)
    expect(on).toMatchObject({ name: 'Web', stars: 3, talks: 'English', quirksOn: true, note: null })
    expect(on.quirks).toEqual(["Cheats: swaps tiles when you're not looking", 'Hearing aid: sometimes misses a call'])
    const off = seatProfile('web', false)
    expect(off.quirks).toEqual(on.quirks)
    expect(off).toMatchObject({ quirksOn: false, note: QUIRKS_OFF })
  })

  it('says so when there are no quirks to gray out', () => {
    for (const twist of [true, false]) expect(seatProfile('gary', twist)).toMatchObject({ quirks: [], quirksOn: false, note: NO_QUIRKS })
    expect(seatProfile('lin', false).note).toBe(NO_QUIRKS)
  })

  it('has one short line for every quirk anyone has', () => {
    for (const c of CAST) {
      const keys = Object.keys(c.quirks).filter((k) => c.quirks[k as keyof typeof c.quirks])
      expect(quirkLines(c), c.name).toHaveLength(keys.length)
      expect(quirkTags(c), c.name).toHaveLength(keys.length)
      for (const line of quirkLines(c)) expect(line.length, line).toBeLessThanOrEqual(46)
    }
    expect(quirkLines(character('frazzle'))).toEqual(['Too refined: no hands worth under 30'])
    expect(quirkLines(character('biscuit'))).toContain('Might call a false Mah Jongg')
  })

  it('says how each character talks: English, Mandarin, emoji or "Who am I?"', () => {
    expect(talksLabel(character('gary'))).toBe('English')
    expect(talksLabel(character('kapow'))).toBe('English, with 🦇⚡🎸')
    expect(talksLabel(character('lin'))).toBe('Mandarin')
    expect(talksLabel(character('biscuit'))).toBe('Emoji')
    expect(talksLabel(character('lenin'))).toBe('Emoji 🗿✊🎄🌈')
    expect(talksLabel(character('vizige'))).toContain('Who am I?')
  })

  it("explains With a Twist with the examples: Web cheats, Biscuit chews jokers, Pip's false Mah Jongg", () => {
    for (const bit of ['Web cheats', 'Biscuit chews jokers', 'Pip might call a false Mah Jongg', 'by the book']) expect(TWIST_INFO).toContain(bit)
  })
})

describe('the Character Gallery', () => {
  it('can draw every character', () => {
    for (const c of CAST) expect(PORTRAIT_IDS).toContain(c.id)
    expect(CAST).toHaveLength(21)
  })

  it('shows an unlocked character in full', () => {
    expect(galleryEntry(character('gary'), true, 0)).toEqual({ id: 'gary', state: 'open', name: 'Gary', stars: 3, hint: null, progress: null })
  })

  it('keeps a locked character a secret: "???", their stars and what unlocks them', () => {
    const frazzle = galleryEntry(character('frazzle'), false, 2)
    expect(frazzle).toEqual({ id: 'frazzle', state: 'locked', name: SECRET_NAME, stars: 3, hint: 'Finish 4 games.', progress: '2 of 4 games finished' })
    expect(galleryEntry(character('lin'), false, 0, 1)).toMatchObject({ hint: "Win 3 Mah Jonggs. She doesn't play beginners.", progress: '1 of 3 Mah Jonggs won' })
    expect(galleryEntry(character('pip'), false, 0).progress).toBeNull()
    // An unlock that isn't a count of games shows its hint alone.
    expect(galleryEntry(character('pip'), false, 9)).toMatchObject({ name: SECRET_NAME, hint: 'Win your first Mah Jongg.', progress: null })
    for (const c of CAST.filter((c) => c.unlock)) {
      const e = galleryEntry(c, false, 0)
      expect(e.name).toBe(SECRET_NAME)
      expect(e.hint, c.id).not.toContain(c.name)
    }
  })

  it("gives a few of each character's lines, Lin's in Mandarin with no translation", () => {
    for (const c of CAST) {
      const lines = sampleLines(c.id)
      expect(lines.length, c.name).toBeGreaterThanOrEqual(3)
      for (const l of lines) expect(l).not.toContain('{')
    }
    for (const l of sampleLines('lin')) {
      expect(l).toMatch(/[一-鿿]/)
      expect(l).not.toMatch(/[A-Za-z]/)
    }
  })

  it('sums up your record against them', () => {
    const gary = character('gary')
    expect(recordLine(gary, undefined)).toBe("You haven't played Gary yet.")
    expect(recordLine(gary, { games: 5, yourWins: 3, theirWins: 1, nights: 2, nightsAhead: 1 })).toBe(
      '5 games together: you won 3, Gary won 1. Ahead in 1 of 2 Game Nights.',
    )
  })
})
