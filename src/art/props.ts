import { createImage, stamp, type PixelImage } from './pixels'

/** A little mojito glass (12 x 16): the win token in count-wins Game Nights. */
export function mojitoGlass(virgin = false): PixelImage {
  const img = createImage(12, 16)
  stamp(
    img,
    0,
    0,
    [
      '.......gg...',
      '......gGg...',
      '.ooooooooo..',
      '.owwwwwwwo..',
      '.owLLwiwwo.y',
      '.owLmmwwwoyy',
      '.owwmiiwwo.y',
      '.owimmwiwo..',
      '.owwwwmwwo..',
      '.owiwwwwwo..',
      '.owwwmwiwo..',
      '.owwwwwwwo..',
      '..owwwwwo...',
      '..ooooooo...',
      '...........',
      '...........',
    ],
    {
      o: 0x1d2b33,
      w: virgin ? 0xe9fbf3 : 0xd8f5e8,
      i: 0xffffff,
      m: 0x2f9e5b,
      L: 0xc8f169,
      g: 0x3fae8a,
      G: 0x9ee6c4,
      y: 0xc8f169,
    },
  )
  return img
}

/** A mint leaf (5 x 4) for the Mah Jongg burst. */
export function mintLeaf(): PixelImage {
  const img = createImage(5, 4)
  stamp(img, 0, 0, ['.mm..', 'mMMm.', '.mmMm', '...m.'], { m: 0x2f9e5b, M: 0x6fd08c })
  return img
}

/** A lime wedge (6 x 5) for the Mah Jongg burst. */
export function limeWedge(): PixelImage {
  const img = createImage(6, 5)
  stamp(img, 0, 0, ['..oo..', '.oLLo.', 'oLlLLo', 'oLLlLo', '.oooo.'], { o: 0x5c8a1f, L: 0xc8f169, l: 0xf3ffd0 })
  return img
}
