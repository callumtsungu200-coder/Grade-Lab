import { describe, expect, it } from 'vitest'
import { normalizePref, resolveTheme } from './theme'

describe('normalizePref', () => {
  it('keeps explicit choices', () => {
    expect(normalizePref('light')).toBe('light')
    expect(normalizePref('dark')).toBe('dark')
    expect(normalizePref('system')).toBe('system')
  })

  it('falls back to following the device', () => {
    expect(normalizePref(undefined)).toBe('system')
    expect(normalizePref('sepia')).toBe('system')
  })
})

describe('resolveTheme', () => {
  it('follows the device when set to system', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('ignores the device for an explicit choice', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })
})
