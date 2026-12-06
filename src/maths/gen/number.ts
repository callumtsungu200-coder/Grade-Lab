/* Number topics: order of operations, negatives, fractions, FDP, rounding,
   factors and primes, powers, indices, standard form, percentages, and the
   Higher-only surds, recurring decimals, bounds and fractional indices. */

import * as Fr from '../fraction'
import { parseNumber } from '../check'
import { br, fixed, fmt, money, poly, power, roundSf, sup } from '../format'
import { close, evalExpr, exact, isPrime, need, permutations, primeFactors, show, showApprox, approx, text, type Ans, type Draft, type Gen, type NumOpts } from './helpers'
import type { TopicDef } from '../topics'

const half = Fr.of(1, 2)
const dec = (f: Fr.Frac): string => Fr.toDecimal(f) ?? Fr.toString(f)

/* ---------- order of operations ---------- */

const orderOfOperations: Gen = (r, d) => {
  let expr: string
  let value: number
  let steps: string[]
  let wrong: number[]
  let slip: string
  if (d === 1) {
    const b = r.int(2, 9)
    const c = r.int(2, 9)
    if (r.bool()) {
      const a = r.int(2, 20)
      expr = `${a} + ${b} × ${c}`
      value = a + b * c
      steps = [`Multiply first: ${b} × ${c} = ${b * c}`, `Then add: ${a} + ${b * c} = ${value}`]
      wrong = [(a + b) * c, a + b + c, a * b + c]
      slip = `Working from left to right, (${a} + ${b}) × ${c}, gives ${(a + b) * c}.`
    } else {
      const a = b * c + r.int(1, 20)
      expr = `${a} − ${b} × ${c}`
      value = a - b * c
      steps = [`Multiply first: ${b} × ${c} = ${b * c}`, `Then subtract: ${a} − ${b * c} = ${value}`]
      wrong = [(a - b) * c, a - b - c, a + b * c]
      slip = `Working from left to right, (${a} − ${b}) × ${c}, gives ${(a - b) * c}.`
    }
  } else if (d === 2) {
    const a = r.int(2, 9)
    const b = r.int(2, 9)
    const c = r.int(2, 6)
    const f = r.int(2, 6)
    const k = r.int(2, 9)
    const e = f * k
    expr = `(${a} + ${b}) × ${c} − ${e} ÷ ${f}`
    value = (a + b) * c - k
    steps = [
      `Brackets first: ${a} + ${b} = ${a + b}`,
      `Multiply: ${a + b} × ${c} = ${(a + b) * c}`,
      `Divide: ${e} ÷ ${f} = ${k}`,
      `Subtract: ${(a + b) * c} − ${k} = ${fmt(value)}`,
    ]
    wrong = [a + b * c - k, (a + b) * c + k, ((a + b) * c - e) / f]
    slip = `Subtracting before dividing, (${(a + b) * c} − ${e}) ÷ ${f}, gives ${fmt(((a + b) * c - e) / f, 2)}.`
  } else {
    const a = r.int(2, 15)
    const g = r.int(2, 5)
    const b = g * r.int(1, 4)
    const t = r.int(2, 5)
    const e = r.int(1, 6)
    const c = e + t
    expr = `${a} + ${b} × (${c} − ${e})² ÷ ${g}`
    value = a + (b * t * t) / g
    steps = [
      `Brackets first: ${c} − ${e} = ${t}`,
      `Powers next: ${t}² = ${t * t}`,
      `Multiply: ${b} × ${t * t} = ${b * t * t}`,
      `Divide: ${b * t * t} ÷ ${g} = ${(b * t * t) / g}`,
      `Add: ${a} + ${(b * t * t) / g} = ${value}`,
    ]
    wrong = [((a + b) * t * t) / g, a + (b * t * 2) / g, a + (b * t) ** 2 / g]
    slip = `Doubling instead of squaring (${t}² is not ${t * 2}) gives ${fmt(a + (b * t * 2) / g, 2)}.`
  }
  return {
    prompt: `Work out the value of ${expr}`,
    ...exact(value),
    steps,
    why: 'Brackets come first, then powers, then multiplication and division, then addition and subtraction. Everyone follows the same order so that a calculation has only one answer.',
    mistakes: [slip, 'Adding or subtracting before multiplying or dividing.'],
    wrong: wrong.map((w) => fmt(w, 2)),
    verify: () => Fr.eq(evalExpr(expr), Fr.fromDecimal(value)),
    params: { expr, value },
  }
}

/* ---------- negative numbers ---------- */

const walk = (start: number, delta: number): number => {
  let p = start
  for (let i = 0; i < Math.abs(delta); i++) p += delta > 0 ? 1 : -1
  return p
}
const repeatedAdd = (a: number, times: number): number => {
  let s = 0
  for (let i = 0; i < Math.abs(times); i++) s += a
  return times < 0 ? -s : s
}

const negativeNumbers: Gen = (r, d) => {
  if (d === 1) {
    const k = r.int(0, 2)
    const a = k === 1 ? r.int(-9, 9) : r.int(-15, -2)
    const b = r.int(2, 15)
    let expr: string
    let value: number
    let step: string
    let wrong: number[]
    if (k === 0) {
      expr = `${fmt(a)} + ${b}`
      value = a + b
      step = `Start at ${fmt(a)} on the number line and move ${b} to the right: ${fmt(value)}`
      wrong = [a - b, -a + b, -(a + b)]
    } else if (k === 1) {
      expr = `${fmt(a)} − ${b}`
      value = a - b
      step = `Start at ${fmt(a)} on the number line and move ${b} to the left: ${fmt(value)}`
      wrong = [b - a, a + b, -a - b]
    } else {
      expr = `${fmt(a)} − (${fmt(-b)})`
      value = a + b
      step = `Subtracting a negative is the same as adding: ${fmt(a)} + ${b} = ${fmt(value)}`
      wrong = [a - b, -a - b, -(a + b)]
    }
    need(value !== 0)
    return {
      prompt: `Work out ${expr}`,
      ...exact(value),
      steps: [k === 2 ? `Rewrite ${expr} as ${fmt(a)} + ${b}` : `Think of a number line with ${fmt(a)} marked on it`, step],
      why: 'Adding moves right on the number line and subtracting moves left. Subtracting a negative number reverses the direction, so it moves right.',
      mistakes: [`Ignoring a negative sign gives ${fmt(wrong[0])}.`, 'Treating "minus a negative" as a subtraction instead of an addition.'],
      wrong: wrong.map((w) => fmt(w)),
      verify: () => walk(a, k === 1 ? -b : b) === value && Fr.eq(evalExpr(expr), Fr.of(value)),
      params: { value },
    }
  }
  if (d === 2) {
    const k = r.int(0, 2)
    if (k === 0) {
      const a = r.nz(-12, 12)
      const b = r.nz(-12, 12)
      need(a < 0 || b < 0)
      need(Math.abs(a) > 1 && Math.abs(b) > 1)
      const value = a * b
      return {
        prompt: `Work out ${fmt(a)} × ${br(b)}`,
        ...exact(value),
        steps: [`Multiply the sizes: ${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(value)}`, `${a < 0 && b < 0 ? 'The signs are the same, so the answer is positive' : 'The signs are different, so the answer is negative'}: ${fmt(value)}`],
        why: 'Two numbers with the same sign multiply to a positive; two with different signs multiply to a negative.',
        mistakes: [`Getting the sign wrong gives ${fmt(-value)}.`, `Adding instead of multiplying gives ${fmt(a + b)}.`],
        wrong: [-value, a + b, a - b].map((w) => fmt(w)),
        verify: () => repeatedAdd(a, b) === value,
        params: { value },
      }
    }
    if (k === 1) {
      const b = r.nz(-12, 12)
      const q = r.nz(-12, 12)
      need(Math.abs(b) > 1 && Math.abs(q) > 1 && (b < 0 || q < 0))
      const a = b * q
      return {
        prompt: `Work out ${fmt(a)} ÷ ${br(b)}`,
        ...exact(q),
        steps: [`Divide the sizes: ${Math.abs(a)} ÷ ${Math.abs(b)} = ${Math.abs(q)}`, `${a < 0 === b < 0 ? 'The signs are the same, so the answer is positive' : 'The signs are different, so the answer is negative'}: ${fmt(q)}`],
        why: 'Division follows the same sign rules as multiplication: same signs give a positive, different signs give a negative.',
        mistakes: [`Getting the sign wrong gives ${fmt(-q)}.`, 'Assuming any calculation with a negative number has a negative answer.'],
        wrong: [-q, q + 1, -(q + 1), a - b].map((w) => fmt(w)),
        verify: () => repeatedAdd(b, q) === a,
        params: { value: q },
      }
    }
    const a = r.int(-9, -2)
    const b = r.int(2, 9)
    const c = r.int(-9, -2)
    const value = a * b - c
    return {
      prompt: `Work out ${fmt(a)} × ${b} − (${fmt(c)})`,
      ...exact(value),
      steps: [`Multiply first: ${fmt(a)} × ${b} = ${fmt(a * b)}`, `Subtracting ${fmt(c)} is the same as adding ${-c}: ${fmt(a * b)} + ${-c} = ${fmt(value)}`],
      why: 'Multiplication is done before subtraction, and subtracting a negative number is the same as adding its positive.',
      mistakes: [`Subtracting ${-c} instead of adding it gives ${fmt(a * b + c)}.`, `Losing the sign of the product gives ${fmt(-a * b - c)}.`],
      wrong: [a * b + c, -a * b - c, -a * b + c].map((w) => fmt(w)),
      verify: () => Fr.eq(evalExpr(`${fmt(a)} × ${b} − (${fmt(c)})`), Fr.of(value)) && repeatedAdd(a, b) - c === value,
      params: { value },
    }
  }
  const o: NumOpts = { unit: '°C' }
  if (r.bool()) {
    const start = r.int(-12, -1)
    const rise = r.int(5, 18)
    const fall = r.int(4, 20)
    const value = start + rise - fall
    need(value !== 0 && value !== start)
    const place = r.pick(['a mountain hut', 'a weather station', 'a greenhouse', 'a ski resort'])
    return {
      prompt: `At midnight the temperature at ${place} was ${fmt(start)}°C. By midday it had risen by ${rise}°C. By the evening it had then fallen by ${fall}°C. Work out the temperature in the evening.`,
      ...exact(value, o),
      steps: [`Rise of ${rise}°C: ${fmt(start)} + ${rise} = ${fmt(start + rise)}`, `Fall of ${fall}°C: ${fmt(start + rise)} − ${fall} = ${fmt(value)}`, `The evening temperature is ${fmt(value)}°C`],
      why: 'A rise is an addition and a fall is a subtraction, taken one after the other along the number line.',
      mistakes: [`Treating the start as ${fmt(-start)}°C instead of ${fmt(start)}°C gives ${fmt(-start + rise - fall)}°C.`, `Adding the fall instead of subtracting it gives ${fmt(start + rise + fall)}°C.`],
      wrong: [-start + rise - fall, start + rise + fall, start - rise + fall].map((w) => show(w, o)),
      verify: () => walk(walk(start, rise), -fall) === value,
      params: { start, rise, fall, value },
    }
  }
  const low = r.int(-15, -2)
  const high = r.int(2, 14)
  const value = high - low
  const [c1, c2] = r.shuffle(['Oslo', 'Leeds', 'Cardiff', 'Perth', 'Toronto', 'Derby']).slice(0, 2)
  return {
    prompt: `One night the temperature in ${c1} was ${fmt(low)}°C and the temperature in ${c2} was ${high}°C. Work out the difference between the two temperatures.`,
    ...exact(value, o),
    steps: [`Difference = higher − lower = ${high} − (${fmt(low)})`, `Subtracting a negative is adding: ${high} + ${-low} = ${value}`, `The difference is ${value}°C`],
    why: 'The difference is the distance between the two numbers on the number line, which crosses zero here.',
    mistakes: [`Subtracting the sizes, ${Math.max(high, -low)} − ${Math.min(high, -low)}, gives ${Math.abs(high + low)}°C.`, 'Giving a negative difference: a difference is a distance, so it is positive.'],
    wrong: [Math.abs(high + low), -value, value + 1].map((w) => show(w, o)),
    verify: () => walk(low, value) === high,
    params: { low, high, value },
  }
}

/* ---------- fractions: four operations ---------- */

const DENS = [2, 3, 4, 5, 6, 8, 9, 10, 12]
/** A fraction written exactly as worked out, without simplifying (but never n/n or n/1). */
const rawFrac = (n: number, d: number): string => (d === 1 ? `${n}` : n === d ? '1' : `${n}/${d}`)

function properFrac(r: Parameters<Gen>[0], den: number): Fr.Frac {
  for (;;) {
    const n = r.int(1, den - 1)
    if (Fr.gcd(n, den) === 1) return Fr.of(n, den)
  }
}

const fractionsFourOps: Gen = (r, d) => {
  const o: NumOpts = { mixed: true }
  if (d === 1) {
    const b = r.pick(DENS)
    const dd = r.pick(DENS)
    need(b !== dd)
    let x = properFrac(r, b)
    let y = properFrac(r, dd)
    const plus = r.bool()
    if (!plus && Fr.compare(x, y) < 0) [x, y] = [y, x]
    const value = plus ? Fr.add(x, y) : Fr.sub(x, y)
    need(value.n !== 0)
    const l = Fr.lcm(x.d, y.d)
    const xn = x.n * (l / x.d)
    const yn = y.n * (l / y.d)
    const raw = plus ? xn + yn : xn - yn
    const op = plus ? '+' : '−'
    const naiveDen = plus ? x.d + y.d : x.d - y.d
    const naive = rawFrac(plus ? x.n + y.n : Math.abs(x.n - y.n) || 1, Math.abs(naiveDen) || l)
    return {
      prompt: `Work out ${Fr.toString(x)} ${op} ${Fr.toString(y)}. Give your answer in its simplest form.`,
      ...exact(value, o),
      steps: [
        `The lowest common denominator of ${x.d} and ${y.d} is ${l}`,
        `${Fr.toString(x)} = ${xn}/${l} and ${Fr.toString(y)} = ${yn}/${l}`,
        `${xn}/${l} ${op} ${yn}/${l} = ${raw}/${l}`,
        `In simplest form: ${show(value, o)}`,
      ],
      why: 'Fractions can only be added or subtracted when they count the same size of piece, so both are rewritten over a common denominator first.',
      mistakes: [`Combining the numerators and the denominators separately gives ${naive}.`, 'Changing a denominator without multiplying the numerator by the same number.'],
      wrong: [naive, rawFrac(plus ? x.n + y.n : Math.abs(x.n - y.n) || 1, l), rawFrac(raw, 2 * l), show(plus ? Fr.sub(Fr.add(x, y), Fr.of(1, l)) : Fr.add(x, y), o)],
      verify: () => value.n * (x.d * y.d) === (plus ? x.n * y.d + y.n * x.d : x.n * y.d - y.n * x.d) * value.d && close(Fr.toNumber(value), x.n / x.d + (plus ? 1 : -1) * (y.n / y.d)),
      params: { x: [x.n, x.d], y: [y.n, y.d], op: plus ? '+' : '-' },
    }
  }
  if (d === 2) {
    const b = r.pick(DENS)
    const dd = r.pick(DENS)
    const whole = r.int(0, 3)
    const part = properFrac(r, b)
    const x = Fr.add(Fr.of(whole), part)
    const y = properFrac(r, dd)
    const times = r.bool()
    const value = times ? Fr.mul(x, y) : Fr.div(x, y)
    need(value.d !== 1 || whole > 0)
    need(!Fr.eq(x, y) && !Fr.eq(value, Fr.of(1)))
    const xs = Fr.toMixed(x)
    const steps: string[] = []
    if (whole > 0) steps.push(`Write the mixed number as an improper fraction: ${xs} = ${Fr.toString(x)}`)
    if (times) steps.push(`Multiply the numerators and the denominators: (${x.n} × ${y.n})/(${x.d} × ${y.d}) = ${rawFrac(x.n * y.n, x.d * y.d)}`)
    else {
      steps.push(`Dividing by ${Fr.toString(y)} is the same as multiplying by ${rawFrac(y.d, y.n)}`)
      steps.push(`(${x.n} × ${y.d})/(${x.d} × ${y.n}) = ${rawFrac(x.n * y.d, x.d * y.n)}`)
    }
    steps.push(`In simplest form: ${show(value, o)}`)
    const other = times ? Fr.div(x, y) : Fr.mul(x, y)
    return {
      prompt: `Work out ${xs} ${times ? '×' : '÷'} ${Fr.toString(y)}. Give your answer in its simplest form.`,
      ...exact(value, o),
      steps,
      why: times ? 'Multiplying fractions finds a fraction of a fraction: multiply the tops together and the bottoms together.' : 'Dividing by a fraction asks how many of that fraction fit, which is the same as multiplying by its reciprocal.',
      mistakes: [
        times ? `Flipping the second fraction as if dividing gives ${show(other, o)}.` : `Multiplying without flipping the second fraction gives ${show(other, o)}.`,
        'Multiplying the whole-number part and the fraction part separately instead of using an improper fraction.',
      ],
      wrong: [show(other, o), show(Fr.add(Fr.of(whole), times ? Fr.mul(part, y) : Fr.div(part, y)), o), show(Fr.add(x, y), o), show(Fr.div(y, x), o)],
      verify: () => (times ? Fr.eq(Fr.div(value, y), x) : Fr.eq(Fr.mul(value, y), x)) && close(Fr.toNumber(value), times ? (x.n / x.d) * (y.n / y.d) : x.n / x.d / (y.n / y.d)),
      params: { x: [x.n, x.d], y: [y.n, y.d], op: times ? '*' : '/' },
    }
  }
  const b = r.pick([3, 4, 5, 6, 8, 10])
  const dd = r.pick([3, 4, 5, 6, 8, 10])
  need(b !== dd)
  const x = properFrac(r, b)
  const y = properFrac(r, dd)
  const left = Fr.sub(Fr.of(1), Fr.add(x, y))
  need(left.n > 0)
  const name = r.pick(['Maya', 'Tariq', 'Ellie', 'Jon', 'Priya', 'Sam'])
  const [t1, t2] = r.shuffle(['a book', 'a game', 'food', 'a ticket', 'a gift', 'bus fares']).slice(0, 2)
  const spent = Fr.add(x, y)
  if (r.bool()) {
    return {
      prompt: `${name} spends ${Fr.toString(x)} of a sum of money on ${t1} and ${Fr.toString(y)} of it on ${t2}. What fraction of the money is left? Give your answer in its simplest form.`,
      ...exact(left),
      steps: [
        `Fraction spent = ${Fr.toString(x)} + ${Fr.toString(y)}`,
        `Over a common denominator of ${Fr.lcm(x.d, y.d)}: ${x.n * (Fr.lcm(x.d, y.d) / x.d)}/${Fr.lcm(x.d, y.d)} + ${y.n * (Fr.lcm(x.d, y.d) / y.d)}/${Fr.lcm(x.d, y.d)} = ${Fr.toString(spent)}`,
        `Fraction left = 1 − ${Fr.toString(spent)} = ${Fr.toString(left)}`,
      ],
      why: 'The whole amount is 1, so the fraction left is 1 minus everything that was spent.',
      mistakes: [`Stopping at the fraction spent gives ${Fr.toString(spent)}.`, `Adding numerators and denominators separately gives ${x.n + y.n}/${x.d + y.d} spent.`],
      wrong: [Fr.toString(spent), Fr.toString(Fr.sub(Fr.of(1), Fr.of(x.n + y.n, x.d + y.d))), `${x.n + y.n}/${x.d + y.d}`, Fr.toString(Fr.mul(x, y))],
      verify: () => {
        const total = x.d * y.d * 7
        return Fr.eq(Fr.of(total - (total / x.d) * x.n - (total / y.d) * y.n, total), left)
      },
      params: { x: [x.n, x.d], y: [y.n, y.d], op: 'left' },
    }
  }
  const total = Fr.lcm(x.d, y.d) * r.int(2, 6)
  const leftMoney = Fr.toNumber(Fr.mul(left, Fr.of(total)))
  const om: NumOpts = { money: true }
  return {
    prompt: `${name} has £${total}. ${name} spends ${Fr.toString(x)} of the money on ${t1} and ${Fr.toString(y)} of the money on ${t2}. How much money is left?`,
    ...exact(leftMoney, om),
    steps: [
      `${Fr.toString(x)} of £${total} = ${total} ÷ ${x.d} × ${x.n} = £${(total / x.d) * x.n}`,
      `${Fr.toString(y)} of £${total} = ${total} ÷ ${y.d} × ${y.n} = £${(total / y.d) * y.n}`,
      `Left = ${total} − ${(total / x.d) * x.n} − ${(total / y.d) * y.n} = £${leftMoney}`,
    ],
    why: 'To find a fraction of an amount, divide by the denominator and multiply by the numerator. What is left is the total minus both amounts spent.',
    mistakes: [`Giving the amount spent, £${total - leftMoney}, instead of the amount left.`, 'Taking the second fraction from what is left after the first purchase, when both are fractions of the original amount.'],
    wrong: [total - leftMoney, (total / x.d) * x.n, Fr.toNumber(Fr.mul(Fr.mul(Fr.sub(Fr.of(1), x), Fr.sub(Fr.of(1), y)), Fr.of(total))), (total / y.d) * y.n].map((w) => show(w, om)),
    verify: () => Fr.eq(Fr.add(Fr.add(Fr.of(leftMoney), Fr.mul(x, Fr.of(total))), Fr.mul(y, Fr.of(total))), Fr.of(total)),
    params: { x: [x.n, x.d], y: [y.n, y.d], op: 'leftMoney', total },
  }
}

/* ---------- fractions, decimals, percentages ---------- */

const sameValue = (answer: string, f: Fr.Frac): boolean => {
  const p = parseNumber(answer)
  return p !== null && p.num * f.d === f.n * p.den
}

const fdpConversion: Gen = (r, d) => {
  if (d === 3) {
    const b = r.pick([4, 5, 10, 20])
    const x = properFrac(r, b)
    const p = r.int(1, 9) * 5
    const rest = 100 - (x.n * 100) / x.d - p
    need(rest >= 5)
    const [m1, m2, m3] = r.shuffle(['walk', 'cycle', 'travel by bus', 'travel by car', 'travel by train'])
    const walkPct = (x.n * 100) / x.d
    if (r.bool()) {
      const o: NumOpts = { unit: '%' }
      return {
        prompt: `In a school, ${Fr.toString(x)} of the students ${m1}, ${p}% of the students ${m2} and the rest ${m3}. What percentage of the students ${m3}?`,
        ...exact(rest, o),
        steps: [`${Fr.toString(x)} as a percentage: ${x.n} ÷ ${x.d} × 100 = ${walkPct}%`, `${walkPct}% + ${p}% = ${walkPct + p}%`, `The rest: 100% − ${walkPct + p}% = ${rest}%`],
        why: 'Everything is converted to the same form (percentages) so the parts can be added and taken from the whole, 100%.',
        mistakes: [`Giving the percentage that do not ${m3}, ${walkPct + p}%.`, `Reading ${Fr.toString(x)} as ${x.n}.${x.d} or ${x.n}${x.d}% instead of converting it properly.`],
        wrong: [walkPct + p, 100 - p, 100 - walkPct, rest + 10].map((w) => show(w, o)),
        verify: () => {
          const students = x.d * 100
          return ((students - (students / x.d) * x.n - (students / 100) * p) * 100) / students === rest
        },
        params: { frac: [x.n, x.d], percent: p, rest },
      }
    }
    const n = r.pick([40, 60, 80, 120, 200, 240])
    const count = (n * rest) / 100
    need(Number.isInteger(count) && Number.isInteger((n * walkPct) / 100) && Number.isInteger((n * p) / 100))
    return {
      prompt: `There are ${n} students in a year group. ${Fr.toString(x)} of them ${m1}, ${p}% of them ${m2} and the rest ${m3}. How many students ${m3}?`,
      ...exact(count),
      steps: [`${Fr.toString(x)} of ${n} = ${(n * walkPct) / 100}`, `${p}% of ${n} = ${(n * p) / 100}`, `The rest: ${n} − ${(n * walkPct) / 100} − ${(n * p) / 100} = ${count}`],
      why: 'Find each part of the group as a number of students, then take both from the total.',
      mistakes: [`Giving the number who do not ${m3}, ${n - count}.`, `Giving the percentage, ${rest}, instead of the number of students.`],
      wrong: [n - count, rest, (n * p) / 100, (n * walkPct) / 100].map((w) => fmt(w)),
      verify: () => Fr.eq(Fr.add(Fr.add(Fr.mul(x, Fr.of(n)), Fr.of(n * p, 100)), Fr.of(count)), Fr.of(n)),
      params: { frac: [x.n, x.d], percent: p, rest, n },
    }
  }
  const k = r.int(0, 2)
  const pctOpts: NumOpts = { unit: '%' }
  if ((d === 1 && k === 0) || (d === 2 && k === 0)) {
    // fraction → decimal (d1) or fraction → percentage (d2)
    const den = d === 1 ? r.pick([2, 4, 5, 8, 10, 20, 25]) : r.pick([8, 20, 25, 40, 50])
    const x = properFrac(r, den)
    const decimal = Fr.toNumber(x)
    if (d === 1) {
      return {
        prompt: `Write ${Fr.toString(x)} as a decimal.`,
        ...text(fmt(decimal), [fmt(decimal).replace(/^0/, '')]),
        steps: [`A fraction is a division: ${x.n} ÷ ${x.d}`, `${x.n} ÷ ${x.d} = ${fmt(decimal)}`],
        why: 'The fraction bar means divide, so dividing the numerator by the denominator gives the decimal.',
        mistakes: [`Writing the two numbers either side of a decimal point gives ${fmt(Number(`${x.n}.${x.d}`))}.`, `Dividing the wrong way round, ${x.d} ÷ ${x.n}, gives ${fmt(x.d / x.n, 3)}.`],
        wrong: [fmt(Number(`${x.n}.${x.d}`)), fmt(x.d / x.n, 3), fmt(Number(`0.${x.n}${x.d}`)), fmt(decimal * 10)],
        verify: () => sameValue(fmt(decimal), x),
        params: { from: [x.n, x.d], kind: 'frac-dec' },
      }
    }
    const pct = Fr.toNumber(Fr.mul(x, Fr.of(100)))
    return {
      prompt: `Write ${Fr.toString(x)} as a percentage.`,
      ...exact(pct, pctOpts),
      steps: [`${x.n} ÷ ${x.d} = ${fmt(decimal)}`, `Multiply by 100: ${fmt(decimal)} × 100 = ${fmt(pct)}%`],
      why: 'Per cent means "out of 100", so multiplying the decimal by 100 gives the percentage.',
      mistakes: [`Stopping at the decimal gives ${fmt(decimal)}%.`, `Using the denominator as the percentage, ${x.d}%.`],
      wrong: [show(decimal, pctOpts), show(x.d, pctOpts), show(pct / 10, pctOpts), show(Number(`${x.n}.${x.d}`), pctOpts)],
      verify: () => sameValue(fmt(pct), Fr.mul(x, Fr.of(100))) && Fr.eq(Fr.of(Math.round(pct * 10), 1000), x),
      params: { from: [x.n, x.d], kind: 'frac-pct' },
    }
  }
  if (k === 1) {
    if (d === 1) {
      // decimal → percentage
      const hundredths = r.pick([r.int(1, 9), r.int(11, 99), r.int(101, 250)])
      const x = Fr.of(hundredths, 100)
      return {
        prompt: `Write ${dec(x)} as a percentage.`,
        ...exact(hundredths, pctOpts),
        steps: [`Multiply by 100: ${dec(x)} × 100 = ${hundredths}`, `${dec(x)} = ${hundredths}%`],
        why: 'Per cent means "out of 100", so a decimal is multiplied by 100 to turn it into a percentage.',
        mistakes: [`Multiplying by 10 instead of 100 gives ${fmt(hundredths / 10)}%.`, `Leaving the number unchanged gives ${dec(x)}%.`],
        wrong: [hundredths / 10, hundredths / 100, hundredths * 10].map((w) => show(w, pctOpts)),
        verify: () => Fr.eq(Fr.div(Fr.of(hundredths), Fr.of(100)), x) && close(hundredths / 100, Number(dec(x))),
        params: { from: dec(x), kind: 'dec-pct' },
      }
    }
    // decimal → fraction
    const den = r.pick([8, 20, 25, 40, 125])
    const x = properFrac(r, den)
    const s = dec(x)
    const places = s.length - 2
    return {
      prompt: `Write ${s} as a fraction in its simplest form.`,
      ...text(Fr.toString(x)),
      steps: [`${s} has ${places} decimal places, so it is ${s.slice(2).replace(/^0+/, '')}/${10 ** places}`, `Divide top and bottom by ${10 ** places / x.d}: ${Fr.toString(x)}`],
      why: 'The last decimal place tells you the denominator (tenths, hundredths, thousandths), and dividing top and bottom by the same number does not change the value.',
      mistakes: [`Not simplifying leaves ${Number(s.slice(2))}/${10 ** places}.`, `Using the wrong place value gives ${Number(s.slice(2))}/${10 ** (places - 1)}.`],
      wrong: [`${Number(s.slice(2))}/${10 ** places}`, `${Number(s.slice(2))}/${10 ** (places - 1)}`, `1/${Number(s.slice(2))}`, `${x.n}/${x.d * 2}`],
      verify: () => sameValue(s, x) && Fr.gcd(x.n, x.d) === 1,
      params: { from: s, kind: 'dec-frac' },
    }
  }
  if (d === 1) {
    // percentage → fraction
    const p = r.pick([5, 15, 20, 24, 25, 30, 35, 36, 40, 45, 48, 55, 60, 64, 65, 70, 75, 80, 85, 90, 95, 12, 8, 4, 2])
    const x = Fr.of(p, 100)
    return {
      prompt: `Write ${p}% as a fraction in its simplest form.`,
      ...text(Fr.toString(x)),
      steps: [`${p}% means ${p} out of 100: ${p}/100`, `Divide top and bottom by ${Fr.gcd(p, 100)}: ${Fr.toString(x)}`],
      why: 'Per cent means "out of 100", so the percentage is the numerator over 100, which then simplifies.',
      mistakes: [`Not simplifying leaves ${p}/100.`, `Putting 1 over the percentage gives 1/${p}.`],
      wrong: [`${p}/100`, `1/${p}`, `${p}/10`, `${x.n}/${x.d * 2}`],
      verify: () => Fr.eq(Fr.mul(x, Fr.of(100)), Fr.of(p)) && Fr.gcd(x.n, x.d) === 1,
      params: { from: p, kind: 'pct-frac' },
    }
  }
  // percentage → decimal, awkward sizes
  const tenths = r.pick([r.int(1, 9) * 10, r.int(101, 250) * 10, 175, 125, 375, 625, 875, 25, 75, 5, 15, 1125])
  const p = Fr.of(tenths, 10)
  const x = Fr.div(p, Fr.of(100))
  return {
    prompt: `Write ${dec(p)}% as a decimal.`,
    ...text(dec(x), [dec(x).replace(/^0/, '')]),
    steps: [`Per cent means out of 100: ${dec(p)} ÷ 100`, `${dec(p)} ÷ 100 = ${dec(x)}`],
    why: 'Dividing by 100 moves every digit two places to the right, turning "out of 100" into a decimal.',
    mistakes: [`Dividing by 10 instead of 100 gives ${dec(Fr.div(p, Fr.of(10)))}.`, `Just writing "0." in front of the digits without checking place value.`],
    wrong: [dec(Fr.div(p, Fr.of(10))), dec(Fr.div(p, Fr.of(1000))), dec(p), dec(Fr.mul(p, Fr.of(100)))],
    verify: () => sameValue(dec(x), Fr.of(tenths, 1000)),
    params: { from: dec(p), kind: 'pct-dec' },
  }
}

/* ---------- rounding and estimation ---------- */

const roundTo = (n: number, m: number): number => Math.floor((n + m / 2) / m) * m

const roundingEstimation: Gen = (r, d) => {
  if (d === 1) {
    if (r.bool()) {
      const n = r.int(1001, 99999)
      const m = r.pick([10, 100, 1000])
      need(n % m !== 0)
      const value = roundTo(n, m)
      return {
        prompt: `Round ${n} to the nearest ${m}.`,
        ...exact(value),
        steps: [`${n} lies between ${Math.floor(n / m) * m} and ${Math.floor(n / m) * m + m}`, `The deciding digit is ${Math.floor((n % m) / (m / 10))}, so round ${n % m >= m / 2 ? 'up' : 'down'}`, `${n} to the nearest ${m} is ${value}`],
        why: 'Rounding picks the nearer of the two multiples either side. The digit after the rounding place decides: 5 or more rounds up.',
        mistakes: [`Always rounding down gives ${Math.floor(n / m) * m}.`, `Rounding to the wrong place value gives ${roundTo(n, m === 10 ? 100 : m / 10)}.`],
        wrong: [n % m >= m / 2 ? Math.floor(n / m) * m : Math.floor(n / m) * m + m, roundTo(n, m === 10 ? 100 : m / 10), roundTo(n, m === 1000 ? 100 : m * 10) + (m === 1000 ? 100 : 0)].map((w) => fmt(w)),
        verify: () => value % m === 0 && Math.abs(value - n) * 2 <= m,
        params: { n, unit: m, value },
      }
    }
    const n = r.int(1001, 99999)
    const p = r.pick([1, 2])
    const m = 10 ** (3 - p)
    need(n % m !== 0 && n % 10 !== 0)
    const value = roundTo(n, m) / 1000
    const down = (Math.floor(n / m) * m) / 1000
    const answer = fixed(value, p)
    const f = Fr.of(roundTo(n, m), 1000)
    return {
      prompt: `Round ${fmt(n / 1000)} to ${p} decimal place${p === 1 ? '' : 's'}.`,
      answer,
      accept: { kind: 'exact', num: f.n, den: f.d },
      steps: [`Look at decimal place ${p + 1}: the digit is ${Math.floor((n % m) / (m / 10))}`, `${Math.floor((n % m) / (m / 10)) >= 5 ? 'It is 5 or more, so round up' : 'It is less than 5, so round down'}`, `${fmt(n / 1000)} to ${p} decimal place${p === 1 ? '' : 's'} is ${answer}`],
      why: 'The digit after the last one you keep shows which of the two possible values is nearer.',
      mistakes: [`Cutting the number off without rounding gives ${fixed(down, p)}.`, `Rounding to ${p === 1 ? 2 : 1} decimal place${p === 1 ? 's' : ''} instead gives ${fixed(roundTo(n, p === 1 ? 10 : 100) / 1000, p === 1 ? 2 : 1)}.`],
      wrong: [fixed(value === down ? down + m / 1000 : down, p), fixed(roundTo(n, p === 1 ? 10 : 100) / 1000, p === 1 ? 2 : 1), fixed(roundTo(n, 1000) / 1000, 0), fixed(value + (2 * m) / 1000, p)],
      verify: () => Math.abs(roundTo(n, m) - n) * 2 <= m && roundTo(n, m) % m === 0 && close(Number(answer), value),
      params: { n: n / 1000, dp: p, value },
    }
  }
  if (d === 2) {
    const n = r.int(1001, 99999)
    const k = r.int(0, 6)
    const s = r.pick([1, 2, 3])
    const digits = String(n).length
    const m = 10 ** (digits - s)
    const rounded = roundTo(n, m)
    need(n % m !== 0 && (rounded / m) % 10 !== 0)
    const original = Fr.of(n, 10 ** k)
    const value = Fr.of(rounded, 10 ** k)
    const answer = dec(value)
    const truncated = dec(Fr.of(Math.floor(n / m) * m, 10 ** k))
    const sigCount = answer.replace('.', '').replace(/^0+/, '').replace(/0+$/, '').length
    const wrongDp = fmt(Math.round(Fr.toNumber(original) * 10 ** s) / 10 ** s, s)
    return {
      prompt: `Round ${dec(original)} to ${s} significant figure${s === 1 ? '' : 's'}.`,
      answer,
      accept: { kind: 'exact', num: value.n, den: value.d },
      steps: [
        `The first significant figure is the first non-zero digit: ${String(n)[0]}`,
        `Keep ${s} significant figure${s === 1 ? '' : 's'} and look at the next digit: ${String(n)[s]}`,
        `${Number(String(n)[s]) >= 5 ? 'It is 5 or more, so round up' : 'It is less than 5, so round down'}: ${answer}`,
      ],
      why: 'Significant figures are counted from the first non-zero digit. Zeros are then kept only to hold the place value.',
      mistakes: [`Rounding to ${s} decimal place${s === 1 ? '' : 's'} instead of ${s} significant figure${s === 1 ? '' : 's'} gives ${wrongDp}.`, `Cutting off the extra digits without rounding gives ${truncated}.`],
      wrong: [wrongDp, truncated, dec(Fr.of(roundTo(n, m / 10), 10 ** k)), dec(Fr.of(rounded, 10 ** (k + 1)))],
      verify: () => sigCount <= s && Math.abs(rounded - n) * 2 <= m && close(roundSf(n / 10 ** k, s), rounded / 10 ** k),
      params: { n: Fr.toNumber(original), sf: s, value: Fr.toNumber(value) },
    }
  }
  const a1 = r.int(2, 9) * 10
  const b1 = r.int(2, 9)
  const c1 = r.pick([0.2, 0.5, 2, 4, 5])
  const value = Fr.div(Fr.of(a1 * b1), Fr.fromDecimal(c1))
  need(Fr.isInt(value))
  const a = a1 + r.nz(-45, 45) / 10
  const b = b1 + r.nz(-45, 45) / 100
  const c = c1 + (r.nz(-4, 4) * (c1 < 1 ? 1 : 10)) / 100
  const expr = `(${fmt(a)} × ${fmt(b)}) ÷ ${fmt(c)}`
  return {
    prompt: `By rounding each number to 1 significant figure, estimate the value of ${expr}`,
    ...exact(value),
    steps: [
      `Round each number to 1 significant figure: ${fmt(a)} ≈ ${a1}, ${fmt(b)} ≈ ${b1}, ${fmt(c)} ≈ ${fmt(c1)}`,
      `Multiply: ${a1} × ${b1} = ${a1 * b1}`,
      `Divide: ${a1 * b1} ÷ ${fmt(c1)} = ${Fr.toString(value)}`,
    ],
    why: 'Rounding to 1 significant figure gives numbers that are easy to work with and close to the originals, so the result is close to the true answer.',
    mistakes: [
      c1 < 1 ? `Multiplying by ${fmt(c1)} instead of dividing gives ${fmt(a1 * b1 * c1)}: dividing by a number less than 1 makes the answer bigger.` : `Multiplying by ${fmt(c1)} instead of dividing gives ${fmt(a1 * b1 * c1)}.`,
      'Working out the exact answer first and then rounding it: the question asks you to round the numbers first.',
    ],
    wrong: [fmt(a1 * b1 * c1), fmt(a1 * b1), fmt(Math.round((a * b) / c)), fmt(Fr.toNumber(value) / 10)],
    verify: () => roundSf(a, 1) === a1 && roundSf(b, 1) === b1 && close(roundSf(c, 1), c1) && close((roundSf(a, 1) * roundSf(b, 1)) / roundSf(c, 1), Fr.toNumber(value)),
    params: { a, b, c, value: Fr.toNumber(value) },
  }
}

/* ---------- factors, multiples, primes ---------- */

const bruteHcf = (x: number, y: number): number => {
  for (let k = Math.min(x, y); k >= 1; k--) if (x % k === 0 && y % k === 0) return k
  return 1
}
const bruteLcm = (x: number, y: number): number => {
  for (let k = Math.max(x, y); ; k += Math.max(x, y)) if (k % x === 0 && k % y === 0) return k
}

function hcfPair(r: Parameters<Gen>[0], maxG: number, maxValue: number): { x: number; y: number; g: number; l: number } {
  const g = r.int(2, maxG)
  const m = r.int(2, 7)
  const n = r.int(2, 7)
  need(m !== n && Fr.gcd(m, n) === 1 && g * m <= maxValue && g * n <= maxValue)
  return { x: g * m, y: g * n, g, l: g * m * n }
}

const factorsMultiplesPrimes: Gen = (r, d) => {
  if (d === 1) {
    const { x, y, g, l } = hcfPair(r, 12, 100)
    const smaller = primeFactors(g)[0] === g ? 1 : primeFactors(g)[0]
    if (r.bool()) {
      return {
        prompt: `Find the highest common factor (HCF) of ${x} and ${y}.`,
        ...exact(g),
        steps: [`Factors of ${x}: ${Array.from({ length: x }, (_, i) => i + 1).filter((k) => x % k === 0).join(', ')}`, `Factors of ${y}: ${Array.from({ length: y }, (_, i) => i + 1).filter((k) => y % k === 0).join(', ')}`, `The largest number in both lists is ${g}`],
        why: 'A common factor divides both numbers exactly. Listing every factor of each number shows which common factor is the largest.',
        mistakes: [`Giving a common factor that is not the highest, such as ${smaller}.`, `Mixing up HCF and LCM gives ${l}.`],
        wrong: [smaller, l, Math.abs(x - y), g * 2].map((w) => fmt(w)),
        verify: () => bruteHcf(x, y) === g,
        params: { x, y, kind: 'hcf' },
      }
    }
    return {
      prompt: `Find the lowest common multiple (LCM) of ${x} and ${y}.`,
      ...exact(l),
      steps: [`Multiples of ${x}: ${Array.from({ length: l / x }, (_, i) => (i + 1) * x).slice(0, 8).join(', ')}${l / x > 8 ? ', ...' : ''}`, `Multiples of ${y}: ${Array.from({ length: l / y }, (_, i) => (i + 1) * y).slice(0, 8).join(', ')}${l / y > 8 ? ', ...' : ''}`, `The first number in both lists is ${l}`],
      why: 'A common multiple is in both times tables. The lowest one is the first number that both lists reach.',
      mistakes: [`Multiplying the two numbers gives ${x * y}, which is a common multiple but not the lowest.`, `Mixing up LCM and HCF gives ${g}.`],
      wrong: [x * y, g, l * 2, x + y].map((w) => fmt(w)),
      verify: () => bruteLcm(x, y) === l,
      params: { x, y, kind: 'lcm' },
    }
  }
  if (d === 2) {
    const exps: [number, number][] = [[2, r.int(1, 4)], [3, r.int(0, 2)], [5, r.int(0, 1)], [7, r.int(0, 1)]]
    const used = exps.filter(([, e]) => e > 0)
    const n = used.reduce((acc, [p, e]) => acc * p ** e, 1)
    const count = used.reduce((acc, [, e]) => acc + e, 0)
    need(used.length >= 2 && count >= 3 && n <= 1000)
    const indexForm = used.map(([p, e]) => power(String(p), e))
    const expanded = used.flatMap(([p, e]) => Array.from({ length: e }, () => String(p)))
    const display = indexForm.join(' × ')
    const steps: string[] = []
    let rest = n
    for (const p of primeFactors(n)) {
      if (rest / p > 1) steps.push(`${rest} = ${p} × ${rest / p}`)
      rest /= p
    }
    steps.push(`${n} = ${expanded.join(' × ')}`)
    steps.push(`In index form: ${display}`)
    const composite = [...expanded]
    composite.splice(0, 2, String(Number(expanded[0]) * Number(expanded[1])))
    return {
      prompt: `Write ${n} as a product of its prime factors. Give your answer in index form.`,
      ...text(display, [...permutations(indexForm).map((p) => p.join(' × ')), expanded.join(' × ')]),
      steps,
      why: 'Every whole number above 1 breaks down into primes in exactly one way, so dividing by primes until only primes are left always gives the same result.',
      mistakes: [`Leaving a number that is not prime in the product, such as ${composite.join(' × ')}.`, `Listing the prime factors only once each: ${used.map(([p]) => p).join(' × ')} is ${used.reduce((acc, [p]) => acc * p, 1)}, not ${n}.`],
      wrong: [composite.join(' × '), used.map(([p]) => p).join(' × '), indexForm.join(' + '), used.map(([p, e]) => power(String(p), e + 1)).join(' × ')],
      verify: () => primeFactors(n).every(isPrime) && used.every(([p]) => isPrime(p)) && expanded.reduce((acc, p) => acc * Number(p), 1) === n,
      params: { n, factors: expanded.map(Number) },
    }
  }
  const { x, y, g, l } = hcfPair(r, 15, 120)
  const k = r.int(0, 2)
  if (k === 0) {
    const [v1, v2] = r.shuffle(['bus', 'tram', 'train', 'ferry']).slice(0, 2)
    const o: NumOpts = { unit: 'minutes' }
    return {
      prompt: `A ${v1} leaves a station every ${x} minutes. A ${v2} leaves the same station every ${y} minutes. A ${v1} and a ${v2} both leave at 9 am. After how many minutes will a ${v1} and a ${v2} next leave at the same time?`,
      ...exact(l, o),
      steps: [`They leave together at common multiples of ${x} and ${y}`, `${x} = ${primeFactors(x).join(' × ')} and ${y} = ${primeFactors(y).join(' × ')}`, `LCM of ${x} and ${y} = ${l}`, `They next leave together after ${l} minutes`],
      why: 'Each one leaves at multiples of its own interval, so they coincide at common multiples. The next time is the lowest common multiple.',
      mistakes: [`Multiplying ${x} by ${y} gives ${x * y} minutes, a time when they do coincide but not the next one.`, `Finding the HCF, ${g}, instead of the LCM.`],
      wrong: [x * y, g, x + y, l * 2].map((w) => show(w, o)),
      verify: () => bruteLcm(x, y) === l,
      params: { x, y, kind: 'lcm' },
    }
  }
  const o: NumOpts = k === 1 ? { unit: 'cm' } : {}
  const value = k === 1 ? g : x / g + y / g
  return {
    prompt:
      k === 1
        ? `Two pieces of ribbon are ${x} cm and ${y} cm long. Both are cut into pieces of the same length, as long as possible, with no ribbon left over. Work out the length of each piece.`
        : `Two pieces of ribbon are ${x} cm and ${y} cm long. Both are cut into pieces of the same length, as long as possible, with no ribbon left over. How many pieces are there altogether?`,
    ...exact(value, o),
    steps: [
      `The piece length must divide both ${x} and ${y}, so it is the HCF`,
      `${x} = ${primeFactors(x).join(' × ')} and ${y} = ${primeFactors(y).join(' × ')}`,
      `HCF of ${x} and ${y} = ${g}, so each piece is ${g} cm`,
      ...(k === 2 ? [`Number of pieces = ${x} ÷ ${g} + ${y} ÷ ${g} = ${x / g} + ${y / g} = ${value}`] : []),
    ],
    why: 'A length that fits exactly into both ribbons is a common factor of the two lengths, and the longest possible one is the highest common factor.',
    mistakes: [`Finding the LCM, ${l}, instead of the HCF.`, k === 1 ? `Using a common factor that is not the highest, which gives shorter pieces than necessary.` : `Giving the piece length, ${g}, instead of the number of pieces.`],
    wrong: (k === 1 ? [l, primeFactors(g)[0] === g ? 1 : primeFactors(g)[0], Math.abs(x - y), g * 2] : [g, x / g, (x + y) / (primeFactors(g)[0] === g ? 1 : primeFactors(g)[0]), value + 2]).map((w) => show(w, o)),
    verify: () => bruteHcf(x, y) === g && (k === 1 || (x + y) / bruteHcf(x, y) === value),
    params: { x, y, kind: k === 1 ? 'hcf' : 'pieces' },
  }
}

/* ---------- powers and roots ---------- */

const ipow = (b: number, e: number): number => {
  let v = 1
  for (let i = 0; i < e; i++) v *= b
  return v
}

const powersRoots: Gen = (r, d) => {
  if (d === 1) {
    const k = r.int(0, 3)
    if (k === 0 || k === 1) {
      const b = k === 0 ? r.int(2, 15) : r.pick([2, 2, 3, 4, 5, 10])
      const e = k === 0 ? 2 : b === 2 ? r.int(3, 7) : b === 3 ? r.int(3, 4) : b === 10 ? r.int(3, 6) : 3
      const value = b ** e
      return {
        prompt: `Work out the value of ${power(String(b), e)}`,
        ...exact(value),
        steps: [`${power(String(b), e)} means ${Array.from({ length: e }, () => b).join(' × ')}`, `${Array.from({ length: e }, () => b).join(' × ')} = ${value}`],
        why: 'The power counts how many times the base is multiplied by itself.',
        mistakes: [`Multiplying the base by the power, ${b} × ${e}, gives ${b * e}.`, `Using one factor too few gives ${b ** (e - 1)}.`],
        wrong: [b * e, b ** (e - 1), b + e, b ** (e + 1)].map((w) => fmt(w)),
        verify: () => ipow(b, e) === value,
        params: { value },
      }
    }
    const root = k === 2 ? r.int(2, 15) : r.int(2, 6)
    const e = k === 2 ? 2 : 3
    const n = root ** e
    return {
      prompt: `Work out the value of ${e === 2 ? '√' : '∛'}${n}`,
      ...exact(root),
      steps: [`Find the number that gives ${n} when ${e === 2 ? 'squared' : 'cubed'}`, `${Array.from({ length: e }, () => root).join(' × ')} = ${n}, so ${e === 2 ? '√' : '∛'}${n} = ${root}`],
      why: `A ${e === 2 ? 'square' : 'cube'} root undoes ${e === 2 ? 'squaring' : 'cubing'}: it asks which number was multiplied by itself to make ${n}.`,
      mistakes: [`Dividing by ${e} gives ${fmt(n / e, 2)}.`, `Confusing square roots with cube roots.`],
      wrong: [fmt(n / e, 2), fmt(root + 1), fmt(root * e), fmt(n * e)],
      verify: () => ipow(root, e) === n,
      params: { value: root },
    }
  }
  if (d === 2) {
    const k = r.int(0, 2)
    const b = r.int(2, 5)
    const e = b === 2 ? r.int(3, 6) : b === 3 ? r.int(2, 4) : r.int(2, 3)
    const s = r.int(2, 12)
    if (k === 0) {
      const plus = r.bool()
      const value = b ** e + (plus ? s : -s)
      need(value > 0)
      return {
        prompt: `Work out the value of ${power(String(b), e)} ${plus ? '+' : '−'} √${s * s}`,
        ...exact(value),
        steps: [`${power(String(b), e)} = ${b ** e}`, `√${s * s} = ${s}`, `${b ** e} ${plus ? '+' : '−'} ${s} = ${value}`],
        why: 'Powers and roots are worked out before adding or subtracting.',
        mistakes: [`Using ${b} × ${e} = ${b * e} for the power gives ${fmt(b * e + (plus ? s : -s))}.`, `Halving ${s * s} instead of taking the square root gives ${fmt(b ** e + ((plus ? 1 : -1) * s * s) / 2)}.`],
        wrong: [b * e + (plus ? s : -s), b ** e + ((plus ? 1 : -1) * s * s) / 2, b ** e + (plus ? -s : s), b ** e + (plus ? 1 : -1) * s * s].map((w) => fmt(w)),
        verify: () => close(Math.pow(b, e) + (plus ? 1 : -1) * Math.sqrt(s * s), value),
        params: { value },
      }
    }
    if (k === 1) {
      const c = r.int(2, 5)
      const value = c * b ** e
      return {
        prompt: `Work out the value of ∛${c ** 3} × ${power(String(b), e)}`,
        ...exact(value),
        steps: [`∛${c ** 3} = ${c}, because ${c} × ${c} × ${c} = ${c ** 3}`, `${power(String(b), e)} = ${b ** e}`, `${c} × ${b ** e} = ${value}`],
        why: 'Each root and power is a single number, so work them out first and then multiply.',
        mistakes: [`Dividing ${c ** 3} by 3 instead of taking the cube root gives ${fmt((c ** 3 / 3) * b ** e, 2)}.`, `Using ${b} × ${e} = ${b * e} for the power gives ${c * b * e}.`],
        wrong: [fmt((c ** 3 / 3) * b ** e, 2), fmt(c * b * e), fmt(c + b ** e), fmt(c * b ** (e - 1))],
        verify: () => close(Math.cbrt(c ** 3) * Math.pow(b, e), value),
        params: { value },
      }
    }
    const t = r.int(1, 6)
    const value = (s + t) ** 2
    return {
      prompt: `Work out the value of (√${s * s} + ${t})²`,
      ...exact(value),
      steps: [`√${s * s} = ${s}`, `Brackets: ${s} + ${t} = ${s + t}`, `${s + t}² = ${value}`],
      why: 'The root sits inside the brackets, so it is found first; the bracket is completed before it is squared.',
      mistakes: [`Squaring each part separately gives ${s * s} + ${t * t} = ${s * s + t * t}.`, `Doubling instead of squaring gives ${2 * (s + t)}.`],
      wrong: [s * s + t * t, 2 * (s + t), s * s + t, (s + t) ** 2 + 1].map((w) => fmt(w)),
      verify: () => close((Math.sqrt(s * s) + t) ** 2, value),
      params: { value },
    }
  }
  const s = r.int(3, 15)
  const k = r.int(0, 2)
  if (k === 0) {
    const o: NumOpts = { unit: 'cm' }
    return {
      prompt: `A square has an area of ${s * s} cm². Work out the perimeter of the square.`,
      ...exact(4 * s, o),
      steps: [`Side length = √${s * s} = ${s} cm`, `Perimeter = 4 × ${s} = ${4 * s} cm`],
      why: 'The area of a square is its side length squared, so the square root of the area gives the side. The perimeter is four of those sides.',
      mistakes: [`Dividing the area by 4 gives ${fmt((s * s) / 4, 2)} cm.`, `Giving the side length, ${s} cm, instead of the perimeter.`],
      wrong: [fmt((s * s) / 4, 2) + ' cm', `${s} cm`, `${2 * s} cm`, `${s * s * 4} cm`],
      verify: () => ipow((4 * s) / 4, 2) === s * s,
      params: { value: 4 * s },
    }
  }
  const c = r.int(2, 9)
  if (k === 1) {
    const o: NumOpts = { unit: 'cm²' }
    return {
      prompt: `A cube has a volume of ${c ** 3} cm³. Work out the total surface area of the cube.`,
      ...exact(6 * c * c, o),
      steps: [`Edge length = ∛${c ** 3} = ${c} cm`, `Area of one face = ${c}² = ${c * c} cm²`, `A cube has 6 faces: 6 × ${c * c} = ${6 * c * c} cm²`],
      why: 'The volume of a cube is its edge length cubed, so the cube root gives the edge. Each of the six faces is a square with that edge.',
      mistakes: [`Giving the area of one face, ${c * c} cm².`, `Using 4 faces instead of 6 gives ${4 * c * c} cm².`],
      wrong: [c * c, 4 * c * c, 6 * c, c ** 3 * 6].map((w) => show(w, o)),
      verify: () => ipow(Math.round(Math.sqrt((6 * c * c) / 6)), 3) === c ** 3,
      params: { value: 6 * c * c },
    }
  }
  const o: NumOpts = { unit: 'cm³' }
  return {
    prompt: `A cube has a total surface area of ${6 * c * c} cm². Work out the volume of the cube.`,
    ...exact(c ** 3, o),
    steps: [`Area of one face = ${6 * c * c} ÷ 6 = ${c * c} cm²`, `Edge length = √${c * c} = ${c} cm`, `Volume = ${c}³ = ${c ** 3} cm³`],
    why: 'A cube has six identical square faces, so one face is a sixth of the surface area. Its square root is the edge, and the edge cubed is the volume.',
    mistakes: [`Taking the square root of the whole surface area instead of one face.`, `Squaring the edge instead of cubing it gives ${c * c} cm³.`],
    wrong: [c * c, c * 3, (6 * c * c) / 2, c ** 3 * 6].map((w) => show(w, o)),
    verify: () => 6 * ipow(Math.round(Math.cbrt(c ** 3)), 2) === 6 * c * c,
    params: { value: c ** 3 },
  }
}

/* ---------- laws of indices ---------- */

const term = (coef: number, v: string, e: number): string => (coef === 1 ? '' : String(coef)) + power(v, e)

const lawsOfIndices: Gen = (r, d) => {
  const v = r.pick(['a', 'x', 'y', 'p', 'm', 't'])
  const why = 'Powers of the same base count repeated factors: multiplying adds the counts, dividing subtracts them, and a power of a power multiplies them.'
  if (d === 1) {
    const k = r.int(0, 2)
    const a = r.int(2, 9)
    const b = r.int(2, 7)
    if (k === 0) {
      return {
        prompt: `Simplify ${power(v, a)} × ${power(v, b)}`,
        ...text(power(v, a + b)),
        steps: [`When multiplying powers of the same base, add the indices: ${a} + ${b} = ${a + b}`, `${power(v, a)} × ${power(v, b)} = ${power(v, a + b)}`],
        why,
        mistakes: [`Multiplying the indices gives ${power(v, a * b)}.`, `Writing ${power(v + '²', a + b)} because there are two ${v} terms.`],
        wrong: [power(v, a * b), power(`2${v}`, a + b), power(v, Math.abs(a - b) || 1), power(v, a + b + 1)],
        verify: () => 2 ** a * 2 ** b === 2 ** (a + b) && 3 ** a * 3 ** b === 3 ** (a + b),
        params: { op: 'mul', a, b, e: a + b },
      }
    }
    if (k === 1) {
      const top = a + b
      return {
        prompt: `Simplify ${power(v, top)} ÷ ${power(v, b)}`,
        ...text(power(v, a)),
        steps: [`When dividing powers of the same base, subtract the indices: ${top} − ${b} = ${a}`, `${power(v, top)} ÷ ${power(v, b)} = ${power(v, a)}`],
        why,
        mistakes: [`Dividing the indices gives ${power(v, Math.round(top / b))}.`, `Adding the indices gives ${power(v, top + b)}.`],
        wrong: [power(v, top + b), power(v, top * b), power(v, a + 1), power(v, Math.max(2, Math.round(top / b)) === a ? a + 2 : Math.max(2, Math.round(top / b)))],
        verify: () => 2 ** top / 2 ** b === 2 ** a && 3 ** top / 3 ** b === 3 ** a,
        params: { op: 'div', a: top, b, e: a },
      }
    }
    need(a <= 6 && b <= 5)
    return {
      prompt: `Simplify (${power(v, a)})${sup(b)}`,
      ...text(power(v, a * b)),
      steps: [`For a power of a power, multiply the indices: ${a} × ${b} = ${a * b}`, `(${power(v, a)})${sup(b)} = ${power(v, a * b)}`],
      why,
      mistakes: [`Adding the indices gives ${power(v, a + b)}.`, `Raising the index to the power gives ${power(v, a ** b > 200 ? a * b + 1 : a ** b)}.`],
      wrong: [power(v, a + b), power(v, a * b + 1), power(v, a * b - 1), power(`${b}${v}`, a)],
      verify: () => (2 ** a) ** b === 2 ** (a * b),
      params: { op: 'pow', a, b, e: a * b },
    }
  }
  if (d === 2) {
    const k = r.int(0, 2)
    const a = r.int(2, 7)
    const b = r.int(2, 6)
    const p = r.int(2, 9)
    const q = r.int(2, 6)
    if (k === 0) {
      return {
        prompt: `Simplify ${term(p, v, a)} × ${term(q, v, b)}`,
        ...text(term(p * q, v, a + b)),
        steps: [`Multiply the numbers: ${p} × ${q} = ${p * q}`, `Add the indices: ${a} + ${b} = ${a + b}`, `${term(p, v, a)} × ${term(q, v, b)} = ${term(p * q, v, a + b)}`],
        why,
        mistakes: [`Adding the numbers instead of multiplying gives ${term(p + q, v, a + b)}.`, `Multiplying the indices gives ${term(p * q, v, a * b)}.`],
        wrong: [term(p + q, v, a + b), term(p * q, v, a * b), term(p + q, v, a * b), term(p * q, v, a + b + 1)],
        verify: () => p * 2 ** a * (q * 2 ** b) === p * q * 2 ** (a + b) && p * 3 ** a * (q * 3 ** b) === p * q * 3 ** (a + b),
        params: { op: 'mul', coef: p * q, e: a + b },
      }
    }
    if (k === 1) {
      const top = a + b
      return {
        prompt: `Simplify ${term(p * q, v, top)} ÷ ${term(q, v, b)}`,
        ...text(term(p, v, a)),
        steps: [`Divide the numbers: ${p * q} ÷ ${q} = ${p}`, `Subtract the indices: ${top} − ${b} = ${a}`, `${term(p * q, v, top)} ÷ ${term(q, v, b)} = ${term(p, v, a)}`],
        why,
        mistakes: [`Subtracting the numbers instead of dividing gives ${term(p * q - q, v, a)}.`, `Adding the indices gives ${term(p, v, top + b)}.`],
        wrong: [term(p * q - q, v, a), term(p, v, top + b), term(p, v, a + 1), term(p * q, v, a)],
        verify: () => (p * q * 2 ** top) / (q * 2 ** b) === p * 2 ** a && (p * q * 3 ** top) / (q * 3 ** b) === p * 3 ** a,
        params: { op: 'div', coef: p, e: a },
      }
    }
    const c = r.int(2, 3)
    const n = r.int(2, c === 2 ? 4 : 3)
    need(a <= 5)
    return {
      prompt: `Simplify (${term(c, v, a)})${sup(n)}`,
      ...text(term(c ** n, v, a * n)),
      steps: [`Raise the number to the power: ${c}${sup(n)} = ${c ** n}`, `Multiply the indices: ${a} × ${n} = ${a * n}`, `(${term(c, v, a)})${sup(n)} = ${term(c ** n, v, a * n)}`],
      why,
      mistakes: [`Leaving the number unchanged gives ${term(c, v, a * n)}.`, `Multiplying the number by the power gives ${term(c * n, v, a * n)}.`],
      wrong: [term(c, v, a * n), term(c * n, v, a * n), term(c ** n, v, a + n), term(c * n, v, a + n)],
      verify: () => (c * 2 ** a) ** n === c ** n * 2 ** (a * n),
      params: { op: 'pow', coef: c ** n, e: a * n },
    }
  }
  if (r.bool()) {
    const a = r.int(3, 7)
    const b = r.int(2, 6)
    const c = r.int(2, a + b - 2)
    const s = r.int(2, 6)
    const p = s * r.int(1, 4)
    const q = r.int(2, 5)
    const coef = (p * q) / s
    const e = a + b - c
    return {
      prompt: `Simplify fully (${term(p, v, a)} × ${term(q, v, b)}) ÷ (${term(s, v, c)})`,
      ...text(term(coef, v, e)),
      steps: [
        `Multiply inside the first bracket: ${p} × ${q} = ${p * q} and ${a} + ${b} = ${a + b}, giving ${term(p * q, v, a + b)}`,
        `Divide the numbers: ${p * q} ÷ ${s} = ${coef}`,
        `Subtract the indices: ${a + b} − ${c} = ${e}`,
        `Answer: ${term(coef, v, e)}`,
      ],
      why,
      mistakes: [`Multiplying the indices in the bracket gives ${term(coef, v, Math.max(2, a * b - c))}.`, `Adding all three indices gives ${term(coef, v, a + b + c)}.`],
      wrong: [term(coef, v, a + b + c), term(p * q, v, e), term(Math.max(2, p + q - s), v, e), term(coef, v, e + 1), term(coef, v, a * b)],
      verify: () => [2, 3].every((x) => p * x ** a * (q * x ** b) === coef * x ** e * (s * x ** c)),
      params: { op: 'mixed', coef, e },
    }
  }
  const [v1, v2] = r.shuffle(['a', 'b', 'x', 'y', 'p', 'q']).slice(0, 2).sort()
  const c = r.int(2, 4)
  const n = r.int(2, c === 2 ? 4 : 3)
  const a = r.int(1, 4)
  const b = r.int(2, 5)
  need(a !== b)
  const display = `${c ** n}${power(v1, a * n)}${power(v2, b * n)}`
  return {
    prompt: `Simplify fully (${c}${power(v1, a)}${power(v2, b)})${sup(n)}`,
    ...text(display, [`${c ** n}${power(v2, b * n)}${power(v1, a * n)}`]),
    steps: [`Raise the number to the power: ${c}${sup(n)} = ${c ** n}`, `Multiply each index by ${n}: ${a} × ${n} = ${a * n} and ${b} × ${n} = ${b * n}`, `Answer: ${display}`],
    why: 'Everything inside the bracket is raised to the power, so the number is raised to it and each index is multiplied by it.',
    mistakes: [`Leaving the number unchanged gives ${c}${power(v1, a * n)}${power(v2, b * n)}.`, `Adding ${n} to each index instead of multiplying gives ${c ** n}${power(v1, a + n)}${power(v2, b + n)}.`],
    wrong: [`${c}${power(v1, a * n)}${power(v2, b * n)}`, `${c ** n}${power(v1, a + n)}${power(v2, b + n)}`, `${c * n}${power(v1, a * n)}${power(v2, b * n)}`, `${c ** n}${power(v1, a * n)}${power(v2, b)}`],
    verify: () => (c * 2 ** a * 3 ** b) ** n === c ** n * 2 ** (a * n) * 3 ** (b * n),
    params: { op: 'two', coef: c ** n, e: a * n },
  }
}

/* ---------- standard form ---------- */

const std = (m: Fr.Frac, e: number): string => `${dec(m)} × 10${sup(e)}`
const stdAns = (m: Fr.Frac, e: number): Ans => text(std(m, e), [`${dec(m)}×10^${e}`, `${dec(m)}e${e}`])
const ten = (e: number): Fr.Frac => Fr.pow(Fr.of(10), e)

/** Split a positive value into mantissa and exponent with 1 ≤ mantissa < 10. */
function normalise(value: Fr.Frac): { m: Fr.Frac; e: number } {
  let e = 0
  let m = value
  while (Fr.compare(m, Fr.of(10)) >= 0) { m = Fr.div(m, Fr.of(10)); e++ }
  while (Fr.compare(m, Fr.of(1)) < 0) { m = Fr.mul(m, Fr.of(10)); e-- }
  return { m, e }
}

/** The exponent read straight off the digits of a decimal string. */
function exponentFromDigits(s: string): number {
  const [whole, decimals = ''] = s.split('.')
  if (Number(whole) > 0) return whole.length - 1
  return -(decimals.search(/[1-9]/) + 1)
}

const standardForm: Gen = (r, d) => {
  const mant = (): Fr.Frac => {
    const k = r.pick([r.int(1, 9) * 10, r.int(11, 99), r.int(101, 999)])
    need(k % 10 !== 0 || k < 100)
    return Fr.of(k, k < 100 ? 10 : 100)
  }
  const why = 'Standard form writes a number as a value from 1 up to (but not including) 10, multiplied by a power of 10 that puts the digits back in the right places.'
  if (d === 1 || (d === 2 && r.bool())) {
    const m = mant()
    const e = r.bool() ? r.int(2, 7) : -r.int(2, 6)
    const value = Fr.mul(m, ten(e))
    const ordinary = dec(value)
    if (d === 1) {
      return {
        prompt: `Write ${ordinary} in standard form.`,
        ...stdAns(m, e),
        steps: [`Place the decimal point after the first non-zero digit: ${dec(m)}`, `The digits have moved ${Math.abs(e)} place${Math.abs(e) === 1 ? '' : 's'}; the number is ${e > 0 ? 'large, so the power is positive' : 'less than 1, so the power is negative'}`, `${ordinary} = ${std(m, e)}`],
        why,
        mistakes: [`Miscounting the places gives ${std(m, e + 1)}.`, `Using the wrong sign on the power gives ${std(m, -e)}.`],
        wrong: [std(m, e + 1), std(m, -e), std(Fr.mul(m, Fr.of(10)), e - 1), std(m, e - 1)],
        verify: () => exponentFromDigits(ordinary) === e && ordinary.replace('.', '').replace(/^0+/, '').replace(/0+$/, '') === dec(m).replace('.', '').replace(/0+$/, ''),
        params: { mantissa: Fr.toNumber(m), exponent: e },
      }
    }
    return {
      prompt: `Write ${std(m, e)} as an ordinary number.`,
      answer: ordinary,
      accept: { kind: 'exact', num: value.n, den: value.d },
      steps: [`The power is ${fmt(e)}, so the digits move ${Math.abs(e)} places and the number gets ${e > 0 ? 'bigger' : 'smaller'}`, `${std(m, e)} = ${ordinary}`],
      why,
      mistakes: [`Moving the digits one place too few gives ${dec(Fr.mul(m, ten(e > 0 ? e - 1 : e + 1)))}.`, `Moving the digits the wrong way gives ${dec(Fr.mul(m, ten(-e)))}.`],
      wrong: [dec(Fr.mul(m, ten(e > 0 ? e - 1 : e + 1))), dec(Fr.mul(m, ten(-e))), dec(Fr.mul(m, ten(e > 0 ? e + 1 : e - 1))), dec(Fr.mul(m, Fr.of(Math.abs(e) * 10)))],
      verify: () => exponentFromDigits(ordinary) === e && close(Fr.toNumber(m) * 10 ** e, Number(ordinary)),
      params: { mantissa: Fr.toNumber(m), exponent: e },
    }
  }
  const p = r.nz(-6, 8)
  const q = r.nz(-6, 8)
  need(p !== q)
  if (d === 2) {
    const a = r.pick([1.5, 2, 2.5, 3, 4])
    const b = r.pick([1.2, 1.5, 2, 3])
    need(a * b < 10)
    const ma = Fr.fromDecimal(a)
    const mb = Fr.fromDecimal(b)
    const m = Fr.mul(ma, mb)
    return {
      prompt: `Work out (${std(ma, p)}) × (${std(mb, q)}). Give your answer in standard form.`,
      ...stdAns(m, p + q),
      steps: [`Multiply the numbers: ${fmt(a)} × ${fmt(b)} = ${dec(m)}`, `Add the powers: ${fmt(p)} + ${br(q)} = ${fmt(p + q)}`, `Answer: ${std(m, p + q)}`],
      why: 'The numbers and the powers of 10 can be multiplied separately, and powers of 10 multiply by adding their indices.',
      mistakes: [`Multiplying the powers gives ${std(m, p * q)}.`, `Adding the front numbers instead of multiplying gives ${std(Fr.add(ma, mb), p + q)}.`],
      wrong: [std(m, p * q), std(Fr.add(ma, mb), p + q), std(m, p + q + 1), std(m, p - q)],
      verify: () => close(a * 10 ** p * (b * 10 ** q), Fr.toNumber(m) * 10 ** (p + q)) && Fr.compare(m, Fr.of(10)) < 0 && Fr.compare(m, Fr.of(1)) >= 0,
      params: { a, p, b, q, op: '*' },
    }
  }
  const k = r.int(0, 2)
  if (k === 1) {
    const [a, b] = r.pick([[2, 8], [1, 4], [3, 6], [1.2, 4.8], [2, 5], [1, 8], [3, 4], [1.5, 6], [2.4, 4.8], [1, 5]] as const)
    const ma = Fr.fromDecimal(a)
    const mb = Fr.fromDecimal(b)
    const split = normalise(Fr.div(ma, mb))
    const m = split.m
    const e = split.e + p - q
    const rawM = Fr.div(ma, mb)
    return {
      prompt: `Work out (${std(ma, p)}) ÷ (${std(mb, q)}). Give your answer in standard form.`,
      ...stdAns(m, e),
      steps: [`Divide the numbers: ${fmt(a)} ÷ ${fmt(b)} = ${dec(rawM)}`, `Subtract the powers: ${fmt(p)} − ${br(q)} = ${fmt(p - q)}`, `This gives ${dec(rawM)} × 10${sup(p - q)}, but ${dec(rawM)} is not between 1 and 10`, `${dec(rawM)} = ${dec(m)} × 10⁻¹, so the answer is ${std(m, e)}`],
      why: 'Divide the numbers and subtract the powers. If the front number ends up outside 1 to 10, adjust it and change the power to match.',
      mistakes: [`Leaving the answer as ${dec(rawM)} × 10${sup(p - q)}, which is not in standard form.`, `Adjusting the power the wrong way gives ${std(m, p - q + 1)}.`],
      wrong: [`${dec(rawM)} × 10${sup(p - q)}`, std(m, p - q + 1), std(m, p + q), std(m, p - q)],
      verify: () => close(Fr.toNumber(m) * 10 ** e * (b * 10 ** q), a * 10 ** p) && Fr.compare(m, Fr.of(10)) < 0 && Fr.compare(m, Fr.of(1)) >= 0,
      params: { a, p, b, q, op: '/' },
    }
  }
  const a = r.pick([2.5, 3, 4, 5, 6, 7.5, 8])
  const b = r.pick([4, 5, 6, 8])
  need(a * b >= 10)
  const ma = Fr.fromDecimal(a)
  const mb = Fr.fromDecimal(b)
  const rawM = Fr.mul(ma, mb)
  const pp = Math.abs(p) + 2
  const qq = Math.abs(q) + 1
  const worded = k === 2
  const P = worded ? pp : p
  const Q = worded ? qq : q
  const split = normalise(Fr.mul(ma, mb))
  const res = { m: split.m, e: split.e + P + Q }
  return {
    prompt: worded
      ? `A factory makes ${std(ma, P)} screws each day. Work out how many screws it makes in ${std(mb, Q)} days. Give your answer in standard form.`
      : `Work out (${std(ma, P)}) × (${std(mb, Q)}). Give your answer in standard form.`,
    ...stdAns(res.m, res.e),
    steps: [`Multiply the numbers: ${fmt(a)} × ${fmt(b)} = ${dec(rawM)}`, `Add the powers: ${fmt(P)} + ${br(Q)} = ${fmt(P + Q)}`, `This gives ${dec(rawM)} × 10${sup(P + Q)}, but ${dec(rawM)} is not between 1 and 10`, `${dec(rawM)} = ${dec(res.m)} × 10¹, so the answer is ${std(res.m, res.e)}`],
    why: 'Multiply the numbers and add the powers. If the front number ends up 10 or more, write it in standard form too and add the extra power.',
    mistakes: [`Leaving the answer as ${dec(rawM)} × 10${sup(P + Q)}, which is not in standard form.`, `Adjusting the power the wrong way gives ${std(res.m, P + Q - 1)}.`],
    wrong: [`${dec(rawM)} × 10${sup(P + Q)}`, std(res.m, P + Q - 1), std(res.m, P + Q), std(res.m, P * Q === res.e ? P * Q + 2 : P * Q)],
    verify: () => close(Fr.toNumber(res.m) * 10 ** res.e, a * 10 ** P * (b * 10 ** Q)) && Fr.compare(res.m, Fr.of(10)) < 0 && Fr.compare(res.m, Fr.of(1)) >= 0,
    params: { a, p: P, b, q: Q, op: '*' },
  }
}

/* ---------- percentages ---------- */

const percentages: Gen = (r, d) => {
  const item = r.pick(['coat', 'bike', 'phone', 'tablet', 'sofa', 'guitar', 'watch', 'tent'])
  const om: NumOpts = { money: true }
  if (d === 1) {
    const p = r.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 70, 75, 80, 12.5, 17.5, 2.5])
    const n = r.int(2, 40) * 20
    const value = Fr.toNumber(Fr.div(Fr.mul(Fr.fromDecimal(p), Fr.of(n)), Fr.of(100)))
    const asMoney = r.bool()
    const o: NumOpts = asMoney ? om : { unit: 'g' }
    const amount = asMoney ? `£${n}` : `${n} g`
    return {
      prompt: `Work out ${fmt(p)}% of ${amount}.`,
      ...exact(value, o),
      steps: [`1% of ${n} = ${n} ÷ 100 = ${fmt(n / 100)}`, `${fmt(p)}% = ${fmt(p)} × ${fmt(n / 100)} = ${fmt(value)}`, `Answer: ${show(value, o)}`],
      why: 'Per cent means "out of 100", so dividing by 100 finds 1% and multiplying by the percentage scales it up.',
      mistakes: [`Dividing the amount by the percentage, ${n} ÷ ${fmt(p)}, gives ${fmt(n / p, 2)}.`, `Dividing by 10 instead of 100 gives ${fmt(value * 10)}.`],
      wrong: [show(Number(fmt(n / p, 2)), o), show(value * 10, o), show(n - value, o), show(value / 10, o)],
      verify: () => {
        let total = Fr.of(0)
        for (let i = 0; i < p * 2; i++) total = Fr.add(total, Fr.of(n, 200))
        return Fr.eq(total, Fr.fromDecimal(value))
      },
      params: { percent: p, amount: n, value },
    }
  }
  if (d === 2) {
    const original = r.int(2, 30) * 20
    const p = r.int(1, 12) * 5
    const up = r.bool()
    const next = (original * (100 + (up ? p : -p))) / 100
    if (r.bool()) {
      const o: NumOpts = { unit: '%' }
      const change = Math.abs(next - original)
      return {
        prompt: `The price of a ${item} ${up ? 'rises' : 'falls'} from £${original} to ${money(next)}. Work out the percentage ${up ? 'increase' : 'decrease'}.`,
        ...exact(p, o),
        steps: [`Change in price = ${up ? `${fmt(next)} − ${original}` : `${original} − ${fmt(next)}`} = ${money(change)}`, `Divide by the original price: ${fmt(change)} ÷ ${original} = ${fmt(change / original)}`, `Multiply by 100: ${p}%`],
        why: 'Percentage change compares the change with the original amount, because the original is the 100% you started from.',
        mistakes: [`Dividing by the new price instead of the original gives ${fmt((change / next) * 100, 1)}%.`, `Giving the change in pounds, ${fmt(change)}, as the percentage.`],
        wrong: [fmt((change / next) * 100, 1) + '%', fmt(change) + '%', fmt((next / original) * 100) + '%', `${p + 5}%`],
        verify: () => Fr.eq(Fr.mul(Fr.of(original), Fr.of(100 + (up ? p : -p), 100)), Fr.fromDecimal(next)),
        params: { original, next, percent: p, up },
      }
    }
    return {
      prompt: `${up ? 'Increase' : 'Decrease'} £${original} by ${p}%.`,
      ...exact(next, om),
      steps: [`${p}% of ${original} = ${original} ÷ 100 × ${p} = ${fmt((original * p) / 100)}`, `${up ? 'Add it on' : 'Take it off'}: ${original} ${up ? '+' : '−'} ${fmt((original * p) / 100)} = ${fmt(next)}`, `Answer: ${money(next)}`],
      why: `${up ? 'Increasing' : 'Decreasing'} by ${p}% means finding ${p}% of the amount and ${up ? 'adding it to' : 'taking it from'} the original, which is the same as multiplying by ${fmt((100 + (up ? p : -p)) / 100)}.`,
      mistakes: [`Giving only the ${p}%, ${money((original * p) / 100)}, without ${up ? 'adding it on' : 'taking it off'}.`, `${up ? 'Adding' : 'Subtracting'} ${p} as if it were pounds gives ${money(original + (up ? p : -p))}.`],
      wrong: [(original * p) / 100, original + (up ? p : -p), (original * (100 + (up ? -p : p))) / 100, next + 10].map((w) => show(w, om)),
      verify: () => Fr.eq(Fr.div(Fr.fromDecimal(next), Fr.of(original)), Fr.of(100 + (up ? p : -p), 100)),
      params: { original, next, percent: p, up },
    }
  }
  const original = r.int(2, 40) * 20
  const p = r.pick([5, 10, 15, 20, 25, 30, 35, 40])
  const up = r.bool()
  const multiplier = (100 + (up ? p : -p)) / 100
  const final = original * multiplier
  const naive = final * (up ? (100 - p) / 100 : (100 + p) / 100)
  return {
    prompt: up
      ? `The price of a ${item} is increased by ${p}%. The new price is ${money(final)}. Work out the price before the increase.`
      : `In a sale, the price of a ${item} is reduced by ${p}%. The sale price is ${money(final)}. Work out the price before the sale.`,
    ...exact(original, om),
    steps: [
      `The ${up ? 'new' : 'sale'} price is 100% ${up ? '+' : '−'} ${p}% = ${100 + (up ? p : -p)}% of the original price`,
      `So original price × ${fmt(multiplier)} = ${fmt(final)}`,
      `Original price = ${fmt(final)} ÷ ${fmt(multiplier)} = ${original}`,
      `Answer: £${original}`,
    ],
    why: `The percentage was taken of the original price, not the ${up ? 'new' : 'sale'} price, so the change is undone by dividing by the multiplier ${fmt(multiplier)}.`,
    mistakes: [`${up ? 'Taking' : 'Adding'} ${p}% of the ${up ? 'new' : 'sale'} price gives ${money(naive)}: the ${p}% was a percentage of the original price.`, `Dividing by ${fmt(p / 100)} instead of ${fmt(multiplier)}.`],
    wrong: [naive, final / (up ? (100 - p) / 100 : (100 + p) / 100), final + (up ? -p : p), final * multiplier].map((w) => show(Number(fmt(w, 2)), om)),
    verify: () => Fr.eq(Fr.mul(Fr.of(original), Fr.of(100 + (up ? p : -p), 100)), Fr.fromDecimal(final)),
    params: { final, percent: p, up, original },
  }
}

/* ---------- surds (Higher) ---------- */

const squareFree = (n: number): boolean => {
  for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) return false
  return true
}
const surd = (k: number, n: number): string => (k === 1 ? '' : k === -1 ? '−' : fmt(k)) + `√${n}`

const surds: Gen = (r, d) => {
  const n = r.pick([2, 3, 5, 6, 7, 10])
  if (d === 1) {
    const k = r.int(2, 7)
    const N = k * k * n
    const partial = [2, 3, 5].find((s) => s < k && k % s === 0)
    return {
      prompt: `Simplify fully √${N}`,
      ...text(surd(k, n)),
      steps: [`Find the largest square number that divides ${N}: ${N} = ${k * k} × ${n}`, `√${N} = √${k * k} × √${n}`, `= ${k}√${n}`],
      why: 'The square root of a product is the product of the square roots, so a square factor can be taken outside the root as a whole number.',
      mistakes: [`Taking the square factor out without square-rooting it gives ${k * k}√${n}.`, partial ? `Using a square factor that is not the largest leaves ${partial}√${(N / partial) / partial}, which is not fully simplified.` : `Halving ${N} instead of looking for a square factor.`],
      wrong: [`${k * k}√${n}`, partial ? `${partial}√${N / partial / partial}` : `${k}√${n * 2}`, `${n}√${k}`, `${k + 1}√${n}`],
      verify: () => close(k * Math.sqrt(n), Math.sqrt(N)) && squareFree(n),
      params: { N, k, n },
    }
  }
  if (d === 2) {
    const p = r.int(2, 6)
    const q = r.int(2, 6)
    need(p !== q)
    const a = r.pick([1, 1, 2, 3])
    const plus = r.bool()
    const k = a * p + (plus ? q : -q)
    need(k >= 2)
    const t1 = surd(a, p * p * n)
    const t2 = `√${q * q * n}`
    return {
      prompt: `Simplify fully ${t1} ${plus ? '+' : '−'} ${t2}`,
      ...text(surd(k, n)),
      steps: [`${t1} = ${a === 1 ? '' : `${a} × `}√${p * p} × √${n} = ${a * p}√${n}`, `${t2} = √${q * q} × √${n} = ${q}√${n}`, `${a * p}√${n} ${plus ? '+' : '−'} ${q}√${n} = ${surd(k, n)}`],
      why: 'Once both surds are written as multiples of the same root they are like terms, so their coefficients can be added or subtracted.',
      mistakes: [`Combining the numbers under the roots gives √${plus ? p * p * n + q * q * n : Math.abs(p * p * n - q * q * n)}: roots cannot be added that way.`, 'Not simplifying each surd first, so the like terms are never spotted.'],
      wrong: [`√${plus ? p * p * n + q * q * n : Math.abs(p * p * n - q * q * n)}`, surd(a * p * p + (plus ? q * q : -q * q), n), surd(k, 2 * n), surd(k + 1, n), surd(a * p + (plus ? -q : q), n)],
      verify: () => close(a * Math.sqrt(p * p * n) + (plus ? 1 : -1) * Math.sqrt(q * q * n), k * Math.sqrt(n)) && squareFree(n),
      params: { k, n },
    }
  }
  const a = r.int(1, 7)
  const b = r.int(1, 7)
  const s1 = r.pick([1, -1])
  const s2 = r.pick([1, -1])
  const c = a * b + s1 * s2 * n
  const k = a * s2 + b * s1
  need(c !== 0 && k !== 0)
  const root = `√${n}`
  const display = poly([[c, ''], [k, root]])
  const left = `(${poly([[a, ''], [s1, root]])})(${poly([[b, ''], [s2, root]])})`
  return {
    prompt: `Expand and simplify ${left}`,
    ...text(display, [poly([[k, root], [c, '']])]),
    steps: [
      `Multiply each term in the first bracket by each term in the second: ${a * b} ${s2 > 0 ? '+' : '−'} ${surd(a, n)} ${s1 > 0 ? '+' : '−'} ${surd(b, n)} ${s1 * s2 > 0 ? '+' : '−'} ${root} × ${root}`,
      `${root} × ${root} = ${n}`,
      `Collect the whole numbers: ${a * b} ${s1 * s2 > 0 ? '+' : '−'} ${n} = ${fmt(c)}`,
      `Collect the surds: ${surd(k, n)}`,
      `Answer: ${display}`,
    ],
    why: `Expanding gives four terms. ${root} × ${root} is exactly ${n}, a whole number, and the two middle terms are like surds that collect together.`,
    mistakes: [`Multiplying only the first terms and the last terms gives ${fmt(c)} and misses the surd terms.`, `Treating ${root} × ${root} as ${n * n} or as 2${root}.`],
    wrong: [fmt(c), poly([[a * b + s1 * s2 * n * n, ''], [k, root]]), poly([[c, ''], [-k, root]]), poly([[a * b, ''], [k, root]]), poly([[c + 1, ''], [k, root]])],
    verify: () => close((a + s1 * Math.sqrt(n)) * (b + s2 * Math.sqrt(n)), c + k * Math.sqrt(n)) && squareFree(n),
    params: { c, k, n },
  }
}

/* ---------- recurring decimals (Higher) ---------- */

/** The first `count` decimal digits of a fraction between 0 and 1. */
function decimalDigits(f: Fr.Frac, count: number): string {
  let rem = f.n % f.d
  let out = ''
  for (let i = 0; i < count; i++) {
    rem *= 10
    out += Math.floor(rem / f.d)
    rem %= f.d
  }
  return out
}

const recurringDecimals: Gen = (r, d) => {
  const why = 'Multiplying by a power of 10 shifts the digits so that the recurring parts line up. Subtracting then cancels the recurring part and leaves a whole-number equation.'
  if (d === 1) {
    const t = r.int(1, 8)
    const w = r.int(0, 4)
    const value = Fr.of(9 * w + t, 9)
    const o: NumOpts = { mixed: w > 0 }
    return {
      prompt: `Write the recurring decimal ${w}.${String(t).repeat(4)}... as a ${w > 0 ? 'mixed number' : 'fraction'} in its simplest form. (The digit ${t} repeats forever.)`,
      ...exact(value, o),
      steps: [`Let x = ${w}.${String(t).repeat(4)}...`, `10x = ${10 * w + t}.${String(t).repeat(4)}...`, `Subtract: 10x − x = 9x = ${w > 0 ? `${10 * w + t} − ${w} = ` : ''}${9 * w + t}`, `x = ${9 * w + t}/9 = ${show(value, o)}`],
      why,
      mistakes: [`Writing the digit over 10 gives ${show(Fr.of(10 * w + t, 10), o)}, which is ${w}.${t} exactly, not recurring.`, 'Dividing by 10 instead of 9 after subtracting.'],
      wrong: [Fr.of(10 * w + t, 10), Fr.of(90 * w + t, 90), Fr.of(99 * w + t, 99), Fr.of(11 * w + t, 11), Fr.of(9 * w + t + 1, 9)].map((x) => show(x, o)),
      verify: () => decimalDigits(value, 12) === String(t).repeat(12) && Math.floor(value.n / value.d) === w,
      params: { whole: w, digits: String(t).repeat(12) },
    }
  }
  if (d === 2) {
    const block = r.int(1, 98)
    need(block % 11 !== 0 && block % 10 !== 0)
    const bs = String(block).padStart(2, '0')
    const value = Fr.of(block, 99)
    return {
      prompt: `Write the recurring decimal 0.${bs.repeat(3)}... as a fraction in its simplest form. (The digits ${bs} repeat forever.)`,
      ...exact(value),
      steps: [`Let x = 0.${bs.repeat(3)}...`, `Two digits repeat, so multiply by 100: 100x = ${block}.${bs.repeat(3)}...`, `Subtract: 100x − x = 99x = ${block}`, `x = ${block}/99${value.d !== 99 ? ` = ${Fr.toString(value)}` : ''}`],
      why,
      mistakes: [`Writing the digits over 100 gives ${Fr.toString(Fr.of(block, 100))}, which is 0.${bs} exactly.`, `Multiplying by 10 instead of 100, so the recurring parts do not line up.`],
      wrong: [Fr.toString(Fr.of(block, 100)), Fr.toString(Fr.of(block, 90)), Fr.toString(Fr.of(block, 999)), Fr.toString(Fr.of(block, 9)), Fr.toString(Fr.of(block + 1, 99))],
      verify: () => decimalDigits(value, 12) === bs.repeat(6),
      params: { digits: bs.repeat(6) },
    }
  }
  const a = r.int(1, 9)
  const t = r.int(1, 9)
  need(a !== t)
  const value = Fr.of(10 * a + t - a, 90)
  const shown = `0.${a}${String(t).repeat(3)}...`
  return {
    prompt: `Write the recurring decimal ${shown} as a fraction in its simplest form. (Only the digit ${t} repeats forever.)`,
    ...exact(value),
    steps: [`Let x = ${shown}`, `10x = ${a}.${String(t).repeat(3)}... and 100x = ${10 * a + t}.${String(t).repeat(3)}...`, `Subtract: 100x − 10x = 90x = ${10 * a + t} − ${a} = ${10 * a + t - a}`, `x = ${10 * a + t - a}/90${value.d !== 90 ? ` = ${Fr.toString(value)}` : ''}`],
    why,
    mistakes: [`Treating both digits as repeating gives ${Fr.toString(Fr.of(10 * a + t, 99))}.`, `Subtracting x instead of 10x, which does not cancel the recurring part.`],
    wrong: [Fr.toString(Fr.of(10 * a + t, 99)), Fr.toString(Fr.of(10 * a + t, 90)), Fr.toString(Fr.of(10 * a + t, 100)), Fr.toString(Fr.of(10 * a + t - a, 99)), Fr.toString(Fr.of(10 * a + t - a, 900))],
    verify: () => decimalDigits(value, 12) === String(a) + String(t).repeat(11),
    params: { digits: String(a) + String(t).repeat(11) },
  }
}

/* ---------- upper and lower bounds (Higher) ---------- */

interface Measured { value: Fr.Frac; unit: Fr.Frac; label: string }

function measured(r: Parameters<Gen>[0], kind: number): Measured {
  if (kind === 0) return { value: Fr.of(r.int(12, 95) * 10), unit: Fr.of(10), label: 'correct to the nearest 10' }
  if (kind === 1) return { value: Fr.of(r.int(6, 60)), unit: Fr.of(1), label: 'correct to the nearest whole number' }
  const n = kind === 2 ? r.int(21, 199) : r.int(201, 999)
  // A final zero would be dropped on display and hide the stated accuracy.
  need(n % 10 !== 0)
  if (kind === 2) return { value: Fr.of(n, 10), unit: Fr.of(1, 10), label: 'correct to 1 decimal place' }
  return { value: Fr.of(n, 100), unit: Fr.of(1, 100), label: 'correct to 2 decimal places' }
}
const lower = (m: Measured): Fr.Frac => Fr.sub(m.value, Fr.mul(m.unit, half))
const upper = (m: Measured): Fr.Frac => Fr.add(m.value, Fr.mul(m.unit, half))
/** Round half up to the nearest multiple of `unit`. */
const roundToUnit = (x: Fr.Frac, unit: Fr.Frac): Fr.Frac => {
  const q = Fr.add(Fr.div(x, unit), half)
  return Fr.mul(Fr.of(Math.floor(q.n / q.d)), unit)
}

const bounds: Gen = (r, d) => {
  if (d === 1) {
    const m = measured(r, r.int(0, 3))
    const wantUpper = r.bool()
    const value = wantUpper ? upper(m) : lower(m)
    const thing = r.pick(['length of a rod', 'width of a table', 'height of a plant', 'length of a pencil'])
    const o: NumOpts = { unit: 'cm' }
    const tiny = Fr.div(m.unit, Fr.of(1000))
    const ans: Ans = { answer: `${dec(value)} cm`, accept: { kind: 'exact', num: value.n, den: value.d } }
    return {
      prompt: `The ${thing} is ${dec(m.value)} cm, ${m.label}. Write down the ${wantUpper ? 'upper' : 'lower'} bound of the ${thing.split(' ')[0]}.`,
      ...ans,
      steps: [`The measurement is given to the nearest ${dec(m.unit)} cm`, `Half of ${dec(m.unit)} is ${dec(Fr.mul(m.unit, half))}`, `${wantUpper ? 'Upper' : 'Lower'} bound = ${dec(m.value)} ${wantUpper ? '+' : '−'} ${dec(Fr.mul(m.unit, half))} = ${dec(value)} cm`],
      why: 'Any value within half a unit either side would round to the stated measurement, so the bounds are half a unit below and above it.',
      mistakes: [`Going a whole unit ${wantUpper ? 'up' : 'down'} gives ${dec(wantUpper ? Fr.add(m.value, m.unit) : Fr.sub(m.value, m.unit))} cm.`, `Giving the ${wantUpper ? 'lower' : 'upper'} bound, ${dec(wantUpper ? lower(m) : upper(m))} cm.`],
      wrong: [wantUpper ? Fr.add(m.value, m.unit) : Fr.sub(m.value, m.unit), wantUpper ? lower(m) : upper(m), wantUpper ? Fr.add(m.value, Fr.mul(m.unit, Fr.of(5))) : Fr.sub(m.value, Fr.mul(m.unit, Fr.of(5))), wantUpper ? Fr.add(m.value, Fr.div(m.unit, Fr.of(20))) : Fr.sub(m.value, Fr.div(m.unit, Fr.of(20)))].map((w) => show(Fr.toNumber(w), o)),
      verify: () =>
        wantUpper
          ? Fr.eq(roundToUnit(Fr.sub(value, tiny), m.unit), m.value) && !Fr.eq(roundToUnit(value, m.unit), m.value)
          : Fr.eq(roundToUnit(value, m.unit), m.value) && !Fr.eq(roundToUnit(Fr.sub(value, tiny), m.unit), m.value),
      params: { value: Fr.toNumber(m.value), unit: Fr.toNumber(m.unit), upper: wantUpper },
    }
  }
  if (d === 2) {
    const kind = r.pick([1, 2])
    const L = measured(r, kind)
    const W = measured(r, kind)
    need(Fr.compare(L.value, W.value) > 0)
    const wantUpper = r.bool()
    const area = r.bool()
    const pick = wantUpper ? upper : lower
    const f = (l: Fr.Frac, w: Fr.Frac): Fr.Frac => (area ? Fr.mul(l, w) : Fr.mul(Fr.of(2), Fr.add(l, w)))
    const value = f(pick(L), pick(W))
    const unit = area ? 'cm²' : 'cm'
    const corners = [f(lower(L), lower(W)), f(lower(L), upper(W)), f(upper(L), lower(W)), f(upper(L), upper(W))]
    const ans: Ans = { answer: `${dec(value)} ${unit}`, accept: { kind: 'exact', num: value.n, den: value.d } }
    return {
      prompt: `A rectangle has length ${dec(L.value)} cm and width ${dec(W.value)} cm, each ${L.label}. Work out the ${wantUpper ? 'upper' : 'lower'} bound of the ${area ? 'area' : 'perimeter'} of the rectangle.`,
      ...ans,
      steps: [
        `${wantUpper ? 'Upper' : 'Lower'} bound of the length = ${dec(pick(L))} cm`,
        `${wantUpper ? 'Upper' : 'Lower'} bound of the width = ${dec(pick(W))} cm`,
        area ? `Area = ${dec(pick(L))} × ${dec(pick(W))} = ${dec(value)} cm²` : `Perimeter = 2 × (${dec(pick(L))} + ${dec(pick(W))}) = ${dec(value)} cm`,
      ],
      why: `The ${area ? 'area' : 'perimeter'} is ${wantUpper ? 'largest' : 'smallest'} when both the length and the width are as ${wantUpper ? 'large' : 'small'} as they can be.`,
      mistakes: [`Using the measurements as given, with no bounds, gives ${dec(f(L.value, W.value))} ${unit}.`, `Adding or subtracting a whole unit instead of half a unit.`],
      wrong: [f(L.value, W.value), f((wantUpper ? lower : upper)(L), (wantUpper ? lower : upper)(W)), f(pick(L), W.value), f(Fr.add(L.value, wantUpper ? L.unit : Fr.neg(L.unit)), Fr.add(W.value, wantUpper ? W.unit : Fr.neg(W.unit)))].map((w) => `${dec(w)} ${unit}`),
      verify: () => corners.every((c) => (wantUpper ? Fr.compare(c, value) <= 0 : Fr.compare(c, value) >= 0)) && corners.some((c) => Fr.eq(c, value)),
      params: { L: Fr.toNumber(L.value), W: Fr.toNumber(W.value), unit: Fr.toNumber(L.unit), area, upper: wantUpper },
    }
  }
  const speed = r.bool()
  const top = measured(r, 0)
  const bottom = measured(r, r.pick([1, 2]))
  const wantUpper = r.bool()
  const num = wantUpper ? upper(top) : lower(top)
  const den = wantUpper ? lower(bottom) : upper(bottom)
  const value = Fr.toNumber(num) / Fr.toNumber(den)
  const unit = speed ? 'm/s' : 'g/cm³'
  const o: NumOpts = { unit }
  const corners = [lower(top), upper(top)].flatMap((t) => [lower(bottom), upper(bottom)].map((b) => Fr.toNumber(t) / Fr.toNumber(b)))
  return {
    prompt: speed
      ? `A runner covers ${dec(top.value)} m, ${top.label} metres, in ${dec(bottom.value)} seconds, ${bottom.label}. Work out the ${wantUpper ? 'upper' : 'lower'} bound of the runner's average speed. Give your answer in m/s correct to 2 decimal places.`
      : `A metal block has a mass of ${dec(top.value)} g, ${top.label} grams, and a volume of ${dec(bottom.value)} cm³, ${bottom.label}. Work out the ${wantUpper ? 'upper' : 'lower'} bound of the density of the metal. Give your answer in g/cm³ correct to 2 decimal places.`,
    ...approx(value, 2, o),
    steps: [
      `${speed ? 'Speed = distance ÷ time' : 'Density = mass ÷ volume'}, so for the ${wantUpper ? 'upper' : 'lower'} bound use the ${wantUpper ? 'largest' : 'smallest'} ${speed ? 'distance' : 'mass'} and the ${wantUpper ? 'smallest' : 'largest'} ${speed ? 'time' : 'volume'}`,
      `${wantUpper ? 'Upper' : 'Lower'} bound of the ${speed ? 'distance' : 'mass'} = ${dec(num)}`,
      `${wantUpper ? 'Lower' : 'Upper'} bound of the ${speed ? 'time' : 'volume'} = ${dec(den)}`,
      `${dec(num)} ÷ ${dec(den)} = ${fixed(value, 2)} ${unit} (2 decimal places)`,
    ],
    why: 'A division is largest when the top is as big as possible and the bottom is as small as possible, and smallest the other way round.',
    mistakes: [
      `Using the ${wantUpper ? 'upper' : 'lower'} bound for both gives ${fixed(Fr.toNumber(num) / Fr.toNumber(wantUpper ? upper(bottom) : lower(bottom)), 2)} ${unit}.`,
      `Using the measurements as given, with no bounds, gives ${fixed(Fr.toNumber(top.value) / Fr.toNumber(bottom.value), 2)} ${unit}.`,
    ],
    wrong: [Fr.toNumber(num) / Fr.toNumber(wantUpper ? upper(bottom) : lower(bottom)), Fr.toNumber(top.value) / Fr.toNumber(bottom.value), Fr.toNumber(wantUpper ? lower(top) : upper(top)) / Fr.toNumber(wantUpper ? upper(bottom) : lower(bottom)), value * 1.1].map((w) => showApprox(w, 2, o)),
    verify: () => close(wantUpper ? Math.max(...corners) : Math.min(...corners), value),
    params: { top: Fr.toNumber(top.value), topUnit: 10, bottom: Fr.toNumber(bottom.value), bottomUnit: Fr.toNumber(bottom.unit), upper: wantUpper },
  }
}

/* ---------- fractional and negative indices (Higher) ---------- */

const fractionalNegativeIndices: Gen = (r, d) => {
  if (d === 1) {
    const k = r.int(0, 2)
    if (k === 0) {
      const a = r.int(2, 10)
      const e = a <= 5 ? r.int(1, 3) : r.int(1, 2)
      const value = Fr.of(1, a ** e)
      return {
        prompt: `Work out the value of ${a}${sup(-e)}. Give your answer as a fraction.`,
        ...exact(value),
        steps: [`A negative power means "one over": ${a}${sup(-e)} = 1/${power(String(a), e)}`, `${power(String(a), e)} = ${a ** e}`, `Answer: 1/${a ** e}`],
        why: 'Each step down in the power divides by the base, so going below a power of zero gives fractions: a negative power is the reciprocal of the positive power.',
        mistakes: [`Making the answer negative gives ${fmt(-(a ** e))}.`, `Multiplying the base by the power gives ${fmt(-a * e)}.`],
        wrong: [fmt(-(a ** e)), fmt(-a * e), `1/${a * e + (a * e === a ** e ? 1 : 0)}`, fmt(a ** e), `1/${a ** (e + 1)}`],
        verify: () => close(Math.pow(a, -e), Fr.toNumber(value)),
        params: { base: a, expN: -e, expD: 1 },
      }
    }
    const q = k === 1 ? 2 : 3
    const c = k === 1 ? r.int(2, 15) : r.int(2, 6)
    const n = c ** q
    return {
      prompt: `Work out the value of ${n}^(1/${q})`,
      ...exact(c),
      steps: [`A power of 1/${q} means the ${q === 2 ? 'square' : 'cube'} root: ${n}^(1/${q}) = ${q === 2 ? '√' : '∛'}${n}`, `${Array.from({ length: q }, () => c).join(' × ')} = ${n}, so the answer is ${c}`],
      why: `Raising to the power 1/${q} and then to the power ${q} must give back the number, because the indices multiply to 1. That is exactly what a ${q === 2 ? 'square' : 'cube'} root does.`,
      mistakes: [`Multiplying by the fraction, ${n} × 1/${q}, gives ${fmt(n / q, 2)}.`, `Using the wrong root.`],
      wrong: [fmt(n / q, 2), fmt(n * q), fmt(c + 1), `1/${n ** 1 * q}`, fmt(c * q)],
      verify: () => close(Math.pow(n, 1 / q), c),
      params: { base: n, expN: 1, expD: q },
    }
  }
  if (d === 2) {
    const q = r.pick([2, 3])
    const c = q === 2 ? r.int(2, 9) : r.int(2, 5)
    const p = r.pick([1, 2, 3])
    const negative = p === 1 ? true : r.bool()
    need(c ** p <= 1000 && p !== q)
    const n = c ** q
    const value = negative ? Fr.of(1, c ** p) : Fr.of(c ** p)
    const exp = `${negative ? '−' : ''}${p}/${q}`
    const rootSym = q === 2 ? '√' : '∛'
    return {
      prompt: `Work out the value of ${n}^(${exp})${negative ? '. Give your answer as a fraction.' : ''}`,
      ...exact(value),
      steps: [
        `The denominator ${q} means the ${q === 2 ? 'square' : 'cube'} root: ${rootSym}${n} = ${c}`,
        ...(p > 1 ? [`The numerator ${p} means raise to the power ${p}: ${power(String(c), p)} = ${c ** p}`] : []),
        ...(negative ? [`The negative sign means "one over": 1/${c ** p}`] : []),
        `Answer: ${Fr.toString(value)}`,
      ],
      why: 'In a fractional power the denominator is a root and the numerator is a power. A negative sign gives the reciprocal. They can be done in any order, and taking the root first keeps the numbers small.',
      mistakes: [`Multiplying the number by the fraction gives ${fmt((n * p) / q, 2)}.`, negative ? `Ignoring the negative sign gives ${c ** p}.` : `Raising to the power ${q} and rooting by ${p}, the wrong way round.`],
      wrong: [fmt((n * p) / q, 2), negative ? fmt(c ** p) : `1/${c ** p}`, negative ? fmt(-(c ** p)) : fmt(c ** p * q), Fr.toString(negative ? Fr.of(1, c ** (p + 1)) : Fr.of(c ** (p + 1))), fmt(c)],
      verify: () => close(Math.pow(n, ((negative ? -1 : 1) * p) / q), Fr.toNumber(value)),
      params: { base: n, expN: (negative ? -1 : 1) * p, expD: q },
    }
  }
  const q = r.pick([2, 3])
  const c = r.int(2, q === 2 ? 7 : 4)
  const e = r.int(2, q === 2 ? 9 : 5)
  const p = r.pick([1, 2, 3])
  need(c !== e && Fr.gcd(c, e) === 1 && p !== q)
  const base = Fr.of(c ** q, e ** q)
  const value = Fr.of(e ** p, c ** p)
  const flippedMissing = Fr.of(c ** p, e ** p)
  return {
    prompt: `Work out the value of (${Fr.toString(base)})^(−${p}/${q}). Give your answer as a fraction in its simplest form.`,
    ...exact(value),
    steps: [
      `The negative sign means take the reciprocal: (${e ** q}/${c ** q})^(${p}/${q})`,
      `The denominator ${q} means the ${q === 2 ? 'square' : 'cube'} root of top and bottom: ${e}/${c}`,
      ...(p > 1 ? [`The numerator ${p} means raise top and bottom to the power ${p}: ${e ** p}/${c ** p}`] : []),
      `Answer: ${Fr.toString(value)}`,
    ],
    why: 'A negative power turns a fraction upside down, the denominator of the power is a root and the numerator is a power. Each applies to both the top and the bottom of the fraction.',
    mistakes: [`Forgetting to take the reciprocal gives ${Fr.toString(flippedMissing)}.`, `Making the answer negative gives −${Fr.toString(value)}.`],
    wrong: [Fr.toString(flippedMissing), `−${Fr.toString(value)}`, Fr.toString(Fr.of(e, c)), Fr.toString(Fr.of(e ** q, c ** q)), Fr.toString(Fr.of(e ** p + 1, c ** p))],
    verify: () => close(Math.pow(c ** q / e ** q, -p / q), Fr.toNumber(value)),
    params: { base: Fr.toNumber(base), expN: -p, expD: q },
  }
}

export const NUMBER_TOPICS: TopicDef[] = [
  { id: 'order-of-operations', name: 'Order of operations', area: 'number', tier: 'both', summary: 'Work out calculations with several operations, brackets and powers in the correct order.', gen: orderOfOperations },
  { id: 'negative-numbers', name: 'Negative numbers', area: 'number', tier: 'both', summary: 'Add, subtract, multiply and divide with negative numbers, including in context.', gen: negativeNumbers },
  { id: 'fractions-four-operations', name: 'Fractions: four operations', area: 'number', tier: 'both', summary: 'Add, subtract, multiply and divide fractions and mixed numbers.', gen: fractionsFourOps },
  { id: 'fdp-conversion', name: 'Fractions, decimals and percentages', area: 'number', tier: 'both', summary: 'Convert between fractions, decimals and percentages and use them together.', gen: fdpConversion },
  { id: 'rounding-estimation', name: 'Rounding and estimation', area: 'number', tier: 'both', summary: 'Round to decimal places and significant figures and estimate the answer to a calculation.', gen: roundingEstimation },
  { id: 'factors-multiples-primes', name: 'Factors, multiples and primes', area: 'number', tier: 'both', summary: 'Find highest common factors, lowest common multiples and products of prime factors.', gen: factorsMultiplesPrimes },
  { id: 'powers-roots', name: 'Powers and roots', area: 'number', tier: 'both', summary: 'Work out squares, cubes, higher powers and their roots.', gen: powersRoots },
  { id: 'laws-of-indices', name: 'Laws of indices', area: 'number', tier: 'both', summary: 'Simplify expressions by multiplying, dividing and raising powers.', gen: lawsOfIndices },
  { id: 'standard-form', name: 'Standard form', area: 'number', tier: 'both', summary: 'Write numbers in standard form and calculate with them.', gen: standardForm },
  { id: 'percentages', name: 'Percentages', area: 'number', tier: 'both', summary: 'Find percentages of amounts, percentage change and original values before a change.', gen: percentages },
  { id: 'surds', name: 'Surds', area: 'number', tier: 'higher', summary: 'Simplify surds and expand brackets that contain them.', gen: surds },
  { id: 'recurring-decimals', name: 'Recurring decimals', area: 'number', tier: 'higher', summary: 'Convert recurring decimals to fractions with an algebraic method.', gen: recurringDecimals },
  { id: 'bounds', name: 'Upper and lower bounds', area: 'number', tier: 'higher', summary: 'Find the bounds of rounded measurements and of calculations that use them.', gen: bounds },
  { id: 'fractional-negative-indices', name: 'Fractional and negative indices', area: 'number', tier: 'higher', summary: 'Evaluate numbers raised to negative and fractional powers.', gen: fractionalNegativeIndices },
]
