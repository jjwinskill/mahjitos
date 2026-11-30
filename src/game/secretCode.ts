import { SECRET_CODE } from './progress'

/**
 * Feeds one key press into the secret code: keeps the last few letters typed, up to the code's
 * length, and says when they spell it. Keys that aren't single characters (Shift, arrows) are
 * ignored, so holding Shift or typing in capitals still counts.
 */
export function typeKey(typed: string, key: string): { typed: string; done: boolean } {
  const next = key.length === 1 ? (typed + key.toLowerCase()).slice(-SECRET_CODE.length) : typed
  return { typed: next, done: next === SECRET_CODE }
}
