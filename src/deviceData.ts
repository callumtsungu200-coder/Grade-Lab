/* What Grade Lab keeps in this browser, for two jobs: giving a student a copy
   of their data, and removing it from the device when they delete their
   account. Everything the app stores uses one of two key prefixes. */

const PREFIXES = ['gradelab-', 'gcse-flashcards-']

type Store = Pick<Storage, 'length' | 'key' | 'getItem' | 'removeItem'>

/** Every Grade Lab key in this storage, sorted. Other sites' and libraries'
    keys (the sign-in session, for one) are left out. */
export function deviceKeys(storage: Store): string[] {
  const keys: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key && PREFIXES.some((p) => key.startsWith(p))) keys.push(key)
  }
  return keys.sort()
}

/** The value under each Grade Lab key, parsed where it is JSON. */
export function collectDeviceData(storage: Store): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of deviceKeys(storage)) {
    const raw = storage.getItem(key)
    if (raw === null) continue
    try {
      out[key] = JSON.parse(raw)
    } catch {
      out[key] = raw
    }
  }
  return out
}

/** Remove every Grade Lab key. Returns how many were removed. */
export function clearDeviceData(storage: Store): number {
  const keys = deviceKeys(storage)
  for (const key of keys) storage.removeItem(key)
  return keys.length
}

export interface DataExport {
  about: string
  exportedAt: string
  /** Rows held for the account in Grade Lab's database; null when not signed in. */
  account: Record<string, unknown> | null
  /** What is stored in this browser. */
  device: Record<string, unknown>
}

export function buildExport(account: Record<string, unknown> | null, device: Record<string, unknown>, now: Date): DataExport {
  return {
    about:
      'A copy of the personal data Grade Lab holds about you: your account rows in its database and what is stored in this browser. Payment records are held by Stripe, not Grade Lab.',
    exportedAt: now.toISOString(),
    account,
    device,
  }
}

/** Save an object as a JSON file through the browser's download. */
export function downloadJson(filename: string, data: unknown): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
