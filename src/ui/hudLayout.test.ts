import { describe, expect, it } from 'vitest'
import { CAST } from '../cast/cast'
import { seatProfile } from '../cast/profile'
import { LESSON_TABLE } from '../game/table'
import { HUMAN_EXPOSURES, RACK, TILE_H, WALLS } from '../table/layout'
import {
  BUBBLE,
  BUBBLES,
  CARD,
  COACH_STRIP,
  DRAWER,
  RACK_ZONE,
  centerPanels,
  GARY_PANEL,
  MY_CARD,
  MY_CARD_INFO_W,
  MUTE_TABLE,
  NAME_SIZES,
  SEAT_CARDS,
  STAGE,
  TWIST_TAG,
  LAST_CALL,
  PROFILE_CARDS,
  profileHeight,
  bubbleBox,
  CENTER_TOP,
  contentHeight,
  popupBox,
  fitName,
  infoWidth,
  lineCount,
  overlaps,
  textWidth,
  type Box,
  type HudMode,
  type Opponent,
} from './hudLayout'

const OPPONENTS: Opponent[] = [1, 2, 3]
const MODES: HudMode[] = ['night', 'lesson']

/** Every box drawn over the top of the table in a mode, named for the failure message. */
function boxes(mode: HudMode): [string, Box][] {
  const out: [string, Box][] = []
  for (const s of OPPONENTS) out.push([`seat card ${s}`, SEAT_CARDS[mode][s]])
  for (const s of OPPONENTS) out.push([`bubble ${s}`, bubbleBox(BUBBLES[mode][s])])
  out.push(['your card', MY_CARD])
  out.push(['mute button', MUTE_TABLE])
  // The coach strip, with Hint and Undo at its right end.
  out.push(['coach strip', COACH_STRIP])
  if (mode === 'night') out.push(['With a Twist', TWIST_TAG], ['Last Call', LAST_CALL])
  if (mode === 'lesson') out.push(['Gary panel', GARY_PANEL])
  return out
}

describe('the table HUD layout', () => {
  for (const mode of MODES) {
    it(`never overlaps in a ${mode === 'night' ? 'Game Night' : 'lesson'}`, () => {
      const all = boxes(mode)
      const clashes: string[] = []
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) if (overlaps(all[i][1], all[j][1])) clashes.push(`${all[i][0]} / ${all[j][0]}`)
      expect(clashes).toEqual([])
    })

    it(`stays on the 1280 x 720 stage (${mode})`, () => {
      for (const [, b] of boxes(mode)) {
        expect(b.x).toBeGreaterThanOrEqual(STAGE.x)
        expect(b.y).toBeGreaterThanOrEqual(STAGE.y)
        expect(b.x + b.w).toBeLessThanOrEqual(STAGE.w)
        expect(b.y + b.h).toBeLessThanOrEqual(STAGE.h)
      }
    })

    it(`keeps the bubbles and cards off the call prompt and the Charleston panel (${mode})`, () => {
      // Those two never show at once, and they may sit over each other.
      const clashes: string[] = []
      for (const [name, b] of boxes(mode)) for (const [panel, p] of centerPanels(mode)) if (overlaps(b, p)) clashes.push(`${name} / ${panel}`)
      expect(clashes).toEqual([])
    })

    it(`pops the thrown tile up just above the call prompt (${mode})`, () => {
      const pop = popupBox(mode)
      expect(pop.y + pop.h).toBeLessThanOrEqual(CENTER_TOP[mode].call)
      expect(pop.x + pop.w / 2).toBe(640)
    })

    it(`fits each card's tallest content in its box (${mode})`, () => {
      for (const s of OPPONENTS) expect(contentHeight(s)).toBeLessThanOrEqual(SEAT_CARDS[mode][s].h)
    })
  }

  it('keeps the coach strip above your rack and below the bottom wall, and the card drawer off your rack', () => {
    expect(overlaps(COACH_STRIP, RACK_ZONE)).toBe(false)
    expect(overlaps(DRAWER, RACK_ZONE)).toBe(false)
    // The bottom wall's tiles are centered on WALLS.bottom.y.
    expect(COACH_STRIP.y).toBeGreaterThanOrEqual(WALLS.bottom.y + TILE_H / 2)
    expect(COACH_STRIP.x).toBeGreaterThanOrEqual(RACK.minX)
    expect(COACH_STRIP.x + COACH_STRIP.w).toBeLessThanOrEqual(RACK.maxX)
    // The rack zone really holds your exposures and your rack, raised tiles included.
    expect(RACK_ZONE.y).toBeLessThanOrEqual(HUMAN_EXPOSURES.y)
    expect(RACK_ZONE.y).toBeLessThanOrEqual(RACK.y - RACK.lift)
    expect(RACK_ZONE.x).toBeLessThanOrEqual(Math.min(RACK.minX, HUMAN_EXPOSURES.x))
    expect(RACK_ZONE.x + RACK_ZONE.w).toBeGreaterThanOrEqual(RACK.maxX)
    for (const b of [COACH_STRIP, DRAWER]) {
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.y + b.h).toBeLessThanOrEqual(STAGE.h)
      expect(b.x + b.w).toBeLessThanOrEqual(STAGE.w)
    }
  })

  it('caps a bubble at its lines', () => {
    const text = BUBBLE.lines * 16 * BUBBLE.lineHeight + 2 * (BUBBLE.pad + BUBBLE.border)
    const emoji = BUBBLE.emojiLines * 24 * BUBBLE.lineHeight + 2 * (BUBBLE.pad + BUBBLE.border)
    expect(Math.max(text, emoji)).toBeLessThanOrEqual(BUBBLE.maxH)
  })

  it('points each Game Night bubble at its speaker', () => {
    const cards = SEAT_CARDS.night
    const b = (s: Opponent) => bubbleBox(BUBBLES.night[s])
    // The tails are about 9px long.
    expect(b(3).y - (cards[3].y + cards[3].h)).toBeLessThanOrEqual(12)
    expect(b(3).x).toBeLessThan(cards[3].x + cards[3].w)
    expect(b(2).x - (cards[2].x + cards[2].w)).toBeLessThanOrEqual(12)
    expect(cards[1].x - (b(1).x + b(1).w)).toBeLessThanOrEqual(12)
  })

  it('keeps the badges row on one line', () => {
    // Hearing aid off, East and a two-digit win count, as in ui.css.
    const east = textWidth('East', 14) + 10
    const widest = 18 + 6 + east + 6 + textWidth('🍸12', 14)
    for (const s of OPPONENTS) expect(widest).toBeLessThanOrEqual(infoWidth('night', s))
    expect(widest).toBeLessThanOrEqual(MY_CARD_INFO_W)
    // A lesson shows only East: its cast has no hearing aid, and night wins are hidden there.
    for (const s of OPPONENTS) expect(east).toBeLessThanOrEqual(infoWidth('lesson', s))
    expect(CARD.rowH).toBeGreaterThanOrEqual(14 + 2 * 3) // the "Call dead" button: 14px line, 3px borders
  })
})

describe('the hover cards on the seats', () => {
  it('cover nothing but their own seat\'s bubble, and stay on the stage', () => {
    const clashes: string[] = []
    for (const s of OPPONENTS) {
      const card = PROFILE_CARDS[s]
      expect(card.x).toBeGreaterThanOrEqual(STAGE.x)
      expect(card.y).toBeGreaterThanOrEqual(STAGE.y)
      expect(card.x + card.w).toBeLessThanOrEqual(STAGE.w)
      expect(card.y + card.h).toBeLessThanOrEqual(STAGE.h)
      for (const [name, b] of boxes('night')) if (name !== `bubble ${s}` && overlaps(card, b)) clashes.push(`hover card ${s} / ${name}`)
      for (const [panel, p] of centerPanels('night')) if (overlaps(card, p)) clashes.push(`hover card ${s} / ${panel}`)
    }
    expect(clashes).toEqual([])
  })

  it('fit everyone, quirks on or off', () => {
    for (const c of CAST)
      for (const twist of [true, false])
        for (const s of OPPONENTS) expect(profileHeight(seatProfile(c.id, twist)), `${c.name}, twist ${twist}`).toBeLessThanOrEqual(PROFILE_CARDS[s].h)
  })
})

describe('fitting names', () => {
  it('wraps like the browser, at spaces and after hyphens', () => {
    expect(lineCount('Gary', 18, 100)).toBe(1)
    expect(lineCount('Great-Grandma Pearl', 15, 112)).toBe(2)
    expect(lineCount('Great-Grandma Pearl', 15, 80)).toBe(3)
    expect(lineCount('Supercalifragilistic', 18, 60)).toBe(Infinity)
  })

  it('fits every character in every Game Night seat, on two lines at most', () => {
    for (const c of CAST)
      for (const s of OPPONENTS) {
        const fit = fitName(c.name, infoWidth('night', s), s === 2 ? 'across' : 'side')
        expect(fit.lines, `${c.name} in seat ${s}`).toBeLessThanOrEqual(2)
      }
  })

  it('fits the lesson cast in its seats', () => {
    LESSON_TABLE.forEach((id, i) => {
      const s = (i + 1) as Opponent
      const name = CAST.find((c) => c.id === id)!.name
      expect(fitName(name, infoWidth('lesson', s), s === 2 ? 'across' : 'side').lines).toBe(1)
    })
  })

  it('keeps short names at full size and shrinks long ones', () => {
    expect(fitName('Gary', infoWidth('night', 3), 'side').px).toBe(NAME_SIZES.side.sizes[0])
    expect(fitName('Great-Grandma Pearl', infoWidth('night', 3), 'side').px).toBeLessThan(NAME_SIZES.side.sizes[0])
    expect(fitName('Great-Grandma Pearl', infoWidth('night', 2), 'across').lines).toBe(2)
  })
})
