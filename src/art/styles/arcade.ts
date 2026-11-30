/**
 * Arcade's suits and honors (docs/plan-qol.md, Q10): a coin-op cabinet in chunky 8-bit pixels.
 * Beveled pixel-block Dots and a big pixel coin for the 1 Dot, joystick Bams, a doubled-pixel bird
 * for the 1 Bam, Craks with a hard drop shadow like marquee text, winds as a D-pad with the way lit
 * and the letter in doubled pixels, a pixel heart and the player's ship for the dragons, and the
 * coin door for Soap. The invader joker, the pixel flower and the marquee back are its own from
 * before.
 */
import { bigPixels, mix, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const BLOCKS: Record<number, readonly string[]> = {
  4: ['hhhc', 'hwcs', 'hccs', 'csss'],
  5: ['hhhhc', 'hwccs', 'hcccs', 'hcccs', 'cssss'],
  7: ['hhhhhhc', 'hwwccss', 'hwcccss', 'hcccccs', 'hcccccs', 'hcccccs', 'csssss.'],
}

/** An 11 x 13 pixel coin standing on its edge: a thick rim, a lit side, the stamp down its middle. */
const COIN = [
  '...ccccc...',
  '..chhhhcc..',
  '.chc...csc.',
  'chc..h..csc',
  'chc..h..csc',
  'chc..h..csc',
  'chc..h..csc',
  'chc..h..csc',
  'chc..h..csc',
  'chc..h..csc',
  '.chc...csc.',
  '..ccsssss..',
  '...ccccc...',
]

/** A Dot: one beveled pixel block, lit top left, with a white glint. The 1 Dot is a pixel coin. */
const dot: DrawPip = (img, box, c, set) => {
  const palette = { c, h: tint(set, c, 0.45), s: shade(set, c, 0.4), w: WHITE }
  if (box.w === 13) return stamp(img, box.x + 1, box.y, COIN, palette)
  stampIn(img, box, BLOCKS[box.w], palette)
}

/** A Bam: a joystick, a ball on a black stick in a base; the short ones a stubby stick. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', 'cwc', '.k.', '.k.', 'bbb'] : ['.cc.', 'cwcc', 'cccs', '.ss.', '.kk.', '.kk.', 'bbbb', 'bbbb']
  stampIn(img, box, rows, { c, w: WHITE, s: shade(set, c, 0.35), k: mix(set.ink, c, 0.25), b: shade(set, c, 0.5) })
}

/** The 1 Bam: a chunky bird in doubled pixels, flapping, with a pixel cloud. 8 x 8 doubled. */
const BIRD = ['..kkkk..', '.kggwwk.', 'kggwwkwk', 'kllgggok', 'klllggoo', '.kllggk.', '..kkkk..', '...kk...']

function oneBam(img: PixelImage, set: TileSet): void {
  bigPixels(img, 4, 8, BIRD, {
    k: shade(set, set.green, 0.55),
    g: set.green,
    l: tint(set, set.green, 0.45),
    w: WHITE,
    o: 0xff9a2e,
  })
  // a pupil in the eye, and a pixel cloud behind
  fillRect(img, 14, 12, 1, 2, set.ink)
  stamp(img, 13, 22, ['.hh.', 'hhhh'], { h: tint(set, set.blue, 0.65) })
}

/** A Crak: its numeral and 萬 with a hard 1-pixel drop shadow, like marquee lettering. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 7, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': set.accentB })
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 5, 16, CLASSIC_SHAPES.WAN_SHORT, { '#': set.ink })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A D-pad, 7 x 7: arms 3 wide and 2 long round a dark hub. */
const PAD = ['..aaa..', '..aaa..', 'aaoooaa', 'aaoooaa', 'aaoooaa', '..aaa..', '..aaa..']

/** Which part of the pad each wind lights: its arm. */
function lit(w: Wind, x: number, y: number): boolean {
  if (w === 'N') return y < 2
  if (w === 'S') return y > 4
  if (w === 'E') return x > 4
  return x < 2
}

/** Arcade letters, 5 x 5, drawn with doubled pixels. */
const PIXEL_LETTERS: Record<Wind, readonly string[]> = {
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
  E: ['#####', '#....', '####.', '#....', '#####'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
}

/** A wind: a D-pad with that way lit in neon green, the letter below in doubled pixels. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const off = mix(set.ink, set.face, 0.55)
  PAD.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return
      const c = ch === 'o' ? mix(set.ink, set.face, 0.3) : lit(w, x, y) ? shade(set, set.accentA, 0.25) : off
      setPixel(img, 8 + x, 7 + y, c)
    }),
  )
  bigPixels(img, 7, 15, PIXEL_LETTERS[w], { '#': set.ink })
}

/** The red dragon: a pixel heart, the extra life, lit at the top left. 9 x 8 doubled, clipped. */
const HEART = ['.rr..rr..', 'rwrrrrrr.', 'rwrrrrrrs', 'rrrrrrrrs', '.rrrrrrs.', '..rrrrs..', '...rrs...', '....s....']

/** The green dragon: the player's ship, a pixel cannon on treads with a muzzle flash. */
const SHIP = ['....y....', '....g....', '...ggg...', '...gwg...', '.ggggggg.', 'ggggggggg', 'gdgdgdgdg', '.d.d.d.d.']

/** Soap: the coin door, a blue frame with the coin slot, its glowing arrow and the return button. */
function coinDoor(img: PixelImage, set: TileSet): void {
  const b = set.blue
  fillRect(img, 5, 9, 13, 2, b)
  fillRect(img, 5, 24, 13, 2, b)
  fillRect(img, 5, 11, 2, 13, b)
  fillRect(img, 16, 11, 2, 13, b)
  // the slot plate and slot
  fillRect(img, 9, 12, 5, 7, tint(set, b, 0.6))
  fillRect(img, 11, 13, 1, 5, set.ink)
  // the arrow light and the coin-return button
  stamp(img, 9, 20, ['.r.', 'rrr'], { r: set.red })
  fillRect(img, 13, 20, 2, 2, shade(set, b, 0.3))
}

export const ARCADE_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => {
    if (d === 'DW') return coinDoor(img, set)
    if (d === 'DR') return bigPixels(img, 3, 9, HEART, { r: set.red, w: WHITE, s: shade(set, set.red, 0.35) })
    bigPixels(img, 3, 9, SHIP, { g: set.green, w: tint(set, set.green, 0.6), d: shade(set, set.green, 0.45), y: set.accentA })
  },
}
