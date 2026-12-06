import { describe, expect, it } from 'vitest'
import { buildExport, clearDeviceData, collectDeviceData, deviceKeys } from './deviceData'

function fakeStorage(initial: Record<string, string>) {
  const map = new Map(Object.entries(initial))
  return {
    get length() {
      return map.size
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    removeItem: (k: string) => void map.delete(k),
    map,
  }
}

const seed = () =>
  fakeStorage({
    'gradelab-settings-v1': '{"theme":"light"}',
    'gcse-flashcards-maths-v1': '{"0-0":"known"}',
    'gradelab-guest-name': 'Sam',
    'sb-abc-auth-token': '{"access_token":"secret"}',
    'other-site': '1',
  })

describe('device data', () => {
  it('lists only Grade Lab keys', () => {
    expect(deviceKeys(seed())).toEqual(['gcse-flashcards-maths-v1', 'gradelab-guest-name', 'gradelab-settings-v1'])
  })
  it('collects values, parsed where they are JSON, and never the sign-in token', () => {
    const data = collectDeviceData(seed())
    expect(data).toEqual({
      'gcse-flashcards-maths-v1': { '0-0': 'known' },
      'gradelab-guest-name': 'Sam',
      'gradelab-settings-v1': { theme: 'light' },
    })
    expect(JSON.stringify(data)).not.toContain('secret')
  })
  it('clears Grade Lab keys and leaves everything else', () => {
    const storage = seed()
    expect(clearDeviceData(storage)).toBe(3)
    expect([...storage.map.keys()].sort()).toEqual(['other-site', 'sb-abc-auth-token'])
    expect(clearDeviceData(storage)).toBe(0)
  })
  it('builds an export with the account rows and the device copy', () => {
    const out = buildExport({ profile: { email: 'sam@example.com' } }, { a: 1 }, new Date('2026-12-05T10:00:00Z'))
    expect(out.exportedAt).toBe('2026-12-05T10:00:00.000Z')
    expect(out.account).toEqual({ profile: { email: 'sam@example.com' } })
    expect(out.device).toEqual({ a: 1 })
    expect(buildExport(null, {}, new Date(0)).account).toBeNull()
  })
})
