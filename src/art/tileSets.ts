import family from 'virtual:family'
import type { Kind } from '../engine/tiles'
import type { PixelImage, Rgb } from './pixels'
import { ARCADE_SUITS } from './styles/arcade'
import { BIGFOOT_SUITS } from './styles/bigfoot'
import { EMERALD_CITY_SUITS } from './styles/emeraldCity'
import { EVERGREEN_SUITS } from './styles/evergreen'
import { FRAZZLE_SUITS } from './styles/frazzle'
import { GOLD_SUITS } from './styles/gold'
import { GREENHOUSE_SUITS } from './styles/greenhouse'
import { IKE_SUITS } from './styles/ike'
import { KAPOW_SUITS } from './styles/kapow'
import { LENIN_SUITS } from './styles/lenin'
import { JIMOTHY_SUITS } from './styles/jimothy'
import { CLOUDY_SUITS } from './styles/cloudy'
import { PIP_SUITS } from './styles/pip'
import { PEARL_SUITS } from './styles/pearl'
import { LIN_SUITS } from './styles/lin'
import { WEB_SUITS } from './styles/web'
import { GARY_SUITS } from './styles/gary'
import { RHONDA_SUITS } from './styles/rhonda'
import { BISCUIT_SUITS } from './styles/biscuit'
import { BUBBLES_SUITS } from './styles/bubbles'
import { HOOT_SUITS } from './styles/hoot'
import { SHELL_SUITS } from './styles/shell'
import { ARCHIE_SUITS } from './styles/archie'
import { LEO_SUITS } from './styles/leo'
import { MAHJITOS_SUITS } from './styles/mahjitos'
import { NEON_SUITS } from './styles/neon'
import { ORBIT_SUITS } from './styles/orbit'
import { PEPPERMINT_SUITS } from './styles/peppermint'
import { PURIST_SUITS } from './styles/purist'
import { STARRY_NIGHT_SUITS } from './styles/starryNight'
import { TEN_MOJITOS_SUITS } from './styles/tenMojitos'
import { TROLL_SUITS } from './styles/troll'
import { VIZIGE_SUITS } from './styles/vizige'

/** The joker's picture: where each set's personality lives (docs/requirements.md, Round 6). */
export type JokerArt =
  | 'jester'
  | 'umbrella'
  | 'neon-sign'
  | 'raccoon'
  | 'samoyed'
  | 'scribble'
  | 'deco'
  | 'jade-disc'
  | 'web'
  | 'plain'
  | 'skate'
  | 'bone'
  | 'bubble'
  | 'owl'
  | 'tortoise'
  | 'mint-sprig'
  | 'mojito'
  | 'sparkle'
  | 'corgi'
  | 'min-pin'
  | 'snowman'
  | 'invader'
  | 'cactus'
  | 'moon'
  | 'mojito-glass'
  | 'footprint'
  | 'flying-fish'
  | 'robot'
  | 'paste-up'
  | 'troll'
  | 'sasquatch'
  | 'heron'
  | 'beaker'
  | 'guitar'
  | 'bust'

/** The flower's picture. */
export type FlowerArt =
  | 'daisy'
  | 'hibiscus'
  | 'neon'
  | 'tin-can'
  | 'hydrangea'
  | 'crayon'
  | 'deco'
  | 'plum'
  | 'rose'
  | 'tulip'
  | 'sunflower'
  | 'lotus'
  | 'thistle'
  | 'prickly-pear'
  | 'dandelion'
  | 'tiger-lily'
  | 'lily-of-the-valley'
  | 'lime-blossom'
  | 'chrysanthemum'
  | 'poinsettia'
  | 'pixel'
  | 'succulent'
  | 'moonflower'
  | 'trillium'
  | 'dahlia'
  | 'starburst'
  | 'wheat'
  | 'edelweiss'
  | 'fireweed'
  | 'orchid'
  | 'test-tube'
  | 'poppy'
  | 'string-lights'

/** What's drawn on a face-down tile: a small motif, or a pattern over the whole back. */
export type BackMotif =
  | 'diamond'
  | 'awning'
  | 'martini'
  | 'lid'
  | 'clouds'
  | 'scribble'
  | 'bamboo'
  | 'coin'
  | 'plaid'
  | 'plain'
  | 'derby'
  | 'paws'
  | 'bubbles'
  | 'leather'
  | 'hazard'
  | 'purist'
  | 'mint-glass'
  | 'sparkles'
  | 'merle'
  | 'eyebrows'
  | 'peppermint'
  | 'arcade'
  | 'terracotta'
  | 'stars'
  | 'firs'
  | 'rain'
  | 'atomic'
  | 'paste-up'
  | 'girder'
  | 'track'
  | 'microphone'
  | 'atom'
  | 'lightning'
  | 'plinth'

/** A faint pattern in the face material, under the glyphs. */
export type FaceTexture =
  | 'ruled'
  | 'marble'
  | 'jade'
  | 'parchment'
  | 'speckle'
  | 'glass'
  | 'brushed'
  | 'ripple'
  | 'merle'
  | 'steel'
  | 'bone'
  | 'frost'
  | 'pinstripe'
  | 'birch'
  | 'rain'
  | 'paste-up'
  | 'stone'
  | 'brick'
  | 'damask'
  | 'graph'
  | 'halftone'
  | 'patina'

/**
 * A finish on every glyph: a neon halo, waxy crayon gaps, a carved highlight or an embossed
 * shadow. Shapes never change, only their edges.
 */
export type GlyphFx = 'glow' | 'crayon' | 'carved' | 'emboss'

/**
 * How a set is earned. 'venue' marks the six style sets, which come with the game (venues start on them).
 * Achievement sets unlock when the account's progress lists the achievement's id.
 */
export type TileSetUnlock =
  | { kind: 'venue' }
  | { kind: 'beat'; character: string }
  | { kind: 'milestone'; milestone: 'first-jokerless' | 'ten-mahjongs' | 'beat-all' }
  | { kind: 'achievement'; id: string; hint?: string }

/** Draws a joker or flower picture on the glyph layer; `variant` picks one of the set's flower pictures. */
export type DrawArt = (img: PixelImage, set: TileSet, variant: number) => void

/** Draws a back: `img` is the tile, `art` the glyph layer above it. */
export type DrawBack = (img: PixelImage, art: PixelImage, set: TileSet) => void

/** A pip's box on the face: its top-left pixel and its size. */
export interface PipBox {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

/** Draws one pip filling `box`, in `color` (one of the set's suit colors). */
export type DrawPip = (img: PixelImage, box: PipBox, color: Rgb, set: TileSet) => void

export type Wind = 'N' | 'E' | 'W' | 'S'
/** The three dragons: red, green and Soap (the white dragon, drawn as a frame). */
export type Dragon = 'DR' | 'DG' | 'DW'

/**
 * A set's own suit and honor drawings (docs/plan-qol.md, Q10; QoL round 7). Every hook is optional:
 * what a set leaves out falls back to the traditional drawings Classic uses (suits.ts).
 *
 * Two things stay the game's, so tiles never have to be relearned:
 * - **Pip layouts.** The game places every Dot and Bam pip in its standard box (DOT_PIPS and
 *   BAM_PIPS in suits.ts) and the set only draws inside it, so a 5 Dot is always four corners and a
 *   middle, and pips never run together.
 * - **The corner index.** The game prints it at CORNER_INDEX_AT on every face, 4 x 5, and keeps two
 *   pixels of clear face round it (INDEX_CLEAR in tileArt.ts, x 1-7 and y 1-8). Every drawing,
 *   jokers and flowers too, stays out of that corner: at y 9 or below, or right of x 7.
 *
 * Everything draws on the glyph layer, which gets the set's finish (glyphFx) and is clipped to the
 * face (x 1-21, y 1-25).
 */
export interface SuitArt {
  /** One Dot pip: boxes are 4, 5 or 7 square in the layouts, and 13 square for the 1 Dot. */
  dot?: DrawPip
  /** The 1 Dot in its 13 x 13 box at (5, 10); defaults to `dot` at that size, in blue. */
  oneDot?: (img: PixelImage, box: PipBox, set: TileSet) => void
  /** One Bam pip: boxes are 4 x 8, or 3 x 5 in the three-row layouts (the 7 and 9 Bam). */
  bam?: DrawPip
  /** The 1 Bam's picture (traditionally a bird), within x 2-21, y 7-25, clear of the index's corner. */
  oneBam?: (img: PixelImage, set: TileSet) => void
  /** A Crak's lettering for the number n (1-9), within x 2-21, y 7-25, clear of the index's corner. */
  crak?: (img: PixelImage, n: number, set: TileSet) => void
  /** A wind, within x 2-21, y 7-25, clear of the index's corner. */
  wind?: (img: PixelImage, wind: Wind, set: TileSet) => void
  /** A dragon, within x 2-21, y 7-25, clear of the index's corner: red and green in the set's red and green; Soap's frame in its blue. */
  dragon?: (img: PixelImage, dragon: Dragon, set: TileSet) => void
}

/**
 * Suit and honor pictures a set draws itself, with its own number placement. Only a set kept
 * outside this repository uses it (the family's own tiles, in private/); built-in sets draw through `suits`,
 * which keeps the standard pip layouts and corner index.
 */
export interface OwnGlyphs {
  /** Draws the kind's picture; false falls back to the shared shape (the joker and flower have their own hooks). */
  draw: (img: PixelImage, kind: Kind, set: TileSet) => boolean
  /** Where the suit number prints, in place of the corner index. */
  indexAt: { readonly x: number; readonly y: number }
  /** The number's color for a kind, or null to print none. */
  indexColor: (kind: Kind, set: TileSet) => Rgb | null
}

/**
 * A tile set: everything that changes between looks. Each set may draw its own suits and honors
 * (`suits`, QoL round 7); the pip layouts and the corner index stay the same in every set, so
 * tiles never have to be relearned.
 *
 * Readability rules every set keeps (tileArt.test.ts checks them): ink is dark against the face;
 * red, green and blue each stand off the face and from each other; green is a step darker than
 * red on light faces (lighter on dark ones), so the two dragons differ by more than hue; the back
 * stands out from every venue mat; pips stay in their standard boxes; and the three suits don't
 * look alike.
 */
export interface TileSet {
  id: string
  name: string
  /** Tile face and its shading. */
  face: Rgb
  faceShade: Rgb
  /** Outline around the whole tile. */
  outline: Rgb
  /** The back layer, seen as the tile's thickness and on face-down tiles. */
  back: Rgb
  backShade: Rgb
  backHighlight: Rgb
  /** Suit and honor colors. */
  ink: Rgb
  red: Rgb
  green: Rgb
  blue: Rgb
  /** Accent colors for jokers and flowers. */
  accentA: Rgb
  accentB: Rgb
  /** Art hooks: the joker, the flower and the back, by name, or drawn by the set itself (private sets only). */
  joker: JokerArt | DrawArt
  flower: FlowerArt | DrawArt
  backMotif: BackMotif | DrawBack
  faceTexture?: FaceTexture
  glyphFx?: GlyphFx
  /** Colors for the back motif (defaults: a soft mix of back and face, and the back highlight). */
  motif?: Rgb
  motifAlt?: Rgb
  /** How many different flower pictures the set draws (default 1); each flower tile shows one, by its copy. */
  flowerVariants?: number
  /** Petal and center colors for the flower (defaults come from the accents). */
  petal?: Rgb
  petalCenter?: Rgb
  /** Highlight and shadow targets for glyph shading (defaults: face and outline). Dark sets flip them. */
  hi?: Rgb
  lo?: Rgb
  /** Its own suit and honor drawings, in the standard layouts; what's missing is drawn as Classic draws it. */
  suits?: SuitArt
  /**
   * Lines that glow and pulse (Neon and Orbit). The face and back carry a soft halo already
   * (glyphFx 'glow'); tileGlow and tileBackGlow (tileArt.ts) draw a brighter halo on a layer of its
   * own for the table to lay over each tile and pulse, blended as `blend` says: 'add' for dark
   * faces, 'normal' (plain alpha) for light ones. See tileGlow for the renderer's side.
   */
  glow?: { blend: 'add' | 'normal' }
  /** Suit and honor pictures of its own, with its own number placement (private sets only). */
  ownGlyphs?: OwnGlyphs
  /** No unlock: comes with the game. */
  unlock?: TileSetUnlock
}

const venue = { kind: 'venue' } as const
const beat = (character: string): TileSetUnlock => ({ kind: 'beat', character })
const milestone = (m: 'first-jokerless' | 'ten-mahjongs' | 'beat-all'): TileSetUnlock => ({ kind: 'milestone', milestone: m })
const achievement = (id: string, hint: string): TileSetUnlock => ({ kind: 'achievement', id, hint })

// ---------------------------------------------------------------------------------------------
// Style sets: six looks that come with the game, each with its own suits (QoL round 7). Venues
// start on them (chunk 11 sets which venue starts on which). Classic, Mahjitos and Neon replaced the
// old venue sets Home Game, Havana Patio and Night Lounge; RENAMED_TILE_SETS maps the old ids.

/**
 * Classic: the one traditional set, cream tiles with teal backs (the old Home Game set). The backs
 * are a lighter aqua than the folding table's teal mat, with a cream inlay, so the walls stand up
 * off the mat instead of sinking in.
 */
export const CLASSIC: TileSet = {
  id: 'classic',
  name: 'Classic',
  face: 0xfff6e3,
  faceShade: 0xeedfc2,
  outline: 0x24363c,
  back: 0x4cc6b2,
  backShade: 0x2a9484,
  backHighlight: 0xa6eedf,
  ink: 0x1d2b5a,
  red: 0xdb4436,
  green: 0x1a7444,
  blue: 0x2a62d0,
  accentA: 0xff7a6b,
  accentB: 0xc8f169,
  joker: 'jester',
  flower: 'daisy',
  backMotif: 'diamond',
  motif: 0xfff6e3,
  motifAlt: 0xff7a6b,
  unlock: venue,
}

/**
 * Mahjitos: the house cocktail. Lime-wheel Dots, mint-stalk Bams, Craks lettered like a cocktail
 * menu, a Cuban parrot for the 1 Bam, a cocktail umbrella and a palm for the dragons, an ice-cube
 * Soap and a mojito-glass joker. From the old Havana Patio set it keeps the warm sunlit faces, the
 * coral and lime, the hibiscus and the spearmint back with its awning and lime wheel.
 */
export const MAHJITOS: TileSet = {
  id: 'mahjitos',
  name: 'Mahjitos',
  face: 0xfff6e6,
  faceShade: 0xf1dcbc,
  outline: 0x24413a,
  back: 0x2fa673,
  backShade: 0x1c7a52,
  backHighlight: 0x8fe0b8,
  ink: 0x22304d,
  red: 0xe0412f,
  green: 0x17733f,
  blue: 0x1c66b8,
  accentA: 0xff6f61,
  accentB: 0xa6e04a,
  joker: 'mojito-glass',
  flower: 'hibiscus',
  backMotif: 'awning',
  motif: 0xfdf3dc,
  motifAlt: 0xc8ef6a,
  suits: MAHJITOS_SUITS,
  unlock: venue,
}

/**
 * Evergreen: the Pacific Northwest outdoors. Birch-bark faces, river-stone Dots, fir-tree Bams,
 * Craks on routed trail signs, a Steller's jay for the 1 Bam, trail-arrow winds, a campfire and a
 * sword fern for the dragons, a trillium and a Sasquatch footprint joker. The back is sage moss
 * with three firs, well off Rainier Lodge's forest-green mat.
 */
export const EVERGREEN: TileSet = {
  id: 'evergreen',
  name: 'Evergreen',
  face: 0xf7f2e2,
  faceShade: 0xe3d7b9,
  outline: 0x2a2118,
  back: 0x86a56c,
  backShade: 0x5c7a48,
  backHighlight: 0xc2d8a8,
  ink: 0x2a2116,
  red: 0xc4432c,
  green: 0x1f5c36,
  blue: 0x2c64b4,
  accentA: 0x8a5a32,
  accentB: 0xf8f6ee,
  joker: 'footprint',
  flower: 'trillium',
  backMotif: 'firs',
  faceTexture: 'birch',
  motif: 0x2d4a30,
  motifAlt: 0xf2f0e4,
  suits: EVERGREEN_SUITS,
  unlock: venue,
}

/**
 * Emerald City: Seattle in rain-gray and emerald. Raindrop Dots, skyline-tower Bams, Craks lettered
 * like a market sign, a gull on a piling for the 1 Bam, street-sign winds, the monorail and a ferry
 * for the dragons, a rain-streaked window for Soap, a dahlia and a flying-fish joker. Rain-gray
 * backs carry an emerald umbrella.
 */
export const EMERALD_CITY: TileSet = {
  id: 'emerald-city',
  name: 'Emerald City',
  face: 0xeef2f1,
  faceShade: 0xd2dbdb,
  outline: 0x1d2a30,
  back: 0x66767f,
  backShade: 0x46535b,
  backHighlight: 0xa3b2ba,
  ink: 0x1b2630,
  red: 0xd2393a,
  green: 0x08694a,
  blue: 0x2a5fb8,
  accentA: 0x8a9ba6,
  accentB: 0xffcf3a,
  joker: 'flying-fish',
  flower: 'dahlia',
  backMotif: 'rain',
  faceTexture: 'rain',
  motif: 0xd2dee2,
  motifAlt: 0x1aa774,
  suits: EMERALD_CITY_SUITS,
  unlock: venue,
}

/**
 * Neon: dark tiles drawn in thin glowing tubes of pink, cyan and violet (the old Night Lounge set,
 * whose neon martini sign, neon flower and martini back it keeps). Tube rings for Dots, tube
 * bamboo for Bams, a framed tube sign for Craks, tube letters, tube-outline dragons and a flamingo.
 */
export const NEON: TileSet = {
  id: 'neon',
  name: 'Neon',
  face: 0x1a1430,
  faceShade: 0x100c22,
  outline: 0x07050e,
  back: 0x5a2f94,
  backShade: 0x371c60,
  backHighlight: 0x9a6ae6,
  ink: 0xe4d8ff,
  red: 0xff4fa3,
  green: 0x3dffa8,
  blue: 0x45d0ff,
  accentA: 0xb46cff,
  accentB: 0xffe45c,
  joker: 'neon-sign',
  flower: 'neon',
  backMotif: 'martini',
  glyphFx: 'glow',
  glow: { blend: 'add' },
  motif: 0xff5ad8,
  motifAlt: 0x3dffa8,
  hi: 0xffffff,
  lo: 0x0c0a18,
  suits: NEON_SUITS,
  unlock: venue,
}

/**
 * Orbit: 1962 space-age, in orange and cream. Starburst Dots, rocket Bams, boomerang-backed Craks,
 * a rocket launch for the 1 Bam, an atom and a flying saucer for the dragons, a porthole Soap, an
 * atomic flower and a robot joker. Its lines glow softly. Burnt-orange backs carry a cream
 * starburst in a teal orbit, well off the Space Needle's orange mat.
 */
export const ORBIT: TileSet = {
  id: 'orbit',
  name: 'Orbit',
  face: 0xfff4de,
  faceShade: 0xf0dab2,
  outline: 0x3a2414,
  back: 0xa83a18,
  backShade: 0x782810,
  backHighlight: 0xd86a3c,
  ink: 0x2b2340,
  red: 0xe0521c,
  green: 0x0f705f,
  blue: 0x2a4cae,
  accentA: 0xff8a1e,
  accentB: 0x46c9b8,
  joker: 'robot',
  flower: 'starburst',
  backMotif: 'atomic',
  glyphFx: 'glow',
  glow: { blend: 'normal' },
  motif: 0xfff0d4,
  motifAlt: 0x46c9b8,
  suits: ORBIT_SUITS,
  unlock: venue,
}

/**
 * Old set ids and the sets that replaced them. tileSetById follows them, so a saved pick, or a
 * venue whose id was its set's id, still finds its set; settings.ts rewrites saved picks once.
 */
export const RENAMED_TILE_SETS: Readonly<Record<string, string>> = {
  'home-game': 'classic',
  'havana-patio': 'mahjitos',
  'night-lounge': 'neon',
  // The family's own sets' old ids, from private/ in the family build.
  ...family.renamedTileSets,
}

/** The id that replaced an old set id, or the id itself. */
export function currentTileSetId(id: string): string {
  return Object.hasOwn(RENAMED_TILE_SETS, id) ? RENAMED_TILE_SETS[id] : id
}

// ---------------------------------------------------------------------------------------------
// Signature sets, one per opponent (unlocked by finishing a Game Night ahead of them)

/**
 * Jimothy: galvanized-steel faces, trash-can-lid backs, his masked face, a flower in a tin can. His
 * suits are the alley's (styles/jimothy.ts): bottle-cap Dots, bendy-straw Bams, a crow with a stolen
 * fry, Craks on masking tape, winds on trash-can lids, an apple core, a compost cart and a milk crate.
 */
export const JIMOTHY: TileSet = {
  id: 'jimothy',
  name: 'Jimothy',
  face: 0xeef1f2,
  faceShade: 0xd2d8db,
  outline: 0x262b30,
  back: 0x9ba6ad,
  backShade: 0x67727a,
  backHighlight: 0xd5dde1,
  ink: 0x1f2328,
  red: 0xd0382e,
  green: 0x16603a,
  blue: 0x2a5cb4,
  accentA: 0x8e949c,
  accentB: 0xffc23c,
  joker: 'raccoon',
  flower: 'tin-can',
  backMotif: 'lid',
  faceTexture: 'steel',
  petal: 0xffb52a,
  suits: JIMOTHY_SUITS,
  unlock: beat('jimothy'),
}

/**
 * Cloudy: fluffy white, sky-blue backs with clouds, her own Samoyed smile, a cloud of hydrangea. Her
 * suits are the sky's (styles/cloudy.ts): cloud-puff Dots, lightning-bolt Bams, a bluebird on a cloud,
 * puffy wind letters, a hot-air balloon, a kite and a cloud-shaped Soap.
 */
export const CLOUDY: TileSet = {
  id: 'cloudy',
  name: 'Cloudy',
  face: 0xfbfdff,
  faceShade: 0xdae6f2,
  outline: 0x2c3e57,
  back: 0x6fb4e8,
  backShade: 0x4485bd,
  backHighlight: 0xc2e3fa,
  ink: 0x1f2f52,
  red: 0xdc4a52,
  green: 0x16774a,
  blue: 0x2462d0,
  accentA: 0x8ccaf2,
  accentB: 0xf0629e,
  joker: 'samoyed',
  flower: 'hydrangea',
  backMotif: 'clouds',
  petal: 0x7fa6ee,
  petalCenter: 0xb59af0,
  motif: 0xffffff,
  motifAlt: 0xd6e6f5,
  suits: CLOUDY_SUITS,
  unlock: beat('cloudy'),
}

/**
 * Little Pip: ruled paper and crayon, a lilac back with her smiling sun, a scribbled star. Her suits
 * are drawn in crayon (styles/pip.ts): colored-in circles, crayons for Bams, her pink bird, wobbly
 * Craks, rainbow winds, her red dragon, an apple tree and a wobbly frame for Soap.
 */
export const PIP: TileSet = {
  id: 'pip',
  name: 'Little Pip',
  face: 0xfffef8,
  faceShade: 0xe8e5d8,
  outline: 0x3a3048,
  back: 0xb98ae6,
  backShade: 0x8a5cc0,
  backHighlight: 0xdcc6f6,
  ink: 0x3a2d6e,
  red: 0xe63b35,
  green: 0x1a6e38,
  blue: 0x2f6ad8,
  accentA: 0xffc928,
  accentB: 0xff5fae,
  joker: 'scribble',
  flower: 'crayon',
  backMotif: 'scribble',
  faceTexture: 'ruled',
  glyphFx: 'crayon',
  motif: 0xffe04a,
  motifAlt: 0xff5fae,
  suits: PIP_SUITS,
  unlock: beat('pip'),
}

/**
 * Pearl 1937: an antique bone-and-bamboo set, as she learned on. Carved bone faces with the hand
 * painter's cinnabar, jade and indigo, honey bamboo backs with a deco fan carved in, deco joker and
 * lily. Its suits are engraved and painted in (styles/pearl.ts): ring Dots, bamboo cut in outline, a
 * peacock, a deco cartouche, honey-inlaid winds, her cameo, a teacup and a stepped deco Soap.
 */
export const PEARL: TileSet = {
  id: 'pearl',
  name: 'Pearl 1937',
  face: 0xf6ecd2,
  faceShade: 0xe0cfa8,
  outline: 0x3b2410,
  back: 0xd39a48,
  backShade: 0x9c6a2a,
  backHighlight: 0xf2c87e,
  ink: 0x2a170b,
  red: 0xb82a1c,
  green: 0x104e2c,
  blue: 0x1d3f8c,
  accentA: 0x1f6b52,
  accentB: 0xe6a83c,
  joker: 'deco',
  flower: 'deco',
  backMotif: 'bamboo',
  faceTexture: 'bone',
  glyphFx: 'carved',
  motif: 0x8a5a22,
  motifAlt: 0xf7d79a,
  suits: PEARL_SUITS,
  unlock: beat('pearl'),
}

/**
 * Grandmaster Lin: carved jade faces, mottled imperial jade backs with a gold cash coin. Her suits
 * are brushwork (styles/lin.ts): cash-coin Dots, painted bamboo, a red-crowned crane, Craks on a red
 * seal, the winds as 東 南 西 北, the dragons as 中 and 發, and a hanging scroll for Soap.
 */
export const LIN: TileSet = {
  id: 'lin',
  name: 'Grandmaster Lin',
  face: 0xd5eedb,
  faceShade: 0xb2d6bb,
  outline: 0x123326,
  back: 0x52b886,
  backShade: 0x2c8a5e,
  backHighlight: 0x9fe0bf,
  ink: 0x10241a,
  red: 0xb8261c,
  green: 0x0f5430,
  blue: 0x1d4596,
  accentA: 0xd2392d,
  accentB: 0xe8b84a,
  joker: 'jade-disc',
  flower: 'plum',
  backMotif: 'coin',
  faceTexture: 'jade',
  glyphFx: 'carved',
  motif: 0xc4f0d8,
  motifAlt: 0x1f6e48,
  suits: LIN_SUITS,
  unlock: beat('lin'),
}

/**
 * Web: flannel plaid backs, his big glasses and hearing aid on the joker, a garden tulip. His suits
 * are flannel and checkers (styles/web.ts): checker-piece Dots, plaid Bams, a duck decoy, stitched
 * Craks, checkerboard winds, his flannel shirt, a checkerboard and his glasses for Soap.
 */
export const WEB: TileSet = {
  id: 'web',
  name: 'Web',
  face: 0xfbf3e2,
  faceShade: 0xe7dac0,
  outline: 0x2b2321,
  back: 0xb3332e,
  backShade: 0x7a1e1b,
  backHighlight: 0xd9645c,
  ink: 0x232a3d,
  red: 0xc9352c,
  green: 0x1a5c34,
  blue: 0x2a58aa,
  accentA: 0xb9c3d0,
  accentB: 0x5fc4e8,
  joker: 'web',
  flower: 'tulip',
  backMotif: 'plaid',
  petal: 0xe8543a,
  motif: 0x2b1716,
  motifAlt: 0xf0c75a,
  suits: WEB_SUITS,
  unlock: beat('web'),
}

/**
 * Gary: perfectly normal beige. The joke is that it's boring, suits included (styles/gary.ts): flat
 * discs and bars, a perfectly normal pigeon, Craks filled in like a form, keyboard-key winds, a
 * stapler, an office plant and a HELLO name tag for Soap.
 */
export const GARY: TileSet = {
  id: 'gary',
  name: 'Gary',
  face: 0xefe6d2,
  faceShade: 0xdccfb4,
  outline: 0x4a4338,
  back: 0xc9b896,
  backShade: 0xa6957a,
  backHighlight: 0xddd0b4,
  ink: 0x2f2c27,
  red: 0xbc4232,
  green: 0x26583a,
  blue: 0x33579a,
  accentA: 0xb89c6e,
  accentB: 0x8a7a5c,
  joker: 'plain',
  flower: 'daisy',
  backMotif: 'plain',
  petal: 0xb08a58,
  suits: GARY_SUITS,
  unlock: beat('gary'),
}

/**
 * Rhonda Rush: bubblegum faces, hot pink backs with the jammer's star, her skate, a tattoo rose. Her
 * suits are roller derby (styles/rhonda.ts): skate-wheel Dots, striped knee socks, a hummingbird,
 * jersey Craks, winds on the jammer's star, her helmet, a whistle and the track's oval for Soap.
 */
export const RHONDA: TileSet = {
  id: 'rhonda',
  name: 'Rhonda Rush',
  face: 0xfff0f6,
  faceShade: 0xf2d2e2,
  outline: 0x2a1f33,
  back: 0xff4f9a,
  backShade: 0xc22d70,
  backHighlight: 0xff9dc9,
  ink: 0x251d3d,
  red: 0xdc2640,
  green: 0x0a6a4e,
  blue: 0x2a52d8,
  accentA: 0xff4f9a,
  accentB: 0x2fd4d0,
  petal: 0xf23a86,
  joker: 'skate',
  flower: 'rose',
  backMotif: 'derby',
  faceTexture: 'pinstripe',
  motif: 0x2a1f33,
  motifAlt: 0xfff06a,
  suits: RHONDA_SUITS,
  unlock: beat('rhonda'),
}

/**
 * Biscuit: a puppy's cream and red, paw-print backs, a bone joker, a sunflower. His suits are kibble,
 * bones and chew toys (styles/biscuit.ts): tennis-ball Dots, bone Bams, a rubber chicken, a bone name
 * tag, frisbee winds, a fire hydrant, a doghouse and an empty dog bed for Soap.
 */
export const BISCUIT: TileSet = {
  id: 'biscuit',
  name: 'Biscuit',
  face: 0xfff0dc,
  faceShade: 0xf0d3b2,
  outline: 0x3d2a22,
  back: 0xe0483c,
  backShade: 0xa62e26,
  backHighlight: 0xff8b7c,
  ink: 0x2e2433,
  red: 0xd03a2c,
  green: 0x18643a,
  blue: 0x2a58c0,
  accentA: 0xfff8ea,
  accentB: 0x4fb4ff,
  joker: 'bone',
  flower: 'sunflower',
  backMotif: 'paws',
  faceTexture: 'speckle',
  motif: 0xffd2c6,
  suits: BISCUIT_SUITS,
  unlock: beat('biscuit'),
}

/**
 * Bubbles: rippling water faces, a blue back full of bubbles, a fish in a bubble, a lotus. Her suits
 * are bubbles, fish and coral (styles/bubbles.ts): bubble Dots, kelp Bams, a seahorse, rippling Craks,
 * winds in a bubble, red coral, a pufferfish and an empty tank for Soap.
 */
export const BUBBLES: TileSet = {
  id: 'bubbles',
  name: 'Bubbles',
  face: 0xe8f7fc,
  faceShade: 0xc6e3ee,
  outline: 0x15384f,
  back: 0x3a9fd6,
  backShade: 0x2273a6,
  backHighlight: 0x8fd4f6,
  ink: 0x14304f,
  red: 0xdc4632,
  green: 0x137050,
  blue: 0x1e58b8,
  accentA: 0xff8a3d,
  accentB: 0x63b9e6,
  joker: 'bubble',
  flower: 'lotus',
  backMotif: 'bubbles',
  faceTexture: 'ripple',
  motif: 0xc8eeff,
  motifAlt: 0xff8a3d,
  suits: BUBBLES_SUITS,
  unlock: beat('bubbles'),
}

/**
 * Professor Hoot: parchment faces, a leather binding with a gilt owl, Hoot himself, a thistle. His
 * suits are the library's (styles/hoot.ts): wax-seal Dots, book-spine Bams, a quill in its inkwell, an
 * open book, illuminated winds, a leather volume, a banker's lamp and a chalkboard for Soap.
 */
export const HOOT: TileSet = {
  id: 'hoot',
  name: 'Professor Hoot',
  face: 0xf3e5c6,
  faceShade: 0xdac6a0,
  outline: 0x2e1c12,
  back: 0x8a4428,
  backShade: 0x5a2a1c,
  backHighlight: 0xb86e48,
  ink: 0x2a1c13,
  red: 0xbc3a2c,
  green: 0x1f4e30,
  blue: 0x2b4a8e,
  accentA: 0x9c6b45,
  accentB: 0xf3e0bc,
  joker: 'owl',
  flower: 'thistle',
  backMotif: 'leather',
  faceTexture: 'parchment',
  petal: 0x9a5aa8,
  motif: 0xe0bc62,
  suits: HOOT_SUITS,
  unlock: beat('hoot'),
}

/**
 * Captain Shell: hard-hat yellow faces, hazard-stripe backs, the captain in his hat, a desert bloom.
 * His suits are the building site's (styles/shell.ts): hex-nut Dots and a tortoise shell, traffic
 * cones, a construction crane, stenciled Craks, work-zone winds, a stop sign, a hard hat and a frame
 * of hazard stripes for Soap.
 */
export const SHELL: TileSet = {
  id: 'shell',
  name: 'Captain Shell',
  face: 0xffe85e,
  faceShade: 0xf0c83a,
  outline: 0x1d1d20,
  back: 0x2a2a2e,
  backShade: 0x151517,
  backHighlight: 0x5c5c63,
  ink: 0x1d1d20,
  red: 0xc0201a,
  green: 0x125a2c,
  blue: 0x1c42a0,
  accentA: 0xff7518,
  accentB: 0xffffff,
  joker: 'tortoise',
  flower: 'prickly-pear',
  backMotif: 'hazard',
  petal: 0xf0507a,
  motif: 0xffd21a,
  suits: SHELL_SUITS,
  unlock: beat('shell'),
}

/**
 * Archie: a blue merle corgi. Merle marble backs with a white blaze, teal harness accents. His suits
 * are paw prints and herding (styles/archie.ts): paw Dots, shepherd's crooks, a sheep, winds on a big
 * paw, a barn, a tractor and a fenced pen for Soap.
 */
export const ARCHIE: TileSet = {
  id: 'archie',
  name: 'Archie',
  face: 0xf5f8fb,
  faceShade: 0xd6dfe7,
  outline: 0x25303a,
  back: 0x8796a6,
  backShade: 0x56636f,
  backHighlight: 0xc3ced8,
  ink: 0x1c2733,
  red: 0xd4403a,
  green: 0x10664a,
  blue: 0x2a60c8,
  accentA: 0x14a89a,
  accentB: 0x9fe0ff,
  joker: 'corgi',
  flower: 'dandelion',
  backMotif: 'merle',
  faceTexture: 'merle',
  motif: 0x272c33,
  motifAlt: 0xdfe5ea,
  suits: ARCHIE_SUITS,
  unlock: beat('archie'),
}

/**
 * Leo: a miniature Doberman, black and rust, who believes he's a lion. His joker wears the mane, and
 * so do his suits (styles/leo.ts): maned-face Dots, tufted tails, a crown, a mane's fringe on the
 * Craks, maned winds, a circus pedestal, an acacia and the lion's hoop for Soap.
 */
export const LEO: TileSet = {
  id: 'leo',
  name: 'Leo',
  face: 0xf4dcc0,
  faceShade: 0xdcbb96,
  outline: 0x1a1517,
  back: 0x232026,
  backShade: 0x111013,
  backHighlight: 0x56505c,
  ink: 0x1d1719,
  red: 0xc0331f,
  green: 0x1d5e36,
  blue: 0x2a4ea8,
  accentA: 0xc8652a,
  accentB: 0xcfd3d8,
  joker: 'min-pin',
  flower: 'tiger-lily',
  backMotif: 'eyebrows',
  petal: 0xe0621c,
  motif: 0xc8652a,
  motifAlt: 0x9a2a1c,
  suits: LEO_SUITS,
  unlock: beat('leo'),
}

// The seven newcomers (docs/plan-qol.md, Q9): their cast entries arrive in a later chunk, so these
// sets wait on ids the cast doesn't list yet. Each draws its own suits, honors and material.

/**
 * Vizige: wheat-paste posters. Gray-blue photocopy paper with torn edges and tape, and suits
 * stenciled in spray paint that drips: a "?" cut out of the 1 Dot, a crow for the 1 Bam, Craks on a
 * taped-up flyer, stencil winds, a spray can and a big "?" for the dragons, a blank poster for Soap,
 * a paste-up head with a "?" for the joker, a taped-on wheat stalk, and a "?" poster pasted over
 * old scraps on a slate wall.
 */
export const VIZIGE: TileSet = {
  id: 'vizige',
  name: 'Vizige',
  face: 0xe4eaf0,
  faceShade: 0xc5cfdb,
  outline: 0x262c38,
  back: 0x4f6079,
  backShade: 0x35425a,
  backHighlight: 0x8495ae,
  ink: 0x222833,
  red: 0xc23a3a,
  green: 0x235c3c,
  blue: 0x2c56a6,
  accentA: 0xeadcae,
  accentB: 0xd9a441,
  joker: 'paste-up',
  flower: 'wheat',
  backMotif: 'paste-up',
  faceTexture: 'paste-up',
  motif: 0xe4eaf0,
  motifAlt: 0x252b37,
  suits: VIZIGE_SUITS,
  unlock: beat('vizige'),
}

/**
 * The Troll: mossy granite faces, bridge-girder backs, pebbles and moss everywhere. Cobblestone
 * Dots and a holed troll stone for the 1 Dot, cairn Bams, a billy goat on a plank bridge for the
 * 1 Bam, Craks carved in a stone, winds carved in mossy boulders, a toadstool and a cushion of moss
 * for the dragons, a girder arch for Soap, the troll peeking from under the girder for the joker,
 * and an edelweiss.
 */
export const TROLL: TileSet = {
  id: 'troll',
  name: 'The Troll',
  face: 0xe1e2da,
  faceShade: 0xc3c5ba,
  outline: 0x262a26,
  back: 0x56603a,
  backShade: 0x3b4326,
  backHighlight: 0x8a9660,
  ink: 0x1c201c,
  red: 0xb8452a,
  green: 0x2f5a22,
  blue: 0x2f5590,
  accentA: 0x6b9838,
  accentB: 0x8e9295,
  joker: 'troll',
  flower: 'edelweiss',
  backMotif: 'girder',
  faceTexture: 'stone',
  motif: 0x8393a0,
  motifAlt: 0x9dc65a,
  suits: TROLL_SUITS,
  unlock: beat('troll'),
}

/**
 * The Bigfoot: a bright, flat mural painted on brick, plum shadows and no outlines. Bullseye Dots
 * and a sunburst for the 1 Dot, paintbrush Bams, a mural raven for the 1 Bam, Craks under a banner,
 * mural letters with teal shadows, a sunset and pines for the dragons, a camera viewfinder for Soap,
 * a striding sasquatch, fireweed, and a footprint between two pines on a plum back.
 */
export const BIGFOOT: TileSet = {
  id: 'bigfoot',
  name: 'The Bigfoot',
  face: 0xfff1cc,
  faceShade: 0xf0d9a2,
  outline: 0x3a1f30,
  back: 0x9a3d6c,
  backShade: 0x6c2a4c,
  backHighlight: 0xd06e9c,
  ink: 0x2c1a2a,
  red: 0xe0442e,
  green: 0x0e6e4c,
  blue: 0x2d5fd0,
  accentA: 0xf4a03a,
  accentB: 0x2fc4b0,
  joker: 'sasquatch',
  flower: 'fireweed',
  backMotif: 'track',
  faceTexture: 'brick',
  motif: 0xffc58a,
  motifAlt: 0x2fc4b0,
  suits: BIGFOOT_SUITS,
  unlock: beat('bigfoot'),
}

/**
 * Dr. Frazzle Heron: a radio studio in mahogany and wine. Ivory damask faces, pointer-knob Dots and
 * a tuning dial for the 1 Dot, wine-bottle Bams, a heron in the reeds for the 1 Bam, Craks on a lit
 * ON AIR sign, Didone winds over a claret rule, a glass of red and the analyst's couch for the
 * dragons, a cathedral radio for Soap, a heron in headphones, an orchid, and a studio microphone on
 * a mahogany back.
 */
export const FRAZZLE: TileSet = {
  id: 'frazzle',
  name: 'Dr. Frazzle Heron',
  face: 0xf8f0e2,
  faceShade: 0xe6d6bc,
  outline: 0x2e1a16,
  back: 0x6a2330,
  backShade: 0x46161f,
  backHighlight: 0x9a4652,
  ink: 0x2a1612,
  red: 0xa82638,
  green: 0x1f4a30,
  blue: 0x2b4a96,
  accentA: 0x9a5a3a,
  accentB: 0xc8a0d8,
  joker: 'heron',
  flower: 'orchid',
  backMotif: 'microphone',
  faceTexture: 'damask',
  petal: 0xf2d8ee,
  petalCenter: 0xa82638,
  motif: 0xd2d6de,
  motifAlt: 0x9a5a3a,
  suits: FRAZZLE_SUITS,
  unlock: beat('frazzle'),
}

/**
 * Ike Isotope, Professor of Science: the lab. Graph-paper faces, round-bottom flask Dots and a big
 * bubbling flask for the 1 Dot, test-tube Bams, a drinking-bird toy for the 1 Bam, Craks in a
 * periodic-table cell, ball-and-stick molecule winds, an Erlenmeyer flask and a double helix for the
 * dragons, a microscope slide for Soap, a beaker joker in his bow tie, a flower in a test tube, and
 * a white atom on a cobalt blueprint back.
 */
export const IKE: TileSet = {
  id: 'ike',
  name: 'Ike Isotope',
  face: 0xf5fafa,
  faceShade: 0xd6e4e6,
  outline: 0x1c2a36,
  back: 0x2d5bb5,
  backShade: 0x1e3f82,
  backHighlight: 0x6f95e0,
  ink: 0x18223e,
  red: 0xd8352c,
  green: 0x0c6a3e,
  blue: 0x1f5fc8,
  accentA: 0xf2602c,
  accentB: 0x7fd8e8,
  joker: 'beaker',
  flower: 'test-tube',
  backMotif: 'atom',
  faceTexture: 'graph',
  motif: 0xf5fafa,
  motifAlt: 0xffc23a,
  suits: IKE_SUITS,
  unlock: beat('ike'),
}

/**
 * Captain Kapow: a comic book. Ben-Day newsprint faces, comic-shaded halftone Dots and a ball
 * zooming in for the 1 Dot, lightning-bolt Bams, a masked bird in a red cape for the 1 Bam, Craks
 * in a POW burst, winds in speech balloons, a flying fist and a guitar amp for the dragons, a blank
 * panel for Soap, an electric guitar joker, a pop-art poppy, and a yellow bolt on a halftone purple
 * back. His own emblem, no bat.
 */
export const KAPOW: TileSet = {
  id: 'kapow',
  name: 'Captain Kapow',
  face: 0xfdf5e0,
  faceShade: 0xecdcb8,
  outline: 0x141018,
  back: 0x7040c8,
  backShade: 0x4c2a90,
  backHighlight: 0xa47ae8,
  ink: 0x15101c,
  red: 0xe02a30,
  green: 0x136a2c,
  blue: 0x1f4fd0,
  accentA: 0xffd23c,
  accentB: 0xd83a3e,
  joker: 'guitar',
  flower: 'poppy',
  backMotif: 'lightning',
  faceTexture: 'halftone',
  motif: 0xffd23c,
  motifAlt: 0xe02a30,
  suits: KAPOW_SUITS,
  unlock: beat('kapow'),
}

/**
 * Comrade Lenin: the brown-bronze statue. Rain-streaked patina faces, beveled star Dots and an
 * eight-rayed order for the 1 Dot, fluted-column Bams, a pigeon on a plinth for the 1 Bam, Craks on
 * a granite block, bronze pennants on polished poles for the winds, a red star and a lit fir for the
 * dragons, an empty plinth for Soap, the bust in holiday lights for the joker, a string-lights
 * flower, and a granite plinth under its red star on the back. The bronze is his portrait's.
 */
export const LENIN: TileSet = {
  id: 'lenin',
  name: 'Comrade Lenin',
  face: 0xeee1d7,
  faceShade: 0xd6c3b6,
  outline: 0x2c1f1f,
  back: 0x957264,
  backShade: 0x654943,
  backHighlight: 0xc79f8a,
  ink: 0x231816,
  red: 0xc4222c,
  green: 0x1d5a40,
  blue: 0x2a4c9e,
  accentA: 0xb07c3c,
  accentB: 0xffd84a,
  joker: 'bust',
  flower: 'string-lights',
  backMotif: 'plinth',
  faceTexture: 'patina',
  motif: 0x9a958f,
  motifAlt: 0xc4222c,
  suits: LENIN_SUITS,
  unlock: beat('lenin'),
}

// ---------------------------------------------------------------------------------------------
// Milestone sets

/**
 * First jokerless Mah Jongg: pure white porcelain drawn in hairlines, a mint touch in each. Ring
 * Dots with a mint seed, washed-stalk Bams, a swan for the 1 Bam, Craks in a red cartouche, winds
 * in a roundel, a meiping vase and a ginger jar for the dragons, a single mint leaf, lily of the
 * valley.
 */
export const FIRST_JOKERLESS: TileSet = {
  id: 'first-jokerless',
  name: 'Purist',
  face: 0xffffff,
  faceShade: 0xe0ece6,
  outline: 0x2c4a40,
  back: 0xf2f7f4,
  backShade: 0xc2d6cc,
  backHighlight: 0xffffff,
  ink: 0x1d3832,
  red: 0xd8433a,
  green: 0x0f6a42,
  blue: 0x2a62d0,
  accentA: 0x3cc28a,
  accentB: 0x1f8a5e,
  joker: 'mint-sprig',
  flower: 'lily-of-the-valley',
  backMotif: 'purist',
  motif: 0x3cb882,
  motifAlt: 0x1f8a5e,
  suits: PURIST_SUITS,
  unlock: milestone('first-jokerless'),
}

/**
 * Ten Mah Jonggs: green bottle glass with a mint leaf and soda bubbles. Bubble Dots, bendy-straw
 * Bams, a hummingbird for the 1 Bam, Craks on a soda label, winds on bottle caps, cherries and a
 * lime wedge for the dragons, an empty glass for Soap, your tenth mojito, lime blossom.
 */
export const TEN_MAHJONGGS: TileSet = {
  id: 'ten-mahjongs',
  name: 'Ten Mojitos',
  face: 0xe2f5e4,
  faceShade: 0xbfe0c4,
  outline: 0x184a2f,
  back: 0x1f8c50,
  backShade: 0x146238,
  backHighlight: 0x6fd096,
  ink: 0x14372a,
  red: 0xcc3a2c,
  green: 0x0f5a30,
  blue: 0x225ab0,
  accentA: 0xa8e04a,
  accentB: 0x2e9e57,
  joker: 'mojito',
  flower: 'lime-blossom',
  backMotif: 'mint-glass',
  faceTexture: 'glass',
  petal: 0xffffff,
  petalCenter: 0xffd84a,
  motif: 0xa8e86a,
  motifAlt: 0xd8f5de,
  suits: TEN_MOJITOS_SUITS,
  unlock: milestone('ten-mahjongs'),
}

/**
 * Beat everyone: deep polished gold, embossed glyphs. Cut-gem Dots, medal-ribbon Bams, a peacock
 * for the 1 Bam, Craks on a red enamel shield, crowned winds, a trophy and a laurel wreath for the
 * dragons, an ornate frame for Soap, sparkles, a golden chrysanthemum.
 */
export const GOLD: TileSet = {
  id: 'gold',
  name: 'Solid Gold',
  face: 0xf3c95e,
  faceShade: 0xd29c2e,
  outline: 0x4a2f08,
  back: 0xc08a1c,
  backShade: 0x86600e,
  backHighlight: 0xf7dc84,
  ink: 0x3a2405,
  red: 0xa01e12,
  green: 0x123f1c,
  blue: 0x1a3478,
  accentA: 0xfffbe6,
  accentB: 0xb8860b,
  joker: 'sparkle',
  flower: 'chrysanthemum',
  backMotif: 'sparkles',
  faceTexture: 'brushed',
  glyphFx: 'emboss',
  petal: 0xffe9a0,
  petalCenter: 0xc8820e,
  motif: 0xfff4c2,
  motifAlt: 0x86600e,
  suits: GOLD_SUITS,
  unlock: milestone('beat-all'),
}

// ---------------------------------------------------------------------------------------------
// Achievement sets (the achievements themselves arrive later; these ids are theirs)

/**
 * Peppermint: a winter set. Frosty faces, peppermint-swirl Dots, candy-cane Bams, a cardinal for the
 * 1 Bam, Craks on a gift tag, snow-capped winds, a glass ornament and holly for the dragons, a
 * snowflake for Soap, candy-swirl backs, a snowman joker, a poinsettia.
 */
export const PEPPERMINT: TileSet = {
  id: 'peppermint',
  name: 'Peppermint',
  face: 0xfcfdff,
  faceShade: 0xdbe6f0,
  outline: 0x2a2f45,
  back: 0xd9263a,
  backShade: 0x9a1828,
  backHighlight: 0xff7a86,
  ink: 0x1b2440,
  red: 0xd92436,
  green: 0x0f6a3e,
  blue: 0x2459c8,
  accentA: 0xd92436,
  accentB: 0x3a8a5c,
  joker: 'snowman',
  flower: 'poinsettia',
  backMotif: 'peppermint',
  faceTexture: 'frost',
  petal: 0xd92436,
  petalCenter: 0xffd23a,
  motif: 0xfff8f8,
  motifAlt: 0x2f8a52,
  suits: PEPPERMINT_SUITS,
  unlock: achievement('winter-night', 'Finish a Game Night in December.'),
}

/**
 * Arcade: a coin-op cabinet. Bezel-white faces, pixel-block Dots, joystick Bams, a doubled-pixel
 * bird for the 1 Bam, drop-shadow Craks, D-pad winds, a pixel heart and the player's ship for the
 * dragons, the coin door for Soap, and a marquee and a pixel alien on the backs.
 */
export const ARCADE: TileSet = {
  id: 'arcade',
  name: 'Arcade',
  face: 0xf6f4ff,
  faceShade: 0xd8d2ee,
  outline: 0x15112e,
  back: 0x221a52,
  backShade: 0x120d30,
  backHighlight: 0x4a3c9a,
  ink: 0x15112e,
  red: 0xec2449,
  green: 0x0a6a38,
  blue: 0x2850e6,
  accentA: 0x3cf06e,
  accentB: 0xff3fb4,
  joker: 'invader',
  flower: 'pixel',
  backMotif: 'arcade',
  petal: 0xff3fb4,
  petalCenter: 0xffe23a,
  motif: 0x3cf06e,
  motifAlt: 0xffe23a,
  suits: ARCADE_SUITS,
  unlock: achievement('high-score', 'Win three games in a row in one Game Night.'),
}

/**
 * Greenhouse: a potting-shed set. Squash Dots, potted-seedling Bams, a robin on a flowerpot for the
 * 1 Bam, Craks on a seed packet, sprouting winds, a tomato and a monstera leaf for the dragons, a
 * glass cloche for Soap, terracotta backs with a sprout, a grumpy-happy cactus, a succulent.
 */
export const GREENHOUSE: TileSet = {
  id: 'greenhouse',
  name: 'Greenhouse',
  face: 0xfbf7ea,
  faceShade: 0xe6dcc0,
  outline: 0x3a2a1e,
  back: 0xc8653e,
  backShade: 0x8e4226,
  backHighlight: 0xeb9670,
  ink: 0x22301e,
  red: 0xc8382a,
  green: 0x175a2c,
  blue: 0x2c58b0,
  accentA: 0x5aa45a,
  accentB: 0xf27aa0,
  joker: 'cactus',
  flower: 'succulent',
  backMotif: 'terracotta',
  petal: 0x8cc4a4,
  petalCenter: 0xe87a9a,
  motif: 0x7cc46a,
  motifAlt: 0xf6e2c8,
  suits: GREENHOUSE_SUITS,
  unlock: achievement('green-thumb', 'Win a Mah Jongg using only Bams and honors.'),
}

/**
 * Starry Night: crescent-moon Dots, falling-star Bams, a bird asleep on the moon for the 1 Bam,
 * Craks and winds under swirls of sky, a swirling sun and a cypress for the dragons, a telescope for
 * Soap, midnight-blue backs with a crescent moon and stars, a sleepy moon, a moonflower.
 */
export const STARRY_NIGHT: TileSet = {
  id: 'starry-night',
  name: 'Starry Night',
  face: 0xfaf7ec,
  faceShade: 0xe2dcc6,
  outline: 0x141a38,
  back: 0x223472,
  backShade: 0x141f4a,
  backHighlight: 0x4a62b0,
  ink: 0x141a38,
  red: 0xd23a3a,
  green: 0x16683c,
  blue: 0x2554c4,
  accentA: 0xffd65a,
  accentB: 0x8a9ae0,
  joker: 'moon',
  flower: 'moonflower',
  backMotif: 'stars',
  petal: 0xffffff,
  petalCenter: 0xfff0a0,
  motif: 0xffd65a,
  motifAlt: 0xcfd8ff,
  suits: STARRY_NIGHT_SUITS,
  unlock: achievement('night-owl', 'Finish a Game Night after midnight.'),
}

/**
 * Every set, in menu order: the family's own sets first (from private/, in the family build only),
 * then the six style sets, then one per opponent (the cast, then the seven newcomers), then
 * milestones, then achievements.
 */
export const TILE_SETS: TileSet[] = [
  ...family.tileSets,
  CLASSIC,
  MAHJITOS,
  EVERGREEN,
  EMERALD_CITY,
  NEON,
  ORBIT,
  JIMOTHY,
  CLOUDY,
  PIP,
  PEARL,
  LIN,
  WEB,
  GARY,
  RHONDA,
  BISCUIT,
  BUBBLES,
  HOOT,
  SHELL,
  ARCHIE,
  LEO,
  VIZIGE,
  TROLL,
  BIGFOOT,
  FRAZZLE,
  IKE,
  KAPOW,
  LENIN,
  FIRST_JOKERLESS,
  TEN_MAHJONGGS,
  GOLD,
  PEPPERMINT,
  ARCADE,
  GREENHOUSE,
  STARRY_NIGHT,
]

const BY_ID = new Map(TILE_SETS.map((s) => [s.id, s]))

/** The set with this id (or with the id that replaced it), or undefined, say for a set this build lacks. */
export function tileSetById(id: string): TileSet | undefined {
  return BY_ID.get(currentTileSetId(id))
}
