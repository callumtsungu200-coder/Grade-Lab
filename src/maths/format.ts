/* Number and algebra formatting for the maths engine.

   Everything a student sees goes through these helpers so that no
   floating-point artefact (0.30000000000000004) reaches the screen and
   negative numbers always use the Unicode minus sign. */

export const MINUS = '−'

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
}

/** Round half away from zero to `dp` decimal places, without the usual
    binary surprises (round(1.005, 2) is 1.01). */
export function round(n: number, dp = 0): number {
  const a = Math.abs(n)
  const text = String(a)
  const shifted = text.includes('e') ? a * 10 ** dp : Number(`${text}e${dp}`)
  // The tiny nudge settles values that should sit exactly on a half but are
  // stored a hair below it after floating-point arithmetic.
  const r = Math.round(shifted + 1e-9)
  const back = Number(`${r}e${-dp}`)
  return n < 0 ? -back + 0 : back
}

/** Round to `sf` significant figures. */
export function roundSf(n: number, sf: number): number {
  if (n === 0) return 0
  const magnitude = Math.floor(Math.log10(Math.abs(n)) + 1e-12)
  return round(n, sf - 1 - magnitude)
}

/** A number as short plain text: at most `maxDp` decimals, no trailing zeros. */
export function fmt(n: number, maxDp = 6): string {
  if (!Number.isFinite(n)) return String(n)
  const r = round(n, maxDp)
  let s = Math.abs(r).toFixed(maxDp)
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '')
  return (r < 0 ? MINUS : '') + s
}

/** A number with exactly `dp` decimals. */
export function fixed(n: number, dp: number): string {
  if (!Number.isFinite(n)) return String(n)
  const r = round(n, dp)
  return (r < 0 ? MINUS : '') + Math.abs(r).toFixed(dp)
}

/** Pounds: '£45' for whole amounts, otherwise '£4.50'. */
export function money(pounds: number): string {
  const r = round(pounds, 2)
  const body = Number.isInteger(r) ? String(Math.abs(r)) : Math.abs(r).toFixed(2)
  return (r < 0 ? MINUS : '') + '£' + body
}

/** An integer as superscript digits, for powers. */
export function sup(n: number | string): string {
  return String(n).replace(MINUS, '-').split('').map((ch) => SUPERSCRIPT[ch] ?? ch).join('')
}

/** `v` raised to `p`, leaving the power off when it is 1. */
export function power(v: string, p: number): string {
  return p === 1 ? v : v + sup(p)
}

/** A negative number in brackets, for use after an operator. */
export function br(n: number): string {
  return n < 0 ? `(${fmt(n)})` : fmt(n)
}

/** A number followed by its unit: '12 cm', '35°', '40%'. */
export function withUnit(text: string, unit?: string): string {
  if (!unit) return text
  return unit === '%' || unit === '°' || unit === '°C' ? text + unit : `${text} ${unit}`
}

/** A sum of terms such as [[1, 'x²'], [-2, 'x'], [-15, '']] as 'x² − 2x − 15'.
    Zero terms are left out; an empty sum is '0'. */
export function poly(terms: readonly (readonly [number, string])[]): string {
  let out = ''
  for (const [c, v] of terms) {
    if (c === 0) continue
    const a = Math.abs(c)
    const body = v === '' ? fmt(a) : a === 1 ? v : fmt(a) + v
    if (out === '') out = (c < 0 ? MINUS : '') + body
    else out += (c < 0 ? ` ${MINUS} ` : ' + ') + body
  }
  return out === '' ? '0' : out
}

/** '3, 5, 8' */
export function list(values: readonly number[]): string {
  return values.map((v) => fmt(v)).join(', ')
}

/** 'a, b and c' */
export function andList(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]
}
