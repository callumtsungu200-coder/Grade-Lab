/* Exact rational arithmetic for the maths engine.

   A Frac is always stored in lowest terms with a positive denominator, so
   two equal values are structurally equal. Numerators and denominators are
   ordinary safe integers: the generators keep their numbers small, and
   `of` throws if a result leaves the safe range rather than losing digits. */

export interface Frac {
  readonly n: number
  readonly d: number
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return Math.abs(a / gcd(a, b) * b)
}

/** Build a fraction in lowest terms. Throws for a zero denominator. */
export function of(n: number, d = 1): Frac {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) throw new Error(`Fraction parts must be safe integers: ${n}/${d}`)
  if (d === 0) throw new Error('Fraction with a zero denominator')
  const g = gcd(n, d) || 1
  const s = d < 0 ? -1 : 1
  // `+ 0` turns a negative zero into a plain zero.
  return { n: (s * n) / g + 0, d: (s * d) / g }
}

export function add(a: Frac, b: Frac): Frac {
  const l = lcm(a.d, b.d)
  return of(a.n * (l / a.d) + b.n * (l / b.d), l)
}

export function neg(a: Frac): Frac {
  return of(-a.n, a.d)
}

export function sub(a: Frac, b: Frac): Frac {
  return add(a, neg(b))
}

export function mul(a: Frac, b: Frac): Frac {
  // Cross-cancel first so intermediate products stay small.
  const g1 = gcd(a.n, b.d) || 1
  const g2 = gcd(b.n, a.d) || 1
  return of((a.n / g1) * (b.n / g2), (a.d / g2) * (b.d / g1))
}

export function div(a: Frac, b: Frac): Frac {
  if (b.n === 0) throw new Error('Division by zero')
  return mul(a, of(b.d, b.n))
}

/** Integer power, negative exponents allowed for non-zero values. */
export function pow(a: Frac, k: number): Frac {
  let out = of(1)
  for (let i = 0; i < Math.abs(k); i++) out = mul(out, a)
  return k < 0 ? div(of(1), out) : out
}

/** Negative, zero or positive as a is less than, equal to or greater than b. */
export function compare(a: Frac, b: Frac): number {
  return Math.sign(a.n * b.d - b.n * a.d)
}

export function eq(a: Frac, b: Frac): boolean {
  return compare(a, b) === 0
}

export function isInt(a: Frac): boolean {
  return a.d === 1
}

export function toNumber(a: Frac): number {
  return a.n / a.d
}

/** Parse a plain decimal such as '-12.375' exactly. */
export function fromDecimal(value: string | number): Frac {
  const s = typeof value === 'number' ? value.toFixed(10).replace(/\.?0+$/, '') : value.trim()
  const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s)
  if (!m || (m[2] === '' && (m[3] ?? '') === '')) throw new Error(`Not a decimal: ${value}`)
  const decimals = m[3] ?? ''
  const n = Number((m[2] || '0') + decimals)
  return of(m[1] ? -n : n, 10 ** decimals.length)
}

/** The decimal expansion of a fraction whose denominator has only the
    factors 2 and 5, or null when the decimal would recur. */
export function toDecimal(a: Frac): string | null {
  let d = a.d
  let places = 0
  while (d % 10 === 0) { d /= 10; places++ }
  while (d % 2 === 0) { d /= 2; places++ }
  while (d % 5 === 0) { d /= 5; places++ }
  if (d !== 1) return null
  const scaled = Math.abs(a.n) * (10 ** places / a.d)
  if (!Number.isSafeInteger(scaled)) return null
  let digits = String(scaled)
  if (places > 0) {
    digits = digits.padStart(places + 1, '0')
    digits = digits.slice(0, -places) + '.' + digits.slice(-places)
  }
  return (a.n < 0 ? '−' : '') + digits
}

/** '3/4', '−3/4' or '5'. Uses the Unicode minus sign. */
export function toString(a: Frac): string {
  const sign = a.n < 0 ? '−' : ''
  return a.d === 1 ? `${sign}${Math.abs(a.n)}` : `${sign}${Math.abs(a.n)}/${a.d}`
}

/** '1 1/2' for improper fractions, otherwise the same as toString. */
export function toMixed(a: Frac): string {
  const whole = Math.floor(Math.abs(a.n) / a.d)
  const rest = Math.abs(a.n) % a.d
  if (a.d === 1 || whole === 0) return toString(a)
  return `${a.n < 0 ? '−' : ''}${whole} ${rest}/${a.d}`
}
