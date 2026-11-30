import { KINDS } from '../tiles'
import type { ConcreteHand, Unit } from './expand'

/** A short readable form of a unit: "b2 x3*" means three Two Bams, jokers allowed. */
export function describeUnit(u: Unit): string {
  return `${KINDS[u.kind]} x${u.count}${u.jokers ? '*' : ''}`
}

/** A readable one-line form of a concrete hand, for checking card files. */
export function describeHand(hand: ConcreteHand): string {
  return hand.units.map(describeUnit).join('  ')
}
