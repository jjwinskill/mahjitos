import type { AvatarSpec } from '../art/avatar'
import { load, rawGet, remove, save, setScope } from './storage'

/** One player on this computer: a name, an avatar, and their own record and settings. */
export interface Account {
  id: string
  name: string
  avatar: AvatarSpec
  created: number
}

const LIST = 'mahjitos.accounts'
const ACTIVE = 'mahjitos.activeAccount'
/** Per-player values stored under each account's prefix. */
export const ACCOUNT_DATA = ['settings', 'progress', 'stats', 'gameNight'] as const

export function loadAccounts(): Account[] {
  return load<Account[]>(LIST, [])
}

function saveAccounts(list: Account[]) {
  save(LIST, list)
}

/** The remembered active account, if it still exists. Also points storage at it. */
export function activeAccount(): Account | null {
  const id = load<string | null>(ACTIVE, null)
  const account = loadAccounts().find((a) => a.id === id) ?? null
  setScope(account?.id ?? null)
  return account
}

export function setActiveAccount(account: Account | null) {
  save(ACTIVE, account?.id ?? null)
  setScope(account?.id ?? null)
}

function newId(): string {
  return `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`
}

/**
 * Adds a player. The very first player inherits anything saved before accounts existed
 * (settings, unlocks, a Game Night in progress).
 */
export function createAccount(name: string, avatar: AvatarSpec): Account {
  const list = loadAccounts()
  const account: Account = { id: newId(), name: name.trim() || 'Player', avatar, created: Date.now() }
  if (list.length === 0) {
    for (const k of ACCOUNT_DATA) {
      const old = rawGet(`mahjitos.${k}`)
      if (old) {
        globalThis.localStorage?.setItem(`mahjitos.${account.id}.${k}`, old)
        remove(`mahjitos.${k}`)
      }
    }
  }
  saveAccounts([...list, account])
  return account
}

export function updateAccount(account: Account) {
  saveAccounts(loadAccounts().map((a) => (a.id === account.id ? account : a)))
}

/** Removes a player and everything saved for them. */
export function deleteAccount(id: string) {
  for (const k of ACCOUNT_DATA) remove(`mahjitos.${id}.${k}`)
  saveAccounts(loadAccounts().filter((a) => a.id !== id))
}

interface ExportFile {
  format: 'mahjitos-account'
  version: 1
  exported: string
  account: Account
  data: Partial<Record<(typeof ACCOUNT_DATA)[number], unknown>>
}

/** A player's whole profile as JSON, for moving them to another browser. */
export function exportAccount(account: Account): string {
  const data: ExportFile['data'] = {}
  for (const k of ACCOUNT_DATA) {
    const raw = rawGet(`mahjitos.${account.id}.${k}`)
    if (raw) data[k] = JSON.parse(raw)
  }
  const file: ExportFile = { format: 'mahjitos-account', version: 1, exported: new Date().toISOString(), account, data }
  return JSON.stringify(file, null, 2)
}

/** Adds a player from an exported file. Returns the new account, or throws with a reason. */
export function importAccount(json: string): Account {
  let file: ExportFile
  try {
    file = JSON.parse(json)
  } catch {
    throw new Error("That file isn't a Mahjitos profile.")
  }
  if (file?.format !== 'mahjitos-account' || !file.account?.name) throw new Error("That file isn't a Mahjitos profile.")
  const list = loadAccounts()
  const id = list.some((a) => a.id === file.account.id) ? newId() : file.account.id
  const account: Account = { ...file.account, id }
  for (const k of ACCOUNT_DATA) if (file.data?.[k] !== undefined) save(`mahjitos.${id}.${k}`, file.data[k])
  saveAccounts([...list, account])
  return account
}
