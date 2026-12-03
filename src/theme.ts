/* Appearance: light, dark, or follow the device.

   The preference lives in the settings store; the resolved theme is written
   to <html data-theme>, which index.css keys its colour tokens on. A small
   inline script in index.html applies it before first paint. */

import { getSetting, setSetting } from './settings.js'

export type ThemePref = 'system' | 'light' | 'dark'
export type Theme = 'light' | 'dark'

export const THEME_PREFS: ThemePref[] = ['system', 'light', 'dark']

/** Browser-chrome colour for each theme (matches --bg). */
const CHROME: Record<Theme, string> = { light: '#ffffff', dark: '#0e1012' }

export function normalizePref(value: unknown): ThemePref {
  return value === 'light' || value === 'dark' ? value : 'system'
}

export function resolveTheme(pref: ThemePref, deviceDark: boolean): Theme {
  if (pref === 'system') return deviceDark ? 'dark' : 'light'
  return pref
}

export function loadThemePref(): ThemePref {
  return normalizePref(getSetting('theme'))
}

export function saveThemePref(pref: ThemePref): void {
  setSetting('theme', pref)
}

function deviceDark(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  } catch {
    return false
  }
}

/** Write the resolved theme to the document. Returns what was applied. */
export function applyTheme(pref: ThemePref): Theme {
  const theme = resolveTheme(pref, deviceDark())
  document.documentElement.setAttribute('data-theme', theme)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', CHROME[theme])
  return theme
}

/** Re-apply when the device switches between light and dark. */
export function watchDeviceTheme(onChange: () => void): () => void {
  try {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  } catch {
    return () => {}
  }
}
