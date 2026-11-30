/**
 * Small wrapper over localStorage that tolerates missing storage (tests, private mode).
 * Per-player data goes under the active account's prefix (see accounts.ts).
 */
let scope = 'mahjitos'

/** Points per-player keys at an account (or back to the shared prefix). */
export function setScope(accountId: string | null) {
  scope = accountId ? `mahjitos.${accountId}` : 'mahjitos'
}

/** The full storage key for a per-player value. */
export function scoped(name: string): string {
  return `${scope}.${name}`
}

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key)
    if (!raw) return fallback
    const value = JSON.parse(raw)
    return fallback && typeof fallback === 'object' && !Array.isArray(fallback) ? { ...fallback, ...value } : value
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or unavailable: the game still works, it just won't remember.
  }
}

export function remove(key: string): void {
  try {
    globalThis.localStorage?.removeItem(key)
  } catch {
    // ignore
  }
}

export function rawGet(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null
  } catch {
    return null
  }
}
