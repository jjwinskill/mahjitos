/**
 * Plain pixel images, drawn in code. Pure data (no DOM), so the same art renders in the browser
 * (as canvases and PixiJS textures) and in Node scripts (as PNG previews).
 */
export interface PixelImage {
  w: number
  h: number
  /** RGBA, row by row. */
  data: Uint8ClampedArray
}

/** A color as 0xRRGGBB, or with alpha as 0xRRGGBBAA when `alpha` helpers are used. */
export type Rgb = number

export function createImage(w: number, h: number): PixelImage {
  return { w, h, data: new Uint8ClampedArray(w * h * 4) }
}

export function setPixel(img: PixelImage, x: number, y: number, color: Rgb, alpha = 255): void {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return
  const i = (y * img.w + x) * 4
  img.data[i] = (color >> 16) & 0xff
  img.data[i + 1] = (color >> 8) & 0xff
  img.data[i + 2] = color & 0xff
  img.data[i + 3] = alpha
}

export function fillRect(img: PixelImage, x: number, y: number, w: number, h: number, color: Rgb, alpha = 255): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPixel(img, xx, yy, color, alpha)
}

/**
 * Stamps a bitmap: one string per row; '.' or ' ' is transparent, any other character is looked
 * up in the palette (missing characters use `fallback`).
 */
export function stamp(
  img: PixelImage,
  x: number,
  y: number,
  rows: readonly string[],
  palette: Record<string, Rgb>,
  fallback?: Rgb,
): void {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const ch = row[dx]
      if (ch === '.' || ch === ' ') continue
      const color = palette[ch] ?? fallback
      if (color !== undefined) setPixel(img, x + dx, y + dy, color)
    }
  })
}

/** Copies `src` onto `dst` at (x, y), skipping transparent pixels. */
export function blit(dst: PixelImage, src: PixelImage, x: number, y: number): void {
  for (let sy = 0; sy < src.h; sy++)
    for (let sx = 0; sx < src.w; sx++) {
      const i = (sy * src.w + sx) * 4
      if (src.data[i + 3] === 0) continue
      const color = (src.data[i] << 16) | (src.data[i + 1] << 8) | src.data[i + 2]
      setPixel(dst, x + sx, y + sy, color, src.data[i + 3])
    }
}

/** Nearest-neighbor upscale by an integer factor. */
export function scaleUp(img: PixelImage, factor: number): PixelImage {
  const out = createImage(img.w * factor, img.h * factor)
  for (let y = 0; y < out.h; y++)
    for (let x = 0; x < out.w; x++) {
      const si = (Math.floor(y / factor) * img.w + Math.floor(x / factor)) * 4
      const di = (y * out.w + x) * 4
      out.data[di] = img.data[si]
      out.data[di + 1] = img.data[si + 1]
      out.data[di + 2] = img.data[si + 2]
      out.data[di + 3] = img.data[si + 3]
    }
  return out
}

/** Browser only: the image as a canvas. */
export function toCanvas(img: PixelImage): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = img.w
  canvas.height = img.h
  const ctx = canvas.getContext('2d')!
  const data = new ImageData(img.w, img.h)
  data.data.set(img.data)
  ctx.putImageData(data, 0, 0)
  return canvas
}
