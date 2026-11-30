/**
 * Wall-game rates under the table rules (docs/plan-qol.md, Q6): every combination of 8 or 10 jokers
 * with 0, 2, 4 or 6 blanks, on the Mahjitos Card and any cards in private/cards/ when that folder is here.
 *
 * Two tables play each combination, on the same deals (seeds 1, 2, 3...), so the rules are the only
 * difference between cells:
 * - plain: four basic opponents (src/opponents/basic.ts), the logic that sets card values;
 * - Gary: four Garys in Straight Up (src/opponents/brain.ts), the cast's plain three-star player.
 * Both use blanks the same way: swap one for a discard that brings the hand closer, never a joker.
 *
 * Real online play runs 7 to 11% wall games (docs/research/rule-variations.md section 8).
 *
 * Usage: npx tsx scripts/sim-table-rules.ts [--games 3000] [--workers 9] [--cards a.json,b.json]
 */
import { fork } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { loadCard, type Card } from '../src/engine/card/expand'
import type { CardFile } from '../src/engine/card/types'
import { testConfig } from '../src/engine/game/fixtures'
import { simulate, type Decider } from '../src/engine/game/simulate'
import type { Seat } from '../src/engine/seats'
import { basicDecide } from '../src/opponents/basic'
import { Opponent } from '../src/opponents/brain'

const JOKERS = [8, 10] as const
const BLANKS = [0, 2, 4, 6] as const
const TABLES = ['plain', 'gary'] as const
type Table = (typeof TABLES)[number]

interface Job {
  path: string
  table: Table
  jokers: number
  blanks: number
  from: number
  to: number
}

interface Tally {
  games: number
  wall: number
  dead: number
  wins: number
  self: number
  swaps: number
  falseMahjongg: number
  /** Tiles left in the wall at a win, summed. */
  leftAtWin: number
}

const empty = (): Tally => ({ games: 0, wall: 0, dead: 0, wins: 0, self: 0, swaps: 0, falseMahjongg: 0, leftAtWin: 0 })

const cards = new Map<string, Card>()
function cardAt(path: string): Card {
  let card = cards.get(path)
  if (!card) cards.set(path, (card = loadCard(JSON.parse(readFileSync(path, 'utf8')) as CardFile)))
  return card
}

function run(job: Job): Tally {
  const card = cardAt(job.path)
  const t = empty()
  for (let seed = job.from; seed < job.to; seed++) {
    let deciders: Decider[]
    if (job.table === 'plain') deciders = [basicDecide, basicDecide, basicDecide, basicDecide]
    else {
      const seats = [0, 1, 2, 3].map((s) => new Opponent('gary', seed * 7 + s, true))
      deciders = seats.map((o) => (c, v) => o.decide(c, v))
    }
    const config = testConfig({ cardId: card.file.id, ruleSet: card.file.ruleSet, seed, east: (seed % 4) as Seat, jokers: job.jokers, blanks: job.blanks })
    const { state, events } = simulate(card, config, deciders)
    const r = state.result!
    t.games++
    if (r.winner === null) r.reason === 'wall' ? t.wall++ : t.dead++
    else {
      t.wins++
      if (r.how !== 'discard') t.self++
      t.leftAtWin += state.wall.length
    }
    for (const e of events) {
      if (e.type === 'blankSwapped') t.swaps++
      if (e.type === 'mahjonggInError') t.falseMahjongg++
    }
  }
  return t
}

function arg(args: string[], name: string, fallback: string): string {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : fallback
}

const args = process.argv.slice(2)

if (process.env.SIM_TABLE_WORKER) {
  process.on('message', (m) => {
    // An empty message means there's nothing left to do.
    const job = m as Partial<Job>
    if (!job.path) process.exit(0)
    process.send!({ job, tally: run(job as Job) })
  })
} else {
  const games = Number(arg(args, 'games', '3000'))
  const workers = Math.max(1, Number(arg(args, 'workers', '9')))
  const privateCards = existsSync('private/cards') ? readdirSync('private/cards').filter((f) => f.endsWith('.json')).map((f) => `private/cards/${f}`) : []
  const paths = arg(args, 'cards', ['cards/practice-card.json', ...privateCards].join(',')).split(',').filter((p) => existsSync(p))
  const chunk = 250
  const queue: Job[] = []
  for (const path of paths)
    for (const table of TABLES)
      for (const jokers of JOKERS)
        for (const blanks of BLANKS)
          for (let from = 1; from <= games; from += chunk) queue.push({ path, table, jokers, blanks, from, to: Math.min(games + 1, from + chunk) })
  const total = queue.length
  const results = new Map<string, Tally>()
  const key = (j: Pick<Job, 'path' | 'table' | 'jokers' | 'blanks'>) => `${j.path}|${j.table}|${j.jokers}|${j.blanks}`
  const t0 = performance.now()
  let done = 0
  await Promise.all(
    Array.from({ length: Math.min(workers, queue.length) }, () => {
      const child = fork(process.argv[1], args, { execArgv: process.execArgv, env: { ...process.env, SIM_TABLE_WORKER: '1' } })
      return new Promise<void>((resolve, reject) => {
        const next = () => child.send(queue.shift() ?? {})
        child.on('message', (m) => {
          const { job, tally } = m as { job: Job; tally: Tally }
          const into = results.get(key(job)) ?? empty()
          for (const k of Object.keys(into) as (keyof Tally)[]) into[k] += tally[k]
          results.set(key(job), into)
          if (++done % 20 === 0) console.error(`  ${done}/${total} chunks, ${((performance.now() - t0) / 1000).toFixed(0)} s`)
          next()
        })
        child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited with ${code}`))))
        next()
      })
    }),
  )

  const pct = (n: number, d: number) => `${((100 * n) / d).toFixed(1)}%`
  // A 95% interval's half-width for a rate, in points.
  const ci = (n: number, d: number) => (196 * Math.sqrt((n / d) * (1 - n / d) / d)).toFixed(1)
  console.log(`Wall games under the table rules, ${games} games a cell (the same deals in every cell).`)
  for (const path of paths) {
    const card = cardAt(path)
    for (const table of TABLES) {
      console.log(`\n${card.file.name}, ${table === 'plain' ? 'plain opponents (basic.ts)' : 'four Garys, Straight Up'}`)
      console.log('jokers  blanks  wall games     dead  self-picked  left at win  swaps/game  false MJ')
      for (const jokers of JOKERS)
        for (const blanks of BLANKS) {
          const t = results.get(key({ path, table, jokers, blanks }))!
          console.log(
            `${String(jokers).padStart(6)}  ${String(blanks).padStart(6)}  ${`${pct(t.wall, t.games)} ±${ci(t.wall, t.games)}`.padStart(12)}  ${pct(t.dead, t.games).padStart(6)}  ${pct(t.self, Math.max(1, t.wins)).padStart(11)}  ${(t.leftAtWin / Math.max(1, t.wins)).toFixed(1).padStart(11)}  ${(t.swaps / t.games).toFixed(2).padStart(10)}  ${String(t.falseMahjongg).padStart(8)}`,
          )
        }
    }
  }
  const played = [...results.values()].reduce((n, t) => n + t.games, 0)
  console.log(`\n${played} games in ${((performance.now() - t0) / 1000).toFixed(0)} s.`)
}
