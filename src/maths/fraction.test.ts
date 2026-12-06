import { describe, expect, it } from 'vitest'
import * as Fr from './fraction'
import { andList, br, fixed, fmt, list, money, poly, power, round, roundSf, withUnit } from './format'
import { evalAt, evalExpr, sameAt } from './gen/helpers'
import { hashSeed, makeRng } from './rng'

describe('fraction', () => {
  it('stores fractions in lowest terms with a positive denominator', () => {
    expect(Fr.of(6, 8)).toEqual({ n: 3, d: 4 })
    expect(Fr.of(3, -6)).toEqual({ n: -1, d: 2 })
    expect(Fr.of(-4, -6)).toEqual({ n: 2, d: 3 })
    expect(Fr.of(0, -5)).toEqual({ n: 0, d: 1 })
    expect(Fr.of(7)).toEqual({ n: 7, d: 1 })
  })

  it('refuses a zero denominator and numbers it cannot hold exactly', () => {
    expect(() => Fr.of(1, 0)).toThrow(/zero denominator/)
    expect(() => Fr.of(0.5, 2)).toThrow(/safe integers/)
    expect(() => Fr.of(2 ** 60, 1)).toThrow(/safe integers/)
    expect(() => Fr.div(Fr.of(1), Fr.of(0))).toThrow(/Division by zero/)
  })

  it('finds highest common factors and lowest common multiples', () => {
    expect(Fr.gcd(12, 18)).toBe(6)
    expect(Fr.gcd(-12, 18)).toBe(6)
    expect(Fr.gcd(0, 5)).toBe(5)
    expect(Fr.gcd(17, 5)).toBe(1)
    expect(Fr.lcm(4, 6)).toBe(12)
    expect(Fr.lcm(0, 6)).toBe(0)
  })

  it('adds, subtracts, multiplies and divides exactly', () => {
    expect(Fr.add(Fr.of(1, 2), Fr.of(1, 3))).toEqual(Fr.of(5, 6))
    expect(Fr.add(Fr.of(1, 10), Fr.of(2, 10))).toEqual(Fr.of(3, 10))
    expect(Fr.sub(Fr.of(1, 2), Fr.of(3, 4))).toEqual(Fr.of(-1, 4))
    expect(Fr.mul(Fr.of(2, 3), Fr.of(9, 4))).toEqual(Fr.of(3, 2))
    expect(Fr.div(Fr.of(5, 4), Fr.of(1, 5))).toEqual(Fr.of(25, 4))
    expect(Fr.neg(Fr.of(2, 3))).toEqual(Fr.of(-2, 3))
    expect(Fr.pow(Fr.of(2, 3), 3)).toEqual(Fr.of(8, 27))
    expect(Fr.pow(Fr.of(2, 3), -2)).toEqual(Fr.of(9, 4))
    expect(Fr.pow(Fr.of(5), 0)).toEqual(Fr.of(1))
  })

  it('agrees with brute-force arithmetic on small fractions', () => {
    for (let a = -6; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = -6; c <= 6; c++) for (let d = 1; d <= 6; d++) {
      const x = Fr.of(a, b)
      const y = Fr.of(c, d)
      const s = Fr.add(x, y)
      expect(s.n * b * d === (a * d + c * b) * s.d).toBe(true)
      const p = Fr.mul(x, y)
      expect(p.n * b * d === a * c * p.d).toBe(true)
      expect(Fr.compare(x, y)).toBe(Math.sign(a * d - c * b))
      expect(Fr.gcd(s.n, s.d) <= 1 || s.n === 0).toBe(true)
    }
  })

  it('compares fractions', () => {
    expect(Fr.compare(Fr.of(1, 3), Fr.of(1, 2))).toBeLessThan(0)
    expect(Fr.compare(Fr.of(-1, 3), Fr.of(-1, 2))).toBeGreaterThan(0)
    expect(Fr.compare(Fr.of(2, 4), Fr.of(1, 2))).toBe(0)
    expect(Fr.eq(Fr.of(10, 4), Fr.of(5, 2))).toBe(true)
    expect(Fr.isInt(Fr.of(8, 4))).toBe(true)
    expect(Fr.isInt(Fr.of(8, 3))).toBe(false)
    expect(Fr.toNumber(Fr.of(3, 8))).toBe(0.375)
  })

  it('converts to and from decimals without floating-point error', () => {
    expect(Fr.fromDecimal('0.1')).toEqual(Fr.of(1, 10))
    expect(Fr.fromDecimal('-12.375')).toEqual(Fr.of(-99, 8))
    expect(Fr.fromDecimal(0.3)).toEqual(Fr.of(3, 10))
    expect(Fr.fromDecimal('7')).toEqual(Fr.of(7))
    expect(() => Fr.fromDecimal('abc')).toThrow(/Not a decimal/)
    expect(Fr.add(Fr.fromDecimal('0.1'), Fr.fromDecimal('0.2'))).toEqual(Fr.fromDecimal('0.3'))
    expect(Fr.toDecimal(Fr.of(3, 8))).toBe('0.375')
    expect(Fr.toDecimal(Fr.of(-7, 20))).toBe('−0.35')
    expect(Fr.toDecimal(Fr.of(12))).toBe('12')
    expect(Fr.toDecimal(Fr.of(1, 3))).toBeNull()
  })

  it('writes fractions and mixed numbers', () => {
    expect(Fr.toString(Fr.of(3, 4))).toBe('3/4')
    expect(Fr.toString(Fr.of(-3, 4))).toBe('−3/4')
    expect(Fr.toString(Fr.of(10, 2))).toBe('5')
    expect(Fr.toMixed(Fr.of(3, 2))).toBe('1 1/2')
    expect(Fr.toMixed(Fr.of(-7, 4))).toBe('−1 3/4')
    expect(Fr.toMixed(Fr.of(3, 4))).toBe('3/4')
    expect(Fr.toMixed(Fr.of(8, 4))).toBe('2')
  })
})

describe('number formatting', () => {
  it('rounds halves away from zero without binary surprises', () => {
    expect(round(1.005, 2)).toBe(1.01)
    expect(round(2.675, 2)).toBe(2.68)
    expect(round(0.5)).toBe(1)
    expect(round(-0.5)).toBe(-1)
    expect(round(-2.5)).toBe(-3)
    expect(round(1234.5678, 1)).toBe(1234.6)
    expect(round(1250, -2)).toBe(1300)
    expect(Object.is(round(-0.001, 2), 0)).toBe(true)
    expect(roundSf(0.004567, 2)).toBe(0.0046)
    expect(roundSf(123456, 2)).toBe(120000)
    expect(roundSf(9.96, 2)).toBe(10)
    expect(roundSf(0, 3)).toBe(0)
  })

  it('never shows a floating-point artefact', () => {
    expect(fmt(0.1 + 0.2)).toBe('0.3')
    expect(fmt(1.1 * 3)).toBe('3.3')
    expect(fmt(4.35 * 100)).toBe('435')
    expect(fmt(2.5)).toBe('2.5')
    expect(fmt(3.0)).toBe('3')
    expect(fmt(-0)).toBe('0')
    expect(fmt(-1e-9)).toBe('0')
    expect(fmt(1 / 3, 3)).toBe('0.333')
    expect(fmt(1200000)).toBe('1200000')
    expect(fmt(0.0000034, 8)).toBe('0.0000034')
  })

  it('uses the Unicode minus sign for negative numbers', () => {
    expect(fmt(-4)).toBe('−4')
    expect(fmt(-0.25)).toBe('−0.25')
    expect(fixed(-1.5, 2)).toBe('−1.50')
    expect(money(-3)).toBe('−£3')
    expect(br(-4)).toBe('(−4)')
    expect(br(4)).toBe('4')
  })

  it('formats fixed decimals, money, units and powers', () => {
    expect(fixed(2, 2)).toBe('2.00')
    expect(fixed(2.345, 2)).toBe('2.35')
    expect(money(45)).toBe('£45')
    expect(money(4.5)).toBe('£4.50')
    expect(money(0.1 + 0.2)).toBe('£0.30')
    expect(withUnit('12', 'cm')).toBe('12 cm')
    expect(withUnit('35', '°')).toBe('35°')
    expect(withUnit('40', '%')).toBe('40%')
    expect(withUnit('7')).toBe('7')
    expect(power('x', 1)).toBe('x')
    expect(power('x', 2)).toBe('x²')
    expect(power('10', -12)).toBe('10⁻¹²')
  })

  it('writes algebra the way it is written by hand', () => {
    expect(poly([[1, 'x²'], [-2, 'x'], [-15, '']])).toBe('x² − 2x − 15')
    expect(poly([[-1, 'x'], [1, 'y']])).toBe('−x + y')
    expect(poly([[0, 'x'], [3, '']])).toBe('3')
    expect(poly([[0, 'x'], [0, '']])).toBe('0')
    expect(poly([[2.5, 'x'], [1, '']])).toBe('2.5x + 1')
    expect(list([3, -5, 0.5])).toBe('3, −5, 0.5')
    expect(andList(['a'])).toBe('a')
    expect(andList(['a', 'b', 'c'])).toBe('a, b and c')
  })
})

describe('expression evaluator used by the verifiers', () => {
  it('follows the order of operations exactly', () => {
    expect(evalExpr('3 + 4 × 2')).toEqual(Fr.of(11))
    expect(evalExpr('(3 + 4) × 2')).toEqual(Fr.of(14))
    expect(evalExpr('20 − 12 ÷ 4')).toEqual(Fr.of(17))
    expect(evalExpr('2 × 3²')).toEqual(Fr.of(18))
    expect(evalExpr('−3²')).toEqual(Fr.of(-9))
    expect(evalExpr('(−3)²')).toEqual(Fr.of(9))
    expect(evalExpr('1 ÷ 3 + 1 ÷ 6')).toEqual(Fr.of(1, 2))
    expect(evalExpr('0.1 + 0.2')).toEqual(Fr.of(3, 10))
  })

  it('substitutes letters, including implied multiplication', () => {
    expect(evalAt('3x + 2', { x: 4 })).toEqual(Fr.of(14))
    expect(evalAt('x² − 2x − 15', { x: 5 })).toEqual(Fr.of(0))
    expect(evalAt('(x + 3)(x − 2)', { x: 2 })).toEqual(Fr.of(0))
    expect(evalAt('2(x − y)', { x: 5, y: -1 })).toEqual(Fr.of(12))
    expect(sameAt('(x + 3)(x − 2)', 'x² + x − 6', [{ x: 0 }, { x: 1 }, { x: -4 }, { x: 7 }])).toBe(true)
    expect(sameAt('(x + 3)(x − 2)', 'x² + x + 6', [{ x: 0 }, { x: 1 }])).toBe(false)
  })
})

describe('seeded random numbers', () => {
  it('gives the same sequence for the same seed and a different one otherwise', () => {
    const draw = (seed: number): number[] => {
      const r = makeRng(seed)
      return Array.from({ length: 8 }, () => r.int(1, 1000))
    }
    expect(draw(42)).toEqual(draw(42))
    expect(draw(42)).not.toEqual(draw(43))
    expect(hashSeed('a', 1, 2)).toBe(hashSeed('a', 1, 2))
    expect(hashSeed('a', 1, 2)).not.toBe(hashSeed('a', 2, 1))
  })

  it('stays inside the requested ranges', () => {
    const r = makeRng(7)
    const seen = new Set<number>()
    for (let i = 0; i < 2000; i++) {
      const v = r.int(-3, 3)
      expect(Number.isInteger(v) && v >= -3 && v <= 3).toBe(true)
      seen.add(v)
      expect(r.nz(-2, 2)).not.toBe(0)
      const x = r.next()
      expect(x >= 0 && x < 1).toBe(true)
    }
    expect(seen.size).toBe(7)
    const items = [1, 2, 3, 4, 5, 6]
    const shuffled = r.shuffle(items)
    expect([...shuffled].sort((a, b) => a - b)).toEqual(items)
    expect(items).toEqual([1, 2, 3, 4, 5, 6])
    expect(items).toContain(r.pick(items))
  })
})
