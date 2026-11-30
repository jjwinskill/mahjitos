/**
 * Traces a large pixel-art portrait (for example one made with ChatGPT, whose "pixels" are uneven)
 * into a 40x40 tone map for src/art/portraits.ts: one letter per pixel, '.' for transparent.
 *
 * - The background must be transparent, or (with --bg flood) a pale gray or white one, such as a
 *   checkerboard painted into the image, which is flood-filled from the edges up to the outline.
 *   The image's own dark outline is dropped (the head is shrunk by --outline pixels) and the game
 *   draws a clean 1px outline instead.
 * - The head is scaled so its height fills rows --top to --bottom, centered left to right.
 * - Each cell takes the most common palette color among its pixels (--mode avg uses the nearest
 *   tone to the cell's average brightness instead). --auto N picks an N-color palette from the head
 *   itself (k-means), named a, b, c... from darkest to lightest, and prints it.
 * - macOS only: it uses sips to read WebP, PNG or JPEG.
 *
 * Usage: node scripts/trace-portrait.mjs <image> [--top 1] [--bottom 38] [--outline 22] [--mode mode]
 *          [--palette w=f1f4f7,l=c2cad4,m=8893a3,d=4f5868,k=1d2129 | --auto 8] [--bg alpha|flood]
 * Prints the rows as TypeScript string literals. Clean up the result by hand: ears, stray pixels,
 * and the eyes, brows and mouth, which the face function stamps per mood.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback }
const file = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')))
if (!file) throw new Error('Usage: node scripts/trace-portrait.mjs <image> [--top 1] [--bottom 38] [--outline 22] [--mode mode|avg] [--palette ...]')
const top = +opt('top', '1'), bottom = +opt('bottom', '38'), R = +opt('outline', '22'), mode = opt('mode', 'mode')
const bg = opt('bg', 'alpha'), auto = +opt('auto', '0')
let PAL = Object.fromEntries(opt('palette', 'w=f1f4f7,l=c2cad4,m=8893a3,d=4f5868,k=1d2129').split(',').map((p) => {
  const [k, hex] = p.split('=')
  const n = parseInt(hex, 16)
  return [k, [n >> 16, (n >> 8) & 255, n & 255]]
}))

// Read the image as a 32-bit BMP (B, G, R, A), converted by sips.
const dir = mkdtempSync(join(tmpdir(), 'trace-'))
const bmp = join(dir, 'in.bmp')
execFileSync('sips', ['-s', 'format', 'bmp', file, '--out', bmp], { stdio: 'ignore' })
const b = readFileSync(bmp)
rmSync(dir, { recursive: true })
// 32-bit BMPs carry alpha; images without it come out 24-bit, with rows padded to 4 bytes.
const off = b.readUInt32LE(10), W = b.readInt32LE(18), H0 = b.readInt32LE(22), H = Math.abs(H0), bpp = b.readUInt16LE(28) / 8
const stride = Math.ceil((W * bpp) / 4) * 4
const at = (x, y) => {
  const i = off + (H0 < 0 ? y : H - 1 - y) * stride + x * bpp
  return [b[i + 2], b[i + 1], b[i], bpp === 4 ? b[i + 3] : 255]
}

const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
const nearest = (c) => {
  let best = '', bd = Infinity
  for (const [k, p] of Object.entries(PAL)) { const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; if (d < bd) { bd = d; best = k } }
  return best
}

// The background: transparent pixels, or with --bg flood everything pale and gray reached from the edges.
const isBg = new Uint8Array(W * H)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y)[3] <= 128) isBg[y * W + x] = 1
if (bg === 'flood') {
  const pale = (x, y) => { const c = at(x, y); return c[3] <= 128 || (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 20 && lum(c) > 185) }
  const seen = new Uint8Array(W * H)
  const stack = []
  for (let x = 0; x < W; x++) stack.push([x, 0], [x, H - 1])
  for (let y = 0; y < H; y++) stack.push([0, y], [W - 1, y])
  while (stack.length) {
    const [x, y] = stack.pop()
    if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x]) continue
    seen[y * W + x] = 1
    if (!pale(x, y)) continue
    isBg[y * W + x] = 1
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
}

// Distance from each head pixel to the nearest background one (two-pass chamfer), to drop the outline.
const dist = new Int32Array(W * H)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x
  if (isBg[i]) { dist[i] = 0; continue }
  dist[i] = Math.min(x > 0 ? dist[i - 1] + 1 : 1e6, y > 0 ? dist[i - W] + 1 : 1e6)
}
for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
  const i = y * W + x
  if (x < W - 1) dist[i] = Math.min(dist[i], dist[i + 1] + 1)
  if (y < H - 1) dist[i] = Math.min(dist[i], dist[i + W] + 1)
}
const inner = (x, y) => x >= 0 && y >= 0 && x < W && y < H && dist[y * W + x] > R

// With --auto, a palette from the head's own colors: k-means on a sample of its pixels.
if (auto > 0) {
  const sample = []
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (inner(x, y)) sample.push(at(x, y).slice(0, 3))
  let centers = Array.from({ length: auto }, (_, k) => sample[Math.floor(((k + 0.5) / auto) * sample.length)])
  centers.sort((a, z) => lum(a) - lum(z))
  for (let iter = 0; iter < 30; iter++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (const c of sample) {
      let best = 0, bd = Infinity
      centers.forEach((p, k) => { const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; if (d < bd) { bd = d; best = k } })
      sums[best][0] += c[0]; sums[best][1] += c[1]; sums[best][2] += c[2]; sums[best][3]++
    }
    centers = sums.map((s, k) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]].map(Math.round) : centers[k]))
  }
  centers.sort((a, z) => lum(a) - lum(z))
  PAL = Object.fromEntries(centers.map((c, k) => [String.fromCharCode(97 + k), c]))
  const hex = (c) => '0x' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
  console.error('Palette: ' + Object.entries(PAL).map(([k, c]) => `${k} ${hex(c)}`).join(', '))
}

// Fit the interior's height to the rows, centered on the head a quarter of the way down (above the ears).
let y0 = H, y1 = 0
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inner(x, y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
const midY = Math.round(y0 + (y1 - y0) * 0.25)
let left = W, right = 0
for (let x = 0; x < W; x++) if (inner(x, midY)) { left = Math.min(left, x); right = Math.max(right, x) }
const cell = (y1 - y0 + 1) / (bottom - top + 1)
const x0 = (left + right) / 2 - 20 * cell

const rows = []
for (let ty = 0; ty < 40; ty++) {
  let row = ''
  for (let tx = 0; tx < 40; tx++) {
    if (ty < top || ty > bottom) { row += '.'; continue }
    const xa = Math.round(x0 + tx * cell), xb = Math.round(x0 + (tx + 1) * cell)
    const ya = Math.round(y0 + (ty - top) * cell), yb = Math.round(y0 + (ty - top + 1) * cell)
    const count = {}
    let n = 0, total = 0, sum = 0
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
      total++
      if (!inner(x, y)) continue
      const c = at(x, y)
      n++
      sum += lum(c)
      const k = nearest(c)
      count[k] = (count[k] ?? 0) + 1
    }
    if (n < total * 0.45) { row += '.'; continue }
    if (mode === 'avg') row += Object.entries(PAL).sort((a, z) => Math.abs(lum(a[1]) - sum / n) - Math.abs(lum(z[1]) - sum / n))[0][0]
    else row += Object.entries(count).sort((a, z) => z[1] - a[1])[0][0]
  }
  rows.push(row)
}
console.error(`Interior rows ${y0}-${y1} of the image, ${cell.toFixed(1)} image pixels per portrait pixel.`)
console.log(rows.map((r) => `  '${r}',`).join('\n'))
