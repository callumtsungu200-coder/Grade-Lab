/* Shared building blocks for the topic generators.

   A generator is a pure function (rng, difficulty, tier) → Draft. The Draft
   carries the prompt, the answer with its marking spec, the worked solution,
   candidate wrong answers for multiple choice, and a verify() that confirms
   the answer by a different route from the one used to build it. The engine
   (engine.ts) turns a Draft into a Question in any format. */

import * as Fr from '../fraction'
import { fixed, fmt, money, poly, withUnit } from '../format'
import { normText } from '../check'
import type { Rng } from '../rng'
import type { AcceptSpec, Difficulty, Tier } from '../types'

export interface Draft {
  prompt: string
  answer: string
  accept: AcceptSpec
  /** Working, one line per step, with this question's numbers. */
  steps: string[]
  /** Why the method works. */
  why: string
  /** One to three common mistakes for this question type. */
  mistakes: string[]
  /** Wrong answers those mistakes lead to, formatted like the answer. */
  wrong: string[]
  /** Confirms the answer by an independent route. */
  verify: () => boolean
  /** The raw numbers behind the question. Internal: used by tests only. */
  params?: Record<string, unknown>
}

export type Gen = (r: Rng, d: Difficulty, tier: Tier) => Draft

/** Thrown by a generator to reject an unsuitable draw; the engine retries. */
export const RETRY = Symbol('retry')

export function need(cond: boolean): asserts cond {
  if (!cond) throw RETRY
}

export interface Ans {
  answer: string
  accept: AcceptSpec
}

export interface NumOpts {
  unit?: string
  /** Text before the number, such as 'x = '. */
  pre?: string
  money?: boolean
  /** Show improper fractions as mixed numbers. */
  mixed?: boolean
}

/** A value formatted the way an answer is displayed. */
export function show(v: number | Fr.Frac, o: NumOpts = {}): string {
  let body: string
  if (typeof v === 'number') body = o.money ? money(v) : fmt(v)
  else if (o.money) body = money(Fr.toNumber(v))
  else body = o.mixed ? Fr.toMixed(v) : Fr.toString(v)
  return (o.pre ?? '') + withUnit(body, o.unit)
}

/** An exact answer: marked as a rational number. */
export function exact(v: number | Fr.Frac, o: NumOpts = {}): Ans {
  const f = typeof v === 'number' ? Fr.fromDecimal(v) : v
  return { answer: show(v, o), accept: { kind: 'exact', num: f.n, den: f.d } }
}

export function showApprox(v: number, dp: number, o: NumOpts = {}): string {
  return (o.pre ?? '') + withUnit((o.money ? '£' : '') + fixed(v, dp), o.unit)
}

/** A rounded answer: marked to `dp` decimal places. */
export function approx(v: number, dp: number, o: NumOpts = {}): Ans {
  return { answer: showApprox(v, dp, o), accept: { kind: 'approx', value: v, dp } }
}

export function showRatio(parts: readonly number[]): string {
  return parts.join(' : ')
}

export function ratioAns(parts: readonly number[]): Ans {
  return { answer: showRatio(parts), accept: { kind: 'ratio', parts: parts.slice() } }
}

/** A text answer. The displayed form is always accepted. */
export function text(display: string, accepted: readonly string[] = []): Ans {
  const all = [display, ...accepted]
  const seen = new Set<string>()
  const out: string[] = []
  for (const a of all) {
    const key = normText(a)
    if (!seen.has(key)) {
      seen.add(key)
      out.push(a)
    }
  }
  return { answer: display, accept: { kind: 'text', accepted: out } }
}

export function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [items.slice()]
  const out: T[][] = []
  items.forEach((item, i) => {
    for (const rest of permutations([...items.slice(0, i), ...items.slice(i + 1)])) out.push([item, ...rest])
  })
  return out
}

/** Every ordering of a sum of terms, as accepted text forms. */
export function polyAccept(terms: readonly (readonly [number, string])[], pre = '', post = ''): string[] {
  const live = terms.filter(([c]) => c !== 0)
  return permutations(live).map((p) => pre + poly(p) + post)
}

/** Accepted ways to type two values, e.g. 'x = 2 or x = −5', '2, −5'. */
export function pairAccept(a: string, b: string, name = 'x'): string[] {
  const out: string[] = []
  for (const [p, q] of [[a, b], [b, a]]) {
    out.push(`${name}=${p} or ${name}=${q}`, `${name}=${p}, ${name}=${q}`, `${name}=${p} and ${name}=${q}`, `${name}=${p},${q}`, `${p},${q}`, `${p} or ${q}`, `${p} and ${q}`, `${name}=${p} or ${q}`)
  }
  return out
}

/** Accepted ways to type an (x, y) pair such as a coordinate or a vector. */
export function pointAccept(x: number, y: number): string[] {
  return [`(${fmt(x)},${fmt(y)})`, `${fmt(x)},${fmt(y)}`, `x=${fmt(x)},y=${fmt(y)}`]
}

export function point(x: number, y: number): string {
  return `(${fmt(x)}, ${fmt(y)})`
}

export function isPrime(n: number): boolean {
  if (n < 2) return false
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false
  return true
}

/** Prime factors with multiplicity, smallest first: 360 → [2, 2, 2, 3, 3, 5]. */
export function primeFactors(n: number): number[] {
  const out: number[] = []
  let m = n
  for (let p = 2; p * p <= m; p++) {
    while (m % p === 0) {
      out.push(p)
      m /= p
    }
  }
  if (m > 1) out.push(m)
  return out
}

export function close(a: number, b: number, eps = 1e-9): boolean {
  return Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b))
}

export function sum(xs: readonly number[]): number {
  return xs.reduce((a, b) => a + b, 0)
}

export const deg = (x: number): number => (x * Math.PI) / 180
export const toDeg = (x: number): number => (x * 180) / Math.PI

/** Evaluate plain arithmetic text exactly: + − × ÷, brackets, ² and ³,
    with the usual order of operations. Used by verify() checks so that an
    answer built with ordinary arithmetic is confirmed by parsing the prompt. */
export function evalExpr(src: string): Fr.Frac {
  const tokens = src.replace(/\s+/g, '').match(/\d+(?:\.\d+)?|[+\-−×÷()²³]/g) ?? []
  if (tokens.join('') !== src.replace(/\s+/g, '')) throw new Error(`Cannot read expression: ${src}`)
  let i = 0
  const peek = (): string | undefined => tokens[i]
  const primary = (): Fr.Frac => {
    const t = tokens[i++]
    if (t === '(') {
      const v = expr()
      if (tokens[i++] !== ')') throw new Error(`Unbalanced brackets: ${src}`)
      return v
    }
    if (t === undefined || !/^\d/.test(t)) throw new Error(`Unexpected token in: ${src}`)
    return Fr.fromDecimal(t)
  }
  const postfix = (): Fr.Frac => {
    let v = primary()
    while (peek() === '²' || peek() === '³') v = Fr.pow(v, tokens[i++] === '²' ? 2 : 3)
    return v
  }
  const unary = (): Fr.Frac => {
    if (peek() === '-' || peek() === '−') {
      i++
      return Fr.neg(unary())
    }
    return postfix()
  }
  const term = (): Fr.Frac => {
    let v = unary()
    while (peek() === '×' || peek() === '÷') v = tokens[i++] === '×' ? Fr.mul(v, unary()) : Fr.div(v, unary())
    return v
  }
  function expr(): Fr.Frac {
    let v = term()
    while (peek() === '+' || peek() === '-' || peek() === '−') v = tokens[i++] === '+' ? Fr.add(v, term()) : Fr.sub(v, term())
    return v
  }
  const out = expr()
  if (i !== tokens.length) throw new Error(`Trailing input in: ${src}`)
  return out
}

/** Evaluate algebra text such as '3(2x + 5)' or '(x + 3)(x − 5)' at the given
    values: each letter becomes its value in brackets and implied
    multiplication is written in. Only the powers ² and ³ are understood. */
export function evalAt(src: string, values: Record<string, number>): Fr.Frac {
  let s = src.replace(/[a-zA-Z]/g, (ch) => {
    if (!(ch in values)) throw new Error(`No value for '${ch}' in: ${src}`)
    return `(${fmt(values[ch])})`
  })
  s = s.replace(/\s+/g, '')
  let previous = ''
  while (previous !== s) {
    previous = s
    s = s.replace(/([\d)²³])\(/, '$1×(')
  }
  return evalExpr(s)
}

/** True when two pieces of algebra text agree at every listed set of values. */
export function sameAt(a: string, b: string, points: readonly Record<string, number>[]): boolean {
  return points.every((p) => Fr.eq(evalAt(a, p), evalAt(b, p)))
}
