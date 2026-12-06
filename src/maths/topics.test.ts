/* Independent re-derivation of answers, topic by topic.

   Each check below works the answer out again inside this file, from the
   numbers the generator drew (read through the internal inspectQuestion) or
   from the prompt text, and then asks checkAnswer to mark it. None of them
   reads the generator's own stored answer. */

import { describe, expect, it } from 'vitest'
import { checkAnswer } from './index'
import { inspectQuestion } from './engine'
import type { Difficulty, Question } from './index'

type Params = Record<string, unknown>
/** The answer as a student might type it, or null when this shape is not covered here. */
type Derive = (p: Params, q: Question) => string | null

const SEEDS = 40
const n = (v: unknown): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`expected a number, got ${String(v)}`)
  return v
}
const ns = (v: unknown): number[] => {
  if (!Array.isArray(v)) throw new Error('expected a list of numbers')
  return v.map(n)
}
const dec = (x: number): string => String(Math.round(x * 1e6) / 1e6)
/** These tests re-derive the value, not the form: a right value that only
    misses "simplest form" still proves the generator's arithmetic. */
const sameValue = (q: Parameters<typeof checkAnswer>[0], input: string): boolean => {
  const r = checkAnswer(q, input)
  return r.correct || r.reason === 'not-simplest'
}
const frac = (num: number, den: number): string => (den < 0 ? `${-num}/${-den}` : `${num}/${den}`)
const total = (xs: number[]): number => xs.reduce((a, b) => a + b, 0)
const hcf = (a: number, b: number): number => {
  let best = 1
  for (let k = 1; k <= Math.min(a, b); k++) if (a % k === 0 && b % k === 0) best = k
  return best
}
/** 'mx + c' written the usual way. */
const linear = (m: number, v: string, c: number): string => {
  const head = m === 1 ? v : m === -1 ? `-${v}` : `${m}${v}`
  return c === 0 ? head : `${head} ${c < 0 ? '-' : '+'} ${Math.abs(c)}`
}
/** All ordered pairs of counters, with or without putting the first one back. */
const pairs = (counts: number[], replace: boolean): [number, number][] => {
  const bag = counts.flatMap((c, colour) => Array.from({ length: c }, () => colour))
  const out: [number, number][] = []
  bag.forEach((a, i) => bag.forEach((b, j) => {
    if (replace || i !== j) out.push([a, b])
  }))
  return out
}
const share = <T>(all: T[], test: (x: T) => boolean): string => frac(all.filter(test).length, all.length)
const dice = (): [number, number][] => [1, 2, 3, 4, 5, 6].flatMap((a) => [1, 2, 3, 4, 5, 6].map((b): [number, number] => [a, b]))

const bagEvent = (p: Params): string | null => {
  const all = pairs(ns(p.counts), p.replace === true)
  switch (p.kind) {
    case 'both-first':
      return share(all, ([a, b]) => a === 0 && b === 0)
    case 'same':
      return share(all, ([a, b]) => a === b)
    case 'different':
      return share(all, ([a, b]) => a !== b)
    case 'at-least-one':
      return share(all, ([a, b]) => a === 0 || b === 0)
    default:
      return null
  }
}

const CHECKS: Record<string, Derive> = {
  'fractions-four-operations': (p) => {
    const [a, b] = ns(p.x)
    const [c, d] = ns(p.y)
    switch (p.op) {
      case '+':
        return frac(a * d + c * b, b * d)
      case '-':
        return frac(a * d - c * b, b * d)
      case '*':
        return frac(a * c, b * d)
      case '/':
        return frac(a * d, b * c)
      case 'left':
        return frac(b * d - a * d - c * b, b * d)
      case 'leftMoney':
        return frac(n(p.total) * (b * d - a * d - c * b), b * d)
      default:
        return null
    }
  },
  'simultaneous-equations': (p) => {
    const [[a1, b1, c1], [a2, b2, c2]] = (p.eqs as unknown[]).map(ns)
    const det = a1 * b2 - a2 * b1
    const x = (c1 * b2 - c2 * b1) / det
    const y = (a1 * c2 - a2 * c1) / det
    // The word problems work in pence and ask for one price in pounds.
    if (p.ask === 'x' || p.ask === 'y') return dec((p.ask === 'x' ? x : y) / 100)
    return `x = ${x}, y = ${y}`
  },
  pythagoras: (p) => {
    if (p.find === 'hypotenuse') return dec(Math.sqrt(n(p.a) ** 2 + n(p.b) ** 2))
    if (p.find === 'short') return dec(Math.sqrt(n(p.c) ** 2 - n(p.a) ** 2))
    if (p.find === 'distance') {
      const [x1, y1] = ns(p.p1)
      const [x2, y2] = ns(p.p2)
      return dec(Math.hypot(x2 - x1, y2 - y1))
    }
    return null
  },
  'averages-range': (p) => {
    if (p.stat === 'missing') return dec(n(p.n) * n(p.mean) - total(ns(p.known)))
    if (p.stat === 'added') return dec((n(p.n) + 1) * n(p.mean2) - n(p.n) * n(p.mean1))
    if (p.stat === 'combined') return frac(n(p.nA) * n(p.mA) + n(p.nB) * n(p.mB), n(p.nA) + n(p.nB))
    const data = ns(p.data)
    const sorted = [...data].sort((a, b) => a - b)
    if (p.stat === 'mean') return dec(total(data) / data.length)
    if (p.stat === 'range') return dec(sorted[sorted.length - 1] - sorted[0])
    if (p.stat === 'median') {
      const mid = sorted.length / 2
      return dec(sorted.length % 2 === 1 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2)
    }
    if (p.stat === 'mode') {
      const count = (v: number): number => data.filter((x) => x === v).length
      const most = Math.max(...data.map(count))
      const modes = [...new Set(data.filter((v) => count(v) === most))]
      expect(modes, 'the mode must be unique').toHaveLength(1)
      return dec(modes[0])
    }
    return null
  },
  'mean-frequency-table': (p) => {
    const xs = ns(p.xs)
    const f = ns(p.f)
    const expanded = xs.flatMap((x, i) => Array.from({ length: f[i] }, () => x))
    if (p.find === 'total') return dec(total(expanded))
    if (p.find === 'mean') return frac(total(expanded), expanded.length)
    if (p.find === 'mode') {
      const most = Math.max(...f)
      expect(f.filter((v) => v === most), 'the modal value must be unique').toHaveLength(1)
      return dec(xs[f.indexOf(most)])
    }
    if (p.find === 'median') {
      const mid = expanded.length / 2
      return dec(expanded.length % 2 === 1 ? expanded[Math.floor(mid)] : (expanded[mid - 1] + expanded[mid]) / 2)
    }
    return null
  },
  'grouped-mean': (p) => {
    const edges = ns(p.edges)
    const f = ns(p.f)
    const sum = total(f.map((fi, i) => (fi * (edges[i] + edges[i + 1])) / 2))
    if (p.find === 'total') return dec(sum)
    if (p.find === 'mean') return dec(sum / total(f))
    return null
  },
  'compound-interest': (p) => {
    const P = n(p.P)
    const years = n(p.n)
    switch (p.kind) {
      case 'simple-interest':
        return dec((P * n(p.rate) * years) / 100)
      case 'simple-total':
        return dec(P + (P * n(p.rate) * years) / 100)
      case 'compound': {
        let v = P
        for (let i = 0; i < years; i++) v += (v * n(p.rate)) / 100
        return dec(v)
      }
      case 'depreciation-loss': {
        let v = P
        for (let i = 0; i < years; i++) v -= (v * n(p.rate)) / 100
        return dec(P - v)
      }
      case 'depreciation-two-rates': {
        let v = P - (P * n(p.r1)) / 100
        for (let i = 1; i < years; i++) v -= (v * n(p.r2)) / 100
        return dec(v)
      }
      default:
        return null
    }
  },
  'speed-distance-time': (p) => {
    if (p.d1 !== undefined) return dec((n(p.d1) + n(p.d2)) / (n(p.d1) / n(p.s1) + n(p.d2) / n(p.s2)))
    if (p.minutes !== undefined) return p.find === 'speed' ? dec(n(p.dist) / (n(p.minutes) / 60)) : dec((n(p.dist) / n(p.speed)) * 60)
    if (p.find === 'speed') return dec(n(p.dist) / n(p.time))
    if (p.find === 'distance') return dec(n(p.speed) * n(p.time))
    if (p.find === 'time') return dec(n(p.dist) / n(p.speed))
    return null
  },
  density: (p) => {
    if (p.dA !== undefined) return dec((n(p.dA) * n(p.vA) + n(p.dB) * n(p.vB)) / (n(p.vA) + n(p.vB)))
    const vol = p.l !== undefined ? n(p.l) * n(p.w) * n(p.h) : n(p.vol)
    if (p.find === 'density') return dec(n(p.mass) / vol)
    if (p.find === 'mass') return dec(n(p.dens) * vol)
    if (p.find === 'volume') return dec(n(p.mass) / n(p.dens))
    return null
  },
  'angles-polygons': (p, q) => {
    const sides = n(p.n)
    if (p.known !== undefined) return dec((sides - 2) * 180 - total(ns(p.known)))
    if (p.find === 'interior-sum') return dec((sides - 2) * 180)
    if (p.find === 'exterior') return frac(360, sides)
    if (p.find === 'interior') return frac(180 * sides - 360, sides)
    if (p.find === 'sides') return frac(360, q.prompt.includes('exterior') ? n(p.given) : 180 - n(p.given))
    return null
  },
  'straight-line-graphs': (p, q) => {
    const [x1, y1] = ns(p.p1)
    if (p.gradient !== undefined) {
      const m = n(p.gradient)
      return Number.isInteger(m) ? `y = ${linear(m, 'x', y1 - m * x1)}` : null
    }
    const [x2, y2] = ns(p.p2)
    if (q.accept.kind === 'exact') return frac(y2 - y1, x2 - x1)
    const m = (y2 - y1) / (x2 - x1)
    return Number.isInteger(m) ? `y = ${linear(m, 'x', y1 - m * x1)}` : null
  },
  percentages: (p) => {
    if (p.amount !== undefined) return dec((n(p.percent) / 100) * n(p.amount))
    if (p.final !== undefined) return dec(n(p.final) / (1 + ((p.up === true ? 1 : -1) * n(p.percent)) / 100))
    return null
  },
  'volume-prisms': (p) => {
    switch (p.shape) {
      case 'cuboid':
        return dec(n(p.l) * n(p.w) * n(p.h))
      case 'triangular-prism':
        return dec((n(p.b) * n(p.h) * n(p.len)) / 2)
      case 'cylinder':
        return dec(Math.PI * n(p.r) ** 2 * n(p.h))
      case 'tank':
        return dec((Math.PI * n(p.r) ** 2 * n(p.h)) / 1000)
      case 'cuboid-reverse': {
        const h = n(p.vol) / (n(p.l) * n(p.w))
        return dec(2 * (n(p.l) * n(p.w) + n(p.l) * h + n(p.w) * h))
      }
      default:
        return null
    }
  },
  'area-perimeter': (p) => {
    switch (p.shape) {
      case 'rectangle':
        return dec(p.find === 'area' ? n(p.l) * n(p.w) : 2 * (n(p.l) + n(p.w)))
      case 'triangle':
        return dec((n(p.b) * n(p.h)) / 2)
      case 'parallelogram':
        return dec(n(p.b) * n(p.h))
      case 'trapezium':
        return dec(((n(p.a) + n(p.b)) * n(p.h)) / 2)
      case 'rectangle-reverse':
        return dec(2 * (n(p.l) + n(p.area) / n(p.l)))
      case 'garden':
        return dec((n(p.l) * n(p.w) - n(p.s) ** 2) * n(p.price))
      default:
        return null
    }
  },
  circles: (p) => {
    switch (p.find) {
      case 'circumference':
        return dec(2 * Math.PI * n(p.radius))
      case 'area':
        return dec(Math.PI * n(p.radius) ** 2)
      case 'area-pi':
      case 'area-from-circumference':
        return `${n(p.radius) ** 2}π`
      case 'circumference-pi':
        return `${2 * n(p.radius)}π`
      case 'semicircle-perimeter':
        return dec((Math.PI * n(p.diameter)) / 2 + n(p.diameter))
      default:
        return null
    }
  },
  'spheres-cones': (p) => {
    const r = n(p.r)
    if (p.shape === 'sphere') return dec(p.find === 'volume' ? (4 / 3) * Math.PI * r ** 3 : 4 * Math.PI * r * r)
    if (p.shape === 'hemisphere') return dec((2 / 3) * Math.PI * r ** 3)
    if (p.shape === 'cone' && p.find === 'volume') return dec((Math.PI * r * r * n(p.h)) / 3)
    if (p.shape === 'cone' && p.find === 'total-surface') return dec(Math.PI * r * r + Math.PI * r * Math.hypot(r, n(p.h)))
    if (p.shape === 'recast') return frac(4 * n(p.R) ** 3, r * r)
    return null
  },
  'single-event-probability': (p) => {
    if (p.hits !== undefined) return frac(ns(p.hits).length, n(p.sides))
    if (p.kind === 'missing-count') return dec(n(p.total) * (1 - n(p.pa) - n(p.pb)))
    if (p.kind === 'add-counters') {
      const [t, b] = ns(p.target)
      for (let k = 1; k < 500; k++) if ((n(p.red) + k) * b === t * (n(p.red) + n(p.blue) + k)) return String(k)
      throw new Error('no whole number of counters reaches the target probability')
    }
    const counts = ns(p.counts)
    const mine = counts[n(p.index)]
    if (p.kind === 'colour') return frac(mine, total(counts))
    if (p.kind === 'not') return frac(total(counts) - mine, total(counts))
    return null
  },
  'combined-events': (p) => {
    if (p.counts !== undefined) return bagEvent(p)
    if (p.kind === 'both') return dec(n(p.p1) * n(p.p2))
    if (p.kind === 'at-least-one') return dec(1 - (1 - n(p.p1)) * (1 - n(p.p2)))
    if (p.kind === 'sum') return share(dice(), ([a, b]) => a + b === n(p.target))
    if (p.kind === 'sum-at-least') return share(dice(), ([a, b]) => a + b >= n(p.target))
    if (p.kind === 'product-odd') return share(dice(), ([a, b]) => (a * b) % 2 === 1)
    return null
  },
  'conditional-probability': (p) => bagEvent(p),
  'factors-multiples-primes': (p) => {
    if (p.x === undefined) return null
    const x = n(p.x)
    const y = n(p.y)
    if (p.kind === 'hcf') return String(hcf(x, y))
    if (p.kind === 'pieces') return String((x + y) / hcf(x, y))
    if (p.kind === 'lcm') {
      for (let m = Math.max(x, y); ; m++) if (m % x === 0 && m % y === 0) return String(m)
    }
    return null
  },
  'ratio-sharing': (p) => {
    if (p.given !== undefined) {
      const given = ns(p.given)
      const g = given.reduce(hcf)
      return given.map((part) => part / g).join(' : ')
    }
    const ratio = ns(p.ratio)
    if (p.amount !== undefined) return frac(n(p.amount) * ratio[n(p.who)], total(ratio))
    if (p.askTotal === true && ratio.length === 2) return frac(n(p.diff) * total(ratio), Math.abs(ratio[0] - ratio[1]))
    return null
  },
  'linear-sequences': (p) => {
    const first = n(p.first)
    const diff = n(p.diff)
    if (p.which !== undefined) return dec(first + (n(p.which) - 1) * diff)
    if (p.limit !== undefined) {
      // First term past the limit, found by walking along the sequence.
      for (let k = 1; k < 5000; k++) {
        const term = first + (k - 1) * diff
        if (diff > 0 ? term > n(p.limit) : term < n(p.limit)) return String(k)
      }
      throw new Error('the sequence never passes the limit')
    }
    if (p.value !== undefined) return frac(n(p.value) - first + diff, diff)
    return linear(diff, 'n', first - diff)
  },
  bounds: (p) => {
    const side = p.upper === true ? 1 : -1
    if (p.top !== undefined) return dec((n(p.top) + (side * n(p.topUnit)) / 2) / (n(p.bottom) - (side * n(p.bottomUnit)) / 2))
    if (p.L !== undefined) {
      const L = n(p.L) + (side * n(p.unit)) / 2
      const W = n(p.W) + (side * n(p.unit)) / 2
      return dec(p.area === true ? L * W : 2 * (L + W))
    }
    return dec(n(p.value) + (side * n(p.unit)) / 2)
  },
  'quadratics-factorising': (p, q) => {
    const [r1, r2] = ns(p.roots)
    // Both roots must satisfy x² + bx + c = 0, and nothing else may.
    for (const x of [r1, r2]) expect(x * x + n(p.b) * x + n(p.c), `x = ${x}`).toBe(0)
    expect(n(p.b)).toBe(-(r1 + r2))
    // A length must be positive, so the rectangle problems keep one root.
    if (q.accept.kind === 'exact') return String(Math.max(r1, r2))
    return `x = ${r1} or x = ${r2}`
  },
}

describe('answers re-derived independently of the generators', () => {
  for (const [topicId, derive] of Object.entries(CHECKS)) {
    it(topicId, () => {
      let checked = 0
      const failures: string[] = []
      for (const difficulty of [1, 2, 3] as Difficulty[]) {
        for (let seed = 1; seed <= SEEDS; seed++) {
          const { question, params } = inspectQuestion(topicId, { tier: 'higher', difficulty, seed })
          const mine = derive(params, question)
          if (mine === null) continue
          checked++
          if (!sameValue(question, mine) && failures.length < 5) failures.push(`${question.id}: ${question.prompt} | engine says ${question.answer}, re-derived ${mine}`)
        }
      }
      expect(failures).toEqual([])
      expect(checked).toBeGreaterThanOrEqual(SEEDS)
    })
  }

  it('fractions: the sum or difference read back from the prompt matches the answer', () => {
    let checked = 0
    for (let seed = 1; seed <= 80; seed++) {
      const { question } = inspectQuestion('fractions-four-operations', { tier: 'foundation', difficulty: 1, seed })
      const m = /^Work out (\d+)\/(\d+) ([+−]) (\d+)\/(\d+)\./.exec(question.prompt)
      expect(m, question.prompt).not.toBeNull()
      if (!m) continue
      const [a, b, c, d] = [m[1], m[2], m[4], m[5]].map(Number)
      const top = m[3] === '+' ? a * d + c * b : a * d - c * b
      expect(sameValue(question, `${top}/${b * d}`), question.prompt).toBe(true)
      expect(sameValue(question, `${top + 1}/${b * d}`), question.prompt).toBe(false)
      checked++
    }
    expect(checked).toBe(80)
  })

  it('linear equations: the solution satisfies the equation printed in the prompt', () => {
    let checked = 0
    for (let seed = 1; seed <= 80; seed++) {
      const { question } = inspectQuestion('linear-equations', { tier: 'foundation', difficulty: 1, seed })
      const m = /^Solve (−?\d*)x ([+−]) (\d+) = (−?\d+)$/.exec(question.prompt)
      if (!m) continue
      const sign = (s: string): number => Number(s.replace('−', '-'))
      const a = m[1] === '' ? 1 : m[1] === '−' ? -1 : sign(m[1])
      const b = (m[2] === '+' ? 1 : -1) * Number(m[3])
      const c = sign(m[4])
      expect(checkAnswer(question, `x = ${c - b}/${a}`.replace('/-', '/−')).correct || checkAnswer(question, frac(c - b, a)).correct, question.prompt).toBe(true)
      checked++
    }
    expect(checked).toBeGreaterThanOrEqual(20)
  })

  it('recurring decimals: long division of the answer reproduces the recurring digits', () => {
    for (const difficulty of [1, 2, 3] as Difficulty[]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { question, params } = inspectQuestion('recurring-decimals', { tier: 'higher', difficulty, seed })
        const a = question.accept
        expect(a.kind).toBe('exact')
        if (a.kind !== 'exact') continue
        const digits = String(params.digits)
        let rest = a.num % a.den
        let out = ''
        for (let i = 0; i < digits.length; i++) {
          rest *= 10
          out += Math.floor(rest / a.den)
          rest %= a.den
        }
        expect(out, question.prompt).toBe(digits)
        expect(Math.floor(a.num / a.den), question.prompt).toBe(typeof params.whole === 'number' ? params.whole : 0)
        expect(question.prompt).toContain(digits.slice(0, 4))
      }
    }
  })

  it('fractional and negative indices: the stored fraction equals the power', () => {
    for (const difficulty of [1, 2, 3] as Difficulty[]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { question, params } = inspectQuestion('fractional-negative-indices', { tier: 'higher', difficulty, seed })
        const a = question.accept
        expect(a.kind).toBe('exact')
        if (a.kind !== 'exact') continue
        expect(a.num / a.den, question.prompt).toBeCloseTo(Math.pow(n(params.base), n(params.expN) / n(params.expD)), 9)
      }
    }
  })
})
