/**
 * Checks a card file and prints each line with one example of its concrete hands.
 * Usage: npx tsx scripts/check-card.ts cards/practice-card.json [--all]
 * Tile kinds: b/c/d + number = Bam/Crak/Dot; N E W S winds; DR DG DW dragons (DW = Soap); F flower.
 * "x3*" = three of them, jokers allowed.
 */
import { readFileSync } from 'node:fs'
import { loadCard } from '../src/engine/card/expand'
import { describeHand } from '../src/engine/card/describe'
import type { CardFile } from '../src/engine/card/types'

const [path, flag] = process.argv.slice(2)
if (!path) {
  console.error('Usage: npx tsx scripts/check-card.ts <card.json> [--all]')
  process.exit(1)
}
const file = JSON.parse(readFileSync(path, 'utf8')) as CardFile
const card = loadCard(file)
let lines = 0
for (const line of card.lines) {
  lines += line.variants.length
  const hands = card.hands.filter((h) => h.section === line.section && h.line === line.line)
  console.log(
    `${line.section} #${line.line}  ${line.concealed ? 'C' : 'X'}${line.value}  ${hands.length} versions${line.note ? `  (${line.note})` : ''}`,
  )
  line.variants.forEach((v, vi) => {
    const mine = hands.filter((h) => h.variant === vi)
    console.log(`   ${'ab'[vi]}: ${v.groups.join(' ')}`)
    for (const h of flag === '--all' ? mine : mine.slice(0, 1)) console.log(`      e.g. ${describeHand(h)}`)
  })
}
console.log(`\nOK: ${card.lines.length} lines, ${lines} printed hands, ${card.hands.length} concrete versions.`)
