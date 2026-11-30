import type { CSSProperties } from 'react'
import type { Seat } from '../engine/seats'

/**
 * Where the overlays above the table sit, as boxes on the 1280 x 720 stage.
 *
 * The opponents' seat cards have a fixed width and a capped height, so a long name, extra badges
 * or the dead-hand button can't grow one card into the next. hudLayout.test.ts checks that no two
 * boxes overlap, in a Game Night and in a lesson.
 */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** A Game Night seats anyone; a lesson seats Biscuit, Gary and Bubbles under Gary's panel. */
export type HudMode = 'night' | 'lesson'

export type Opponent = 1 | 2 | 3

export const STAGE: Box = { x: 0, y: 0, w: 1280, h: 720 }

// ---- seat cards ----

/** The parts of a seat card, in px. The portrait, border and padding sizes are in ui.css (.seat-card). */
export const CARD = {
  border: 3,
  portrait: 80,
  gap: 10,
  /** Side cards (left and right): portrait beside the info column. */
  sidePad: { x: 6 + 12, y: 6 + 6 },
  /** The card across: portrait over the info column. */
  acrossPad: { x: 10 + 10, y: 6 + 6 },
  acrossGap: 2,
  /** Under the name: the stars, or the "Call dead" button in their place. */
  rowH: 22,
  badgesH: 20,
  nameLineHeight: 1.1,
}

/**
 * The opponents' cards. In a lesson Gary's panel spans the top middle (330 to 1060), so the cards
 * keep their old, narrower sizes there; the lesson cast's names are short.
 */
export const SEAT_CARDS: Record<HudMode, Record<Opponent, Box>> = {
  night: {
    3: { x: 12, y: 78, w: 228, h: 98 },
    2: { x: 248, y: 4, w: 128, h: 176 },
    1: { x: 1040, y: 78, w: 228, h: 98 },
  },
  lesson: {
    3: { x: 12, y: 78, w: 196, h: 98 },
    2: { x: 216, y: 4, w: 106, h: 176 },
    1: { x: 1072, y: 78, w: 196, h: 98 },
  },
}

/** Your own card, bottom left. */
export const MY_CARD: Box = { x: 12, y: 632, w: 228, h: 80 }
export const MY_CARD_INFO_W = MY_CARD.w - 2 * CARD.border - (5 + 12) - 64 - CARD.gap

/** Gary's panel in a lesson. Its text is sized to end by y 148 (measured on every lesson step). */
export const GARY_PANEL: Box = { x: 330, y: 4, w: 730, h: 144 }

/** The "With a Twist" tag, top left, on a Game Night with the characters' quirks on. */
export const TWIST_TAG: Box = { x: 16, y: 14, w: 150, h: 34 }

/** The Last Call banner on a Game Night's final game: top right, left of the mute, above the right seat card. */
export const LAST_CALL: Box = { x: 1050, y: 12, w: 168, h: 40 }

/** The master mute at the table, top right in a corner of its own (34 tall plus its 3px shadow). */
export const MUTE_TABLE: Box = { x: 1228, y: 10, w: 40, h: 37 }

/**
 * The tile just thrown pops up here, large, in the middle of the table (its center and scale on
 * the 24 x 32 tile art). It stays up for the pause after the discard, or for the whole call
 * window, so the call prompt sits just below it.
 */
export const DISCARD_POPUP: Record<HudMode, { x: number; y: number; scale: number }> = {
  night: { x: 640, y: 266, scale: 3 },
  // Just under the bubble of the player across (it ends at y 236), so the call prompt clears the coach strip.
  lesson: { x: 640, y: 284, scale: 3 },
}

export function popupBox(mode: HudMode): Box {
  const p = DISCARD_POPUP[mode]
  return { x: p.x - 12 * p.scale, y: p.y - 16 * p.scale, w: 24 * p.scale, h: 32 * p.scale }
}

/** The tops of the panels in the middle of the table (both centered on x 640). */
export const CENTER_TOP: Record<HudMode, { call: number; charleston: number }> = {
  night: { call: 322, charleston: 250 },
  lesson: { call: 334, charleston: 270 },
}
/**
 * The call prompt: wide enough for three of its buttons to a row, so even the most it can offer (Mah
 * Jongg, a pung, kong, quint and sextet, and Pass) fits on two rows. Two rows measure 157 in the
 * browser, timed or not (the countdown bar takes the place of a gap of the same height).
 */
export const CALL_W = 560
const CALL_MAX_H = 158
/** The Charleston panel is at least 460 wide; its longest title makes it about 470. */
const CHARLESTON_MAX_W = 480

/** The middle panels as boxes, tall enough to cover their tallest content. */
export function centerPanels(mode: HudMode): [string, Box][] {
  const top = CENTER_TOP[mode]
  return [
    ['discard pop-up', popupBox(mode)],
    ['call prompt', { x: 640 - CALL_W / 2, y: top.call, w: CALL_W, h: CALL_MAX_H }],
    ['Charleston panel', { x: 640 - CHARLESTON_MAX_W / 2, y: top.charleston, w: CHARLESTON_MAX_W, h: 170 }],
  ]
}

// ---- the coach strip, the card drawer and your rack ----

/**
 * Your exposures (from y 556) and your rack (raised tiles reach y 590), between the status box on
 * the left and the buttons on the right. Nothing drawn over the table sits here.
 */
export const RACK_ZONE: Box = { x: 250, y: 556, w: 766, h: 164 }

/**
 * The coach strip: just above your exposures and rack, below the bottom wall (whose tiles end at
 * y 492). It holds the coach's Hint and Undo buttons at its right end.
 */
export const COACH_STRIP: Box = { x: 250, y: 494, w: 766, h: 60 }

/** The card drawer: the top of the table, down to just above your exposures; never over the rack. */
export const DRAWER: Box = { x: 0, y: 0, w: 1280, h: 552 }

/**
 * Boxes the discard pile leaves clear, in both modes: the seat cards, Gary's panel, the corner
 * tags and Game Night's speech bubbles. A lesson's bubbles sit lower, over the middle of the table,
 * and may cover the pile for a moment (a lesson's pile stays short).
 */
export function pileKeepOut(): Box[] {
  const out: Box[] = [MY_CARD, MUTE_TABLE, TWIST_TAG, LAST_CALL, GARY_PANEL]
  for (const mode of ['night', 'lesson'] as const) for (const s of [1, 2, 3] as const) out.push(SEAT_CARDS[mode][s])
  for (const s of [1, 2, 3] as const) out.push(bubbleBox(BUBBLES.night[s]))
  return out
}

// ---- the hover card on a seat ----

/**
 * Hovering an opponent's seat card in a Game Night shows their name, stars, how they talk and their
 * quirks. Each card sits beside its seat and may cover that seat's own bubble, but nothing else
 * (hudLayout.test.ts). Lessons don't show it: Gary's panel holds the top of the table there.
 * The sizes mirror .seat-profile in ui.css.
 */
export const PROFILE = { border: 3, pad: 10, nameSize: 17, nameLineHeight: 1.2, rowSize: 14, quirkSize: 13, lineHeight: 1.25, gap: 4 }

export const PROFILE_CARDS: Record<Opponent, Box> = {
  // Under the card on the left, beside the card across, and under the card on the right.
  3: { x: 12, y: 182, w: 280, h: 150 },
  2: { x: 384, y: 4, w: 280, h: 150 },
  1: { x: 988, y: 182, w: 280, h: 150 },
}

/** The text width inside a hover card. */
export const PROFILE_INNER_W = PROFILE_CARDS[1].w - 2 * (PROFILE.border + PROFILE.pad)

/** How tall a hover card's content is: the name, a row of stars and talk, a line per quirk and a note. */
export function profileHeight(p: { name: string; stars: number; talks: string; quirks: string[]; note: string | null }): number {
  const w = PROFILE_INNER_W - SLACK
  const lines = (text: string, px: number) => lineCount(text, px, w)
  let h = 2 * (PROFILE.border + PROFILE.pad)
  h += lines(p.name, PROFILE.nameSize) * PROFILE.nameSize * PROFILE.nameLineHeight
  h += PROFILE.gap + lines(`${'★'.repeat(5)} · ${p.talks}`, PROFILE.rowSize) * PROFILE.rowSize * PROFILE.lineHeight
  const quirkRows = [...p.quirks, ...(p.note ? [p.note] : [])]
  if (quirkRows.length) h += PROFILE.gap
  for (const q of quirkRows) h += lines(q, PROFILE.quirkSize) * PROFILE.quirkSize * PROFILE.lineHeight
  return h
}

/** The width of the info column (name, stars, badges) inside a seat card. */
export function infoWidth(mode: HudMode, seat: Opponent): number {
  const box = SEAT_CARDS[mode][seat]
  if (seat === 2) return box.w - 2 * CARD.border - CARD.acrossPad.x
  return box.w - 2 * CARD.border - CARD.sidePad.x - CARD.portrait - CARD.gap
}

/** The tallest a seat card's content can be, with a two-line name at its largest size. */
export function contentHeight(seat: Opponent): number {
  const name = 2 * CARD.nameLineHeight * NAME_SIZES[seat === 2 ? 'across' : 'side'].twoLines
  const info = name + CARD.rowH + CARD.badgesH
  if (seat === 2) return 2 * CARD.border + CARD.acrossPad.y + CARD.portrait + CARD.acrossGap + info
  return 2 * CARD.border + CARD.sidePad.y + Math.max(CARD.portrait, info)
}

// ---- speech bubbles ----

/** Bubbles shrink to their text, up to this size; longer lines are cut at three lines (two for emoji). */
export const BUBBLE = { maxW: 280, maxH: 84, lines: 3, emojiLines: 2, lineHeight: 1.35, pad: 6, border: 3 }

/** Where each opponent's bubble starts: its left edge, or its right edge for the seat on the right. */
export interface BubbleSpot {
  anchor: 'left' | 'right'
  x: number
  y: number
  tail: 'tail-left' | 'tail-right' | 'tail-up'
}

export const BUBBLES: Record<HudMode, Record<Opponent, BubbleSpot>> = {
  night: {
    // Under the card on the left, beside the card across, and left of the card on the right.
    3: { anchor: 'left', x: 22, y: 186, tail: 'tail-up' },
    2: { anchor: 'left', x: 386, y: 56, tail: 'tail-left' },
    1: { anchor: 'right', x: 1030, y: 96, tail: 'tail-right' },
  },
  lesson: {
    // Gary's panel covers the top middle, so the top players speak from just below it.
    3: { anchor: 'left', x: 22, y: 186, tail: 'tail-up' },
    2: { anchor: 'left', x: 432, y: 152, tail: 'tail-left' },
    1: { anchor: 'right', x: 1030, y: 178, tail: 'tail-right' },
  },
}

/** The most room a bubble can take. */
export function bubbleBox(spot: BubbleSpot): Box {
  return { x: spot.anchor === 'left' ? spot.x : spot.x - BUBBLE.maxW, y: spot.y, w: BUBBLE.maxW, h: BUBBLE.maxH }
}

export function bubbleStyle(spot: BubbleSpot): CSSProperties {
  return spot.anchor === 'left' ? { left: spot.x, top: spot.y } : { right: STAGE.w - spot.x, top: spot.y }
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

// ---- fitting names ----

/** Nunito Bold advance widths, in hundredths of an em (measured in the browser). */
const LOWER = [55, 60, 47, 60, 54, 36, 60, 59, 26, 26, 54, 32, 88, 59, 58, 60, 60, 39, 49, 38, 58, 53, 85, 55, 53, 47]
const UPPER = [74, 69, 68, 76, 60, 56, 74, 77, 28, 35, 67, 56, 87, 75, 79, 65, 79, 69, 63, 62, 74, 71, 111, 67, 62, 61]
const OTHER: Record<string, number> = { ' ': 27, '.': 25, ',': 25, "'": 24, '-': 43 }

/** How wide `text` is in Nunito Bold at `px`. Unknown characters (emoji, Chinese) count as 1em. */
export function textWidth(text: string, px: number): number {
  let em = 0
  for (const ch of text) {
    const c = ch.charCodeAt(0)
    if (c >= 97 && c <= 122) em += LOWER[c - 97]
    else if (c >= 65 && c <= 90) em += UPPER[c - 65]
    else if (c >= 48 && c <= 57) em += 60
    else em += OTHER[ch] ?? 100
  }
  return (em / 100) * px
}

/**
 * How many lines `text` wraps to in `width` px, breaking at spaces and after hyphens as the
 * browser does. Infinity if one piece is wider than the line.
 */
export function lineCount(text: string, px: number, width: number): number {
  const space = textWidth(' ', px)
  let lines = 1
  let used = 0
  for (const word of text.trim().split(/\s+/)) {
    const pieces = word.split(/(?<=-)/)
    pieces.forEach((piece, i) => {
      const w = textWidth(piece, px)
      if (w > width) lines = Infinity
      const add = (i === 0 && used > 0 ? space : 0) + w
      if (used > 0 && used + add > width) {
        lines++
        used = w
      } else used += add
    })
  }
  return lines
}

/** Name sizes to try, largest first, and the largest allowed when the name takes two lines. */
export const NAME_SIZES = {
  side: { sizes: [18, 17, 16, 15, 14, 13], twoLines: 17 },
  across: { sizes: [15, 14, 13], twoLines: 15 },
}

/** A couple of px of slack, since the browser's text measure differs a little from the table above. */
const SLACK = 2

/** The font size for a name in `width` px: the largest that fits on one line, or on two. */
export function fitName(name: string, width: number, kind: keyof typeof NAME_SIZES): { px: number; lines: number } {
  const { sizes, twoLines } = NAME_SIZES[kind]
  for (const px of sizes) {
    const lines = lineCount(name, px, width - SLACK)
    if (lines === 1 || (lines === 2 && px <= twoLines)) return { px, lines }
  }
  const px = sizes[sizes.length - 1]
  return { px, lines: lineCount(name, px, width - SLACK) }
}

export function seatNameSize(name: string, mode: HudMode, seat: Seat): number {
  if (seat === 0) return fitName(name, MY_CARD_INFO_W, 'side').px
  return fitName(name, infoWidth(mode, seat), seat === 2 ? 'across' : 'side').px
}
