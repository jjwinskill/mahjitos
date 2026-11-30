/**
 * Sets a card's values by simulation, on the Jumbo Card's 10-to-85 scale: rarer wins score higher.
 *
 * For each line, one seat commits to that line from the deal: it plays the basic opponent's logic
 * (src/opponents/basic.ts) with only that line's hands in mind, through the Charleston, calls and
 * jokers, while the other three seats play the basic logic on the whole card. The basic logic never
 * looks at values, so the result doesn't depend on the values being set. Every line plays the same
 * deals (seeds 1, 2, 3...), with the committed seat and East rotating, and keeps playing until it has
 * `target` wins or `max` games.
 *
 * A line's rarity is its committed win rate p. Values are linear in log p: the most often won line
 * gets 10, the most rarely won gets 85, and the rest fall between, rounded to the nearest 5.
 *
 * Usage: npx tsx scripts/value-card.ts cards/practice-card.json [--target 60] [--min 800] [--max 10000] [--workers 6] [--write]
 * --write puts the new values into the card file, keeping its layout.
 */
import { fork } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { loadCard, type Card } from '../src/engine/card/expand'
import type { CardFile } from '../src/engine/card/types'
import { testConfig } from '../src/engine/game/fixtures'
import { simulate, type Decider } from '../src/engine/game/simulate'
import { SEATS, type Seat } from '../src/engine/seats'
import { basicDecide } from '../src/opponents/basic'

const LOW = 10
const HIGH = 85

interface Options {
  target: number
  min: number
  max: number
}

interface LineStat {
  index: number
  games: number
  wins: number
  self: number
  turns: number
}

function measure(card: Card, index: number, o: Options): LineStat {
  const ref = card.lines[index]
  const only: Card = { ...card, lines: [ref], hands: card.hands.filter((h) => h.section === ref.section && h.line === ref.line) }
  const committed: Decider = (whole, view) => basicDecide(whole, view, only)
  const stat: LineStat = { index, games: 0, wins: 0, self: 0, turns: 0 }
  while (stat.games < o.max && (stat.games < o.min || stat.wins < o.target)) {
    const g = stat.games++
    const seat = (g % 4) as Seat
    const east = (Math.floor(g / 4) % 4) as Seat
    const config = testConfig({ cardId: card.file.id, ruleSet: card.file.ruleSet, seed: 1 + g, east })
    const { state } = simulate(card, config, SEATS.map((s) => (s === seat ? committed : basicDecide)))
    const r = state.result!
    if (r.winner === seat) {
      stat.wins++
      stat.turns += state.turnCount
      if (r.how !== 'discard') stat.self++
    }
  }
  return stat
}

/** Linear in log p from LOW (most often won) to HIGH (most rarely won), rounded to 5. */
function valuesFor(rates: number[]): number[] {
  const logs = rates.map((p) => Math.log(p))
  const easy = Math.max(...logs)
  const hard = Math.min(...logs)
  return logs.map((l) => {
    const v = LOW + ((HIGH - LOW) * (easy - l)) / (easy - hard || 1)
    return Math.min(HIGH, Math.max(LOW, Math.round(v / 5) * 5))
  })
}

function arg(args: string[], name: string, fallback: number): number {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? Number(args[i + 1]) : fallback
}

const args = process.argv.slice(2)
const path = args[0]
if (!path || path.startsWith('--')) {
  console.error('Usage: npx tsx scripts/value-card.ts <card.json> [--target n] [--min n] [--max n] [--workers n] [--write]')
  process.exit(1)
}
const text = readFileSync(path, 'utf8')
const card = loadCard(JSON.parse(text) as CardFile)
const options: Options = { target: arg(args, 'target', 60), min: arg(args, 'min', 800), max: arg(args, 'max', 10000) }

if (process.env.VALUE_CARD_WORKER) {
  // A worker: measure the lines it's given and send each result back.
  process.on('message', (m) => {
    const index = m as number
    if (index < 0) process.exit(0)
    process.send!(measure(card, index, options))
  })
} else {
  const workers = Math.max(1, arg(args, 'workers', 6))
  const queue = card.lines.map((_, i) => i)
  // Slowest lines first (the ones won least often need the most games), so workers finish together.
  queue.sort((a, b) => card.lines[b].value - card.lines[a].value)
  const stats: LineStat[] = []
  const t0 = performance.now()
  await Promise.all(
    Array.from({ length: Math.min(workers, queue.length) }, () => {
      const child = fork(process.argv[1], args, { execArgv: process.execArgv, env: { ...process.env, VALUE_CARD_WORKER: '1' } })
      return new Promise<void>((resolve, reject) => {
        const next = () => child.send(queue.length ? queue.shift()! : -1)
        child.on('message', (m) => {
          const s = m as unknown as LineStat
          stats.push(s)
          const l = card.lines[s.index]
          console.error(`  ${l.section} #${l.line}: ${s.wins}/${s.games} (${stats.length}/${card.lines.length})`)
          next()
        })
        child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited with ${code}`))))
        next()
      })
    }),
  )
  stats.sort((a, b) => a.index - b.index)
  const rates = stats.map((s) => Math.max(s.wins, 0.5) / s.games)
  const values = valuesFor(rates)

  console.log(`Committed win rates on ${card.file.name} (${options.target} wins or ${options.max} games per line, at least ${options.min}):`)
  console.log('line'.padEnd(24), 'C', 'wins'.padStart(10), 'rate'.padStart(7), 'self%'.padStart(6), 'turns'.padStart(6), 'old'.padStart(4), 'new'.padStart(4))
  stats.forEach((s, i) => {
    const l = card.lines[s.index]
    console.log(
      `${l.section} #${l.line}`.padEnd(24),
      l.concealed ? 'C' : ' ',
      `${s.wins}/${s.games}`.padStart(10),
      `${(100 * rates[i]).toFixed(2)}%`.padStart(7),
      `${s.wins ? Math.round((100 * s.self) / s.wins) : 0}`.padStart(6),
      `${s.wins ? (s.turns / s.wins).toFixed(0) : '-'}`.padStart(6),
      `${l.value}`.padStart(4),
      `${values[i]}`.padStart(4),
    )
  })
  const games = stats.reduce((n, s) => n + s.games, 0)
  console.log(`\n${games} games in ${((performance.now() - t0) / 1000).toFixed(0)} s. Values ${Math.min(...values)} to ${Math.max(...values)}.`)

  if (args.includes('--write')) {
    // Each line has exactly one "value" key, in card order, so replace them in turn.
    let n = 0
    const out = text.replace(/"value": \d+/g, () => `"value": ${values[n++]}`)
    if (n !== values.length) throw new Error(`Found ${n} values in ${path}, expected ${values.length}; not written`)
    writeFileSync(path, out)
    console.log(`Wrote ${n} values to ${path}.`)
  }
}
