/**
 * The website build's leak check: fails if a build carries anything from private/. That means a
 * family card's id, name or distinctive text (its notes, and any hand that isn't also on a built-in
 * card), the family's own tiles (the set's id, name or pixel art), or a byte-for-byte copy of any
 * private file, such as a card photo.
 *
 * It learns what to look for from private/ when that folder is present, plus the fixed list of known
 * ids and names in private/leak-needles.json. Without private/ there is nothing private to find: a
 * build can't carry what isn't in the checkout. `npm run build:web` runs it after building.
 *
 * Usage: npx tsx scripts/check-web-build.ts [dir, default dist]
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const PRIVATE = join(ROOT, 'private')
const dir = resolve(ROOT, process.argv[2] ?? 'dist')

/**
 * A fixed list of the family's known ids and names, kept in private/leak-needles.json (its own
 * repository, never published) so this public script names none of them. Checked whenever it's there.
 */
function knownNeedles(): Needle[] {
  const file = join(PRIVATE, 'leak-needles.json')
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Needle[]) : []
}

/** Shorter notes and art strings than these are too likely to turn up by chance. */
const MIN_NOTE = 10
const MIN_ART = 8

interface Needle {
  text: string
  why: string
  /** Match exactly as written (pixel-art rows, where case matters) instead of the loose spelling. */
  exact?: boolean
}

/** Every file under `d`, skipping git's own folders. */
function walk(d: string): string[] {
  if (!existsSync(d)) return []
  return readdirSync(d).flatMap((name) => {
    if (name === '.git') return []
    const p = join(d, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

/**
 * One spelling for matching, so a string is found however the bundler wrote it: lowercase,
 * unicode escapes decoded, backslash escapes dropped, every quote a double quote, and no spaces
 * around commas (a card's hand reads `"fff","2222:a",...` in an array literal, in an escaped
 * JSON.parse string and in pretty-printed JSON alike).
 */
function norm(s: string): string {
  return s
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\/g, '')
    .replace(/['`]/g, '"')
    .replace(/\s*,\s*/g, ',')
    .toLowerCase()
}

function sha256(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

interface CardJson {
  id: string
  name: string
  proofNotes?: string
  sections: { name: string; note?: string; lines: { note?: string; variants: { groups: string[] }[] }[] }[]
}

/** A hand as it would appear in a bundle: its groups, quoted and comma-joined. */
function handText(groups: string[]): string {
  return groups.map((g) => JSON.stringify(g)).join(',')
}

/** What the family cards and tiles in private/ would look like inside a bundle. */
function learnFromPrivate(): Needle[] {
  const out: Needle[] = []
  const files = walk(PRIVATE)
  // Text and hands on the built-in cards are public already, so a match there proves nothing.
  const publicCards = readdirSync(join(ROOT, 'cards')).filter((f) => f.endsWith('.json'))
  const publicText = norm(publicCards.map((f) => readFileSync(join(ROOT, 'cards', f), 'utf8')).join('\n'))
  const distinctive = (text: string, min: number) => text.length >= min && !publicText.includes(norm(text))

  for (const file of files.filter((f) => f.endsWith('.json') && relative(PRIVATE, f).startsWith('cards'))) {
    const card = JSON.parse(readFileSync(file, 'utf8')) as CardJson
    const where = `card ${card.id}`
    out.push({ text: card.id, why: `${where}: id` }, { text: card.name, why: `${where}: name` })
    if (card.proofNotes) out.push({ text: card.proofNotes, why: `${where}: proof notes` })
    for (const section of card.sections) {
      if (section.note && distinctive(section.note, MIN_NOTE)) out.push({ text: section.note, why: `${where}: ${section.name} note` })
      for (const line of section.lines) {
        if (line.note && distinctive(line.note, MIN_NOTE)) out.push({ text: line.note, why: `${where}: ${section.name} line note` })
        for (const v of line.variants) {
          const hand = handText(v.groups)
          if (v.groups.length >= 3 && distinctive(hand, 0)) out.push({ text: hand, why: `${where}: a ${section.name} hand` })
        }
      }
    }
  }

  // Tile code: the set's id and name, and its long string literals (the pixel-art rows), except
  // any that the public source shares by chance.
  const srcText = walk(join(ROOT, 'src'))
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n')
  for (const file of files.filter((f) => /\.(ts|tsx)$/.test(f) && relative(PRIVATE, f).startsWith('tiles'))) {
    const code = readFileSync(file, 'utf8')
    const name = relative(ROOT, file)
    for (const m of code.matchAll(/\b(id|name):\s*(['"])(.+?)\2/g)) out.push({ text: m[3], why: `${name}: set ${m[1]}` })
    const literals = code.replace(/^import .*$/gm, '').matchAll(/(['"])([^'"\n]+?)\1/g)
    for (const [, , text] of literals) {
      if (text.length >= MIN_ART && new Set(text).size > 1 && !srcText.includes(text)) out.push({ text, why: `${name}: art string`, exact: true })
    }
  }
  return out
}

function main(): void {
  if (!existsSync(dir)) {
    console.error(`check-web-build: ${relative(ROOT, dir)} doesn't exist; build first.`)
    process.exit(1)
  }
  const havePrivate = existsSync(PRIVATE)
  const needles = new Map<string, Needle>()
  for (const n of havePrivate ? [...knownNeedles(), ...learnFromPrivate()] : []) {
    const key = `${n.exact ? 'exact' : 'loose'}:${n.exact ? n.text : norm(n.text)}`
    if (!needles.has(key)) needles.set(key, n)
  }
  const privateFiles = new Map(
    walk(PRIVATE)
      .filter((f) => statSync(f).size > 0)
      .map((f) => [sha256(f), relative(ROOT, f)]),
  )

  const hits: string[] = []
  const built = walk(dir)
  for (const file of built) {
    const name = relative(ROOT, file)
    const copy = privateFiles.get(sha256(file))
    if (copy) hits.push(`${name}: a copy of ${copy}`)
    const raw = readFileSync(file, 'utf8')
    const loose = norm(raw)
    for (const n of needles.values()) {
      if (n.exact ? raw.includes(n.text) : loose.includes(norm(n.text))) hits.push(`${name}: ${n.why}: ${JSON.stringify(n.text.slice(0, 60))}`)
    }
  }

  const scope = `${built.length} files against ${needles.size} strings and ${privateFiles.size} private files`
  const source = havePrivate ? 'learned from private/' : 'private/ is absent, so there is nothing private to find'
  if (hits.length) {
    console.error(`check-web-build: FAILED. ${relative(ROOT, dir)} holds private content (${scope}):`)
    for (const h of hits.slice(0, 40)) console.error(`  ${h}`)
    if (hits.length > 40) console.error(`  ...and ${hits.length - 40} more`)
    process.exit(1)
  }
  console.log(`check-web-build: ${relative(ROOT, dir)} is clean. Checked ${scope} (${source}).`)
}

main()
