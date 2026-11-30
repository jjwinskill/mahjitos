/**
 * Skill tuning experiments: one opponent with a skill override against three plain Garys.
 * Usage: npx tsx scripts/tune.ts cards/practice-card.json games '{"considered":50}' ...
 */
import { readFileSync } from 'node:fs'
import { loadCard } from '../src/engine/card/expand'
import type { CardFile } from '../src/engine/card/types'
import { testConfig } from '../src/engine/game/fixtures'
import { simulate } from '../src/engine/game/simulate'
import type { Seat } from '../src/engine/seats'
import { Opponent, type Skill } from '../src/opponents/brain'

const [path, n, ...variants] = process.argv.slice(2)
const file = JSON.parse(readFileSync(path, 'utf8')) as CardFile
const card = loadCard(file)
for (const v of variants) {
  const override = JSON.parse(v) as Partial<Skill>
  let wins = 0
  let fed = 0
  for (let g = 0; g < Number(n); g++) {
    const seed = 5000 + g
    const seat = (g % 4) as Seat
    const players = [0, 1, 2, 3].map((s) => (s === seat ? new Opponent('pip', seed * 7 + s, true, override) : new Opponent('gary', seed * 7 + s, true)))
    const { state } = simulate(card, testConfig({ cardId: file.id, ruleSet: file.ruleSet, seed, east: (g % 4) as Seat }), players.map((p) => (c, vw) => p.decide(c, vw)))
    if (state.result!.winner === seat) wins++
    if (state.result!.discarder === seat) fed++
  }
  console.log(`${v.padEnd(70)} wins ${((100 * wins) / Number(n)).toFixed(1)}%  fed ${((100 * fed) / Number(n)).toFixed(1)}%`)
}
