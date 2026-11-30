import { describe, expect, it } from 'vitest'
import { SECRET_CODE } from './progress'
import { typeKey } from './secretCode'

const typeAll = (keys: readonly string[]) => {
  let typed = ''
  let done = false
  for (const k of keys) ({ typed, done } = typeKey(typed, k))
  return done
}

describe('the secret code', () => {
  it('is mojito', () => expect(SECRET_CODE).toBe('mojito'))

  it('opens on the last six letters typed, after any others', () => {
    expect(typeAll([...'xxmojito'])).toBe(true)
    expect(typeAll([...'mojit'])).toBe(false)
    expect(typeAll([...'mojitox'])).toBe(false)
  })

  it('counts capitals and ignores Shift and other named keys', () => {
    expect(typeAll(['Shift', 'M', 'o', 'Shift', 'J', 'i', 't', 'ArrowLeft', 'o'])).toBe(true)
  })
})
