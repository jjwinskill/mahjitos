/**
 * Plays headless games with the basic opponents and prints how they ended.
 * Usage: npx tsx scripts/sim-stats.ts cards/practice-card.json [games]
 */
import { readFileSync } from 'node:fs'
import { loadCard } from '../src/engine/card/expand'
import type { CardFile } from '../src/engine/card/types'
import { testConfig } from '../src/engine/game/fixtures'
import { simulate } from '../src/engine/game/simulate'
import { basicDecide } from '../src/opponents/basic'

const [path, n = '20'] = process.argv.slice(2)
const file = JSON.parse(readFileSync(path, 'utf8')) as CardFile
const card = loadCard(file)
const games = Number(n)
const tally = { wins: 0, wall: 0, dead: 0, self: 0, discard: 0, jokerless: 0, turns: 0, deadHands: 0, ms: 0 }
const sections = new Map<string, number>()
for (let seed = 1; seed <= games; seed++) {
  const t0 = performance.now()
  const { state, events } = simulate(card, testConfig({ cardId: file.id, ruleSet: file.ruleSet, seed, east: (seed % 4) as 0 }), [
    basicDecide,
    basicDecide,
    basicDecide,
    basicDecide,
  ])
  tally.ms += performance.now() - t0
  tally.turns += state.turnCount
  tally.deadHands += events.filter((e) => e.type === 'deadHand').length
  const r = state.result!
  if (r.winner === null) r.reason === 'wall' ? tally.wall++ : tally.dead++
  else {
    tally.wins++
    r.how === 'discard' ? tally.discard++ : tally.self++
    if (r.jokerless) tally.jokerless++
    sections.set(r.section!, (sections.get(r.section!) ?? 0) + 1)
  }
}
console.log(`${games} games: ${tally.wins} Mah Jongg (${tally.self} self-picked, ${tally.discard} off a discard, ${tally.jokerless} jokerless), ${tally.wall} wall games, ${tally.dead} ended by dead hands`)
console.log(`avg ${(tally.turns / games).toFixed(1)} turns, ${(tally.ms / games).toFixed(0)} ms per game, ${tally.deadHands} dead hands`)
console.log('winning sections:', Object.fromEntries(sections))
