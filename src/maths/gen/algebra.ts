/* Algebra topics: simplifying, substitution, expanding, factorising, linear
   equations and inequalities, sequences, straight lines, simultaneous
   equations, quadratics, rearranging, and the Higher-only quadratic formula,
   completing the square, quadratic sequences and functions. */

import * as Fr from '../fraction'
import { br, fmt, list, money, poly } from '../format'
import { approx, close, evalAt, evalExpr, exact, need, pairAccept, point, pointAccept, polyAccept, sameAt, show, showApprox, text, type Draft, type Gen, type NumOpts } from './helpers'
import type { Rng } from '../rng'
import type { TopicDef } from '../topics'

const lin = (a: number, v: string, b: number): string => poly([[a, v], [b, '']])
const XS = [{ x: 2 }, { x: 3 }, { x: -1 }, { x: 5 }]
const letter = (r: Rng): string => r.pick(['a', 'x', 'y', 'p', 'm', 't', 'n', 'k'])

/* ---------- simplifying expressions ---------- */

const simplifying: Gen = (r, d) => {
  if (d === 1) {
    const v = letter(r)
    const cs = [r.int(2, 9), r.nz(-8, 9), r.nz(-8, 9)]
    const total = cs[0] + cs[1] + cs[2]
    need(total !== 0 && cs.some((c) => c < 0) === r.bool())
    const expr = poly(cs.map((c): [number, string] => [c, v]))
    const display = poly([[total, v]])
    return {
      prompt: `Simplify ${expr}`,
      ...text(display),
      steps: [`All three terms are multiples of ${v}, so they are like terms`, `Combine the numbers in front: ${poly(cs.map((c): [number, string] => [c, '']))} = ${fmt(total)}`, `Answer: ${display}`],
      why: `Like terms count the same thing (here, lots of ${v}), so the numbers in front can simply be added and subtracted.`,
      mistakes: [`Ignoring the minus signs and adding everything gives ${poly([[cs.reduce((s, c) => s + Math.abs(c), 0), v]])}.`, `Writing a power, such as ${poly([[total, `${v}³`]])}, because there are three terms.`],
      wrong: [poly([[cs.reduce((s, c) => s + Math.abs(c), 0), v]]), poly([[total, `${v}³`]]), poly([[total + 1, v]]), poly([[-total, v]]), fmt(total)],
      verify: () => sameAt(expr, display, [{ [v]: 2 }, { [v]: 7 }]),
      params: { coefs: cs, total },
    }
  }
  if (d === 2) {
    const [v, w] = r.pick([['x', 'y'], ['a', 'b'], ['p', 'q'], ['m', 'n']] as const)
    const a = r.int(2, 9)
    const b = r.nz(-9, 9)
    const c = r.nz(-9, 9)
    const e = r.nz(-9, 9)
    need(a + c !== 0 && b + e !== 0)
    const expr = poly([[a, v], [b, w], [c, v], [e, w]])
    const terms: [number, string][] = [[a + c, v], [b + e, w]]
    const display = poly(terms)
    return {
      prompt: `Simplify ${expr}`,
      ...text(display, polyAccept(terms)),
      steps: [`Collect the ${v} terms: ${poly([[a, v], [c, v]])} = ${poly([[a + c, v]])}`, `Collect the ${w} terms: ${poly([[b, w], [e, w]])} = ${poly([[b + e, w]])}`, `Answer: ${display}`],
      why: `Only like terms can be combined: ${v} terms with ${v} terms and ${w} terms with ${w} terms. The sign in front of a term belongs to that term.`,
      mistakes: [`Combining unlike terms into one, such as ${poly([[a + b + c + e || 1, v + w]])}.`, `Attaching a sign to the wrong term gives ${poly([[a - c, v], [b - e, w]])}.`],
      wrong: [poly([[a + b + c + e || 1, v + w]]), poly([[a - c, v], [b - e, w]]), poly([[a + c, v], [e - b, w]]), poly([[a + c, v], [b + e + 1, w]]), poly([[a + b, v], [c + e, w]])],
      verify: () => sameAt(expr, display, [{ [v]: 2, [w]: 3 }, { [v]: 5, [w]: -7 }, { [v]: 1, [w]: 0 }]),
      params: { result: [a + c, b + e] },
    }
  }
  const a = r.int(1, 5)
  const b = r.int(1, 9)
  const c = r.int(1, 5)
  const e = r.int(1, 9)
  if (r.bool()) {
    const terms: [number, string][] = [[2 * (a + c), 'x'], [2 * (b - e), '']]
    need(b !== e)
    const display = poly(terms)
    const L = lin(a, 'x', b)
    const W = lin(c, 'x', -e)
    return {
      prompt: `A rectangle has length (${L}) cm and width (${W}) cm. Write an expression, in its simplest form, for the perimeter of the rectangle in cm.`,
      ...text(display, polyAccept(terms)),
      steps: [`Perimeter = 2 × length + 2 × width = 2(${L}) + 2(${W})`, `Expand: ${poly([[2 * a, 'x'], [2 * b, ''], [2 * c, 'x'], [-2 * e, '']])}`, `Collect like terms: ${display}`],
      why: 'The perimeter is the total distance round the shape: two lengths and two widths. Like terms are then collected.',
      mistakes: [`Adding only one length and one width gives ${poly([[a + c, 'x'], [b - e, '']])}.`, `Multiplying the sides to get an area instead of adding for a perimeter.`],
      wrong: [poly([[a + c, 'x'], [b - e, '']]), poly([[2 * (a + c), 'x'], [2 * (b + e), '']]), poly([[2 * (a + c), 'x'], [b - e, '']]), poly([[2 * (a + c) + 2 * (b - e), 'x']])],
      verify: () => sameAt(`2(${L}) + 2(${W})`, display, XS),
      params: { result: [2 * (a + c), 2 * (b - e)] },
    }
  }
  const g = r.int(1, 4)
  const h = r.nz(-9, 9)
  const terms: [number, string][] = [[a + c + g, 'x'], [b - e + h, '']]
  need(b - e + h !== 0)
  const sides = [lin(a, 'x', b), lin(c, 'x', -e), lin(g, 'x', h)]
  const display = poly(terms)
  return {
    prompt: `The sides of a triangle are (${sides[0]}) cm, (${sides[1]}) cm and (${sides[2]}) cm long. Write an expression, in its simplest form, for the perimeter of the triangle in cm.`,
    ...text(display, polyAccept(terms)),
    steps: [`Perimeter = ${sides.map((s) => `(${s})`).join(' + ')}`, `Collect the x terms: ${poly([[a, 'x'], [c, 'x'], [g, 'x']])} = ${poly([[a + c + g, 'x']])}`, `Collect the numbers: ${poly([[b, ''], [-e, ''], [h, '']])} = ${fmt(b - e + h)}`, `Answer: ${display}`],
    why: 'The perimeter is the sum of the three sides. The x terms and the number terms are collected separately.',
    mistakes: [`Ignoring the minus signs when collecting the numbers gives ${poly([[a + c + g, 'x'], [b + e + Math.abs(h), '']])}.`, `Combining x terms and numbers into a single term, ${poly([[a + c + g + b - e + h || 1, 'x']])}.`],
    wrong: [poly([[a + c + g, 'x'], [b + e + Math.abs(h), '']]), poly([[a + c + g + b - e + h || 1, 'x']]), poly([[a + c + g, 'x'], [-(b - e + h), '']]), poly([[a + c + g + 1, 'x'], [b - e + h, '']])],
    verify: () => sameAt(sides.map((s) => `(${s})`).join(' + '), display, XS),
    params: { result: [a + c + g, b - e + h] },
  }
}

/* ---------- substitution ---------- */

const substitution: Gen = (r, d) => {
  if (d === 1) {
    const v = letter(r)
    const a = r.int(2, 9)
    const b = r.nz(-12, 12)
    const k = r.int(2, 9)
    const form = r.int(0, 2)
    const expr = form === 0 ? lin(a, v, b) : form === 1 ? `${a}(${lin(1, v, b)})` : poly([[1, `${v}²`], [b, '']])
    const value = form === 0 ? a * k + b : form === 1 ? a * (k + b) : k * k + b
    const steps =
      form === 0
        ? [`Replace ${v} with ${k}: ${a} × ${k} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`, `${a} × ${k} = ${a * k}`, `${a * k} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(value)}`]
        : form === 1
          ? [`Replace ${v} with ${k}: ${a} × (${k} ${b < 0 ? '−' : '+'} ${Math.abs(b)})`, `Brackets first: ${k} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(k + b)}`, `${a} × ${br(k + b)} = ${fmt(value)}`]
          : [`Replace ${v} with ${k}: ${k}² ${b < 0 ? '−' : '+'} ${Math.abs(b)}`, `${k}² = ${k * k}`, `${k * k} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(value)}`]
    const slip = form === 0 ? Number(`${a}${k}`) + b : form === 1 ? a * k + b : 2 * k + b
    return {
      prompt: `Work out the value of ${expr} when ${v} = ${k}`,
      ...exact(value),
      steps,
      why: `Substituting means replacing the letter with its value. A number written next to a letter or bracket means multiply.`,
      mistakes: [form === 0 ? `Reading ${a}${v} as the two-digit number ${a}${k} gives ${fmt(slip)}.` : form === 1 ? `Multiplying only the first term in the bracket gives ${fmt(slip)}.` : `Doubling instead of squaring gives ${fmt(slip)}.`, 'Adding the number to the letter value when it should be multiplied.'],
      wrong: [slip, a + k + b, value + a, -value].map((w) => fmt(w)),
      verify: () => Fr.eq(evalAt(expr, { [v]: k }), Fr.of(value)),
      params: { expr, values: { [v]: k }, value },
    }
  }
  if (d === 2) {
    const a = r.int(2, 6)
    const b = r.nz(-6, 6)
    const x = r.nz(-6, 6)
    const y = r.nz(-6, 6)
    need(x < 0 || y < 0)
    need(Math.abs(b) > 1 && x !== y)
    const form = r.bool()
    const expr = form ? poly([[a, 'x²'], [b, 'y']]) : `${a}(x − y)²`
    const value = form ? a * x * x + b * y : a * (x - y) ** 2
    const steps = form
      ? [`Replace the letters: ${a} × ${br(x)}² ${b < 0 ? '−' : '+'} ${Math.abs(b)} × ${br(y)}`, `${br(x)}² = ${x * x}, so ${a} × ${x * x} = ${a * x * x}`, `${Math.abs(b)} × ${br(y)} = ${fmt(Math.abs(b) * y)}`, `${a * x * x} ${b < 0 ? '−' : '+'} ${br(Math.abs(b) * y)} = ${fmt(value)}`]
      : [`Replace the letters: ${a} × (${fmt(x)} − ${br(y)})²`, `Brackets first: ${fmt(x)} − ${br(y)} = ${fmt(x - y)}`, `Square: ${br(x - y)}² = ${(x - y) ** 2}`, `${a} × ${(x - y) ** 2} = ${fmt(value)}`]
    const slip = form ? -a * x * x + b * y : a * (Math.abs(x) - Math.abs(y)) ** 2
    return {
      prompt: `Work out the value of ${expr} when x = ${fmt(x)} and y = ${fmt(y)}`,
      ...exact(value),
      steps,
      why: 'Put each negative value in brackets when substituting. Squaring a negative number gives a positive result, and powers are worked out before multiplying.',
      mistakes: [form ? `Treating ${br(x)}² as ${fmt(-x * x)} gives ${fmt(slip)}.` : `Dropping the negative signs inside the bracket gives ${fmt(slip)}.`, form ? `Multiplying by ${a} before squaring gives ${fmt((a * x) ** 2 + b * y)}.` : `Multiplying by ${a} before squaring gives ${fmt((a * (x - y)) ** 2)}.`],
      wrong: [slip, form ? (a * x) ** 2 + b * y : (a * (x - y)) ** 2, form ? a * x * x - b * y : a * (x + y) ** 2, form ? a * x * 2 + b * y : a * (x - y) * 2].map((w) => fmt(w)),
      verify: () => Fr.eq(evalAt(expr, { x, y }), Fr.of(value)),
      params: { expr, values: { x, y }, value },
    }
  }
  const k = r.int(0, 2)
  if (k === 0) {
    const u = r.int(2, 30)
    const a = r.nz(-6, 8)
    const t = r.int(2, 9)
    const value = u + a * t
    return {
      prompt: `Use the formula v = u + at to work out the value of v when u = ${u}, a = ${fmt(a)} and t = ${t}`,
      ...exact(value, { pre: 'v = ' }),
      steps: [`Substitute: v = ${u} + ${br(a)} × ${t}`, `Multiply first: ${br(a)} × ${t} = ${fmt(a * t)}`, `v = ${u} + ${br(a * t)} = ${fmt(value)}`],
      why: 'In the formula, "at" means a multiplied by t. The multiplication is done before the addition.',
      mistakes: [`Adding before multiplying, (${u} + ${br(a)}) × ${t}, gives ${fmt((u + a) * t)}.`, `Adding a and t instead of multiplying them gives ${fmt(u + a + t)}.`],
      wrong: [(u + a) * t, u + a + t, u - a * t, value + t].map((w) => `v = ${fmt(w)}`),
      verify: () => Fr.eq(evalAt('u + at', { u, a, t }), Fr.of(value)),
      params: { expr: 'u + at', values: { u, a, t }, value },
    }
  }
  if (k === 1) {
    const u = r.int(0, 12)
    const a = r.nz(-4, 6) * 2
    const t = r.int(2, 8)
    const value = u * t + (a * t * t) / 2
    return {
      prompt: `Use the formula s = ut + ½at² to work out the value of s when u = ${u}, a = ${fmt(a)} and t = ${t}`,
      ...exact(value, { pre: 's = ' }),
      steps: [`Substitute: s = ${u} × ${t} + ½ × ${br(a)} × ${t}²`, `${u} × ${t} = ${u * t}`, `${t}² = ${t * t}, so ½ × ${br(a)} × ${t * t} = ${fmt((a * t * t) / 2)}`, `s = ${u * t} + ${br((a * t * t) / 2)} = ${fmt(value)}`],
      why: 'Only t is squared in at², not a. The power is worked out first, then the multiplications, then the addition.',
      mistakes: [`Squaring a × t together gives ${fmt(u * t + (a * t) ** 2 / 2)}.`, `Forgetting the ½ gives ${fmt(u * t + a * t * t)}.`],
      wrong: [u * t + (a * t) ** 2 / 2, u * t + a * t * t, u * t + a * t, ((u * t + a * t * t) / 2)].map((w) => `s = ${fmt(w)}`),
      verify: () => Fr.eq(evalAt('ut + at² ÷ 2', { u, a, t }), Fr.of(value)),
      params: { expr: 'ut + at² ÷ 2', values: { u, a, t }, value },
    }
  }
  const C = r.int(-8, 20) * 5
  const value = (9 * C) / 5 + 32
  return {
    prompt: `The formula F = 9C/5 + 32 converts a temperature in degrees Celsius (C) to degrees Fahrenheit (F). Work out the value of F when C = ${fmt(C)}`,
    ...exact(value, { pre: 'F = ' }),
    steps: [`Substitute: F = 9 × ${br(C)} ÷ 5 + 32`, `9 × ${br(C)} = ${fmt(9 * C)}`, `${fmt(9 * C)} ÷ 5 = ${fmt((9 * C) / 5)}`, `F = ${fmt((9 * C) / 5)} + 32 = ${fmt(value)}`],
    why: '9C means 9 multiplied by C. The multiplication and division are done before 32 is added.',
    mistakes: [`Adding 32 before dividing by 5 gives ${fmt((9 * C + 32) / 5, 1)}.`, `Using 5C/9 instead of 9C/5 gives ${fmt((5 * C) / 9 + 32, 1)}.`],
    wrong: [(9 * C + 32) / 5, (5 * C) / 9 + 32, (9 * (C + 32)) / 5, value - 64].map((w) => `F = ${fmt(w, 1)}`),
    verify: () => Fr.eq(evalAt('9C ÷ 5 + 32', { C }), Fr.of(value)),
    params: { expr: '9C ÷ 5 + 32', values: { C }, value },
  }
}

/* ---------- expanding brackets ---------- */

const expanding: Gen = (r, d) => {
  if (d === 1) {
    const k = r.int(2, 9)
    const a = r.int(1, 6)
    const b = r.nz(-9, 9)
    const withX = r.bool()
    const expr = withX ? `${k}x(${lin(a, 'x', b)})` : `${k}(${lin(a, 'x', b)})`
    const terms: [number, string][] = withX ? [[k * a, 'x²'], [k * b, 'x']] : [[k * a, 'x'], [k * b, '']]
    const display = poly(terms)
    const outside = withX ? `${k}x` : `${k}`
    return {
      prompt: `Expand ${expr}`,
      ...text(display, polyAccept(terms)),
      steps: [`Multiply ${outside} by the first term: ${outside} × ${poly([[a, 'x']])} = ${poly([terms[0]])}`, `Multiply ${outside} by the second term: ${outside} × ${br(b)} = ${poly([terms[1]])}`, `Answer: ${display}`],
      why: 'The term outside multiplies every term inside the bracket, not just the first one.',
      mistakes: [`Multiplying only the first term gives ${poly([terms[0], [b, withX ? 'x' : '']])}.`, withX ? `Writing x × x as 2x instead of x².` : `Adding ${k} to the number instead of multiplying.`],
      wrong: [poly([terms[0], [b, withX ? '' : '']]), poly([terms[0], [-k * b, terms[1][1]]]), poly([[k + a, terms[0][1]], [k * b, terms[1][1]]]), withX ? poly([[k * a, 'x'], [k * b, 'x']]) : poly([[k * a, 'x'], [k + b, '']])],
      verify: () => sameAt(expr, display, XS),
      params: { coefs: terms.map((t) => t[0]) },
    }
  }
  if (d === 2) {
    const p = r.nz(-9, 9)
    const q = r.nz(-9, 9)
    need(p + q !== 0)
    const expr = `(${lin(1, 'x', p)})(${lin(1, 'x', q)})`
    const terms: [number, string][] = [[1, 'x²'], [p + q, 'x'], [p * q, '']]
    const display = poly(terms)
    return {
      prompt: `Expand and simplify ${expr}`,
      ...text(display, polyAccept(terms)),
      steps: [`Multiply each term in the first bracket by each term in the second: ${poly([[1, 'x²'], [q, 'x'], [p, 'x'], [p * q, '']])}`, `Collect the x terms: ${poly([[q, 'x'], [p, 'x']])} = ${poly([[p + q, 'x']])}`, `Answer: ${display}`],
      why: 'Each term in the first bracket multiplies each term in the second, giving four products. The two x terms are like terms and combine.',
      mistakes: [`Multiplying only the first terms and the last terms gives ${poly([[1, 'x²'], [p * q, '']])}.`, `Adding the numbers instead of multiplying them for the last term gives ${poly([[1, 'x²'], [p + q, 'x'], [p + q, '']])}.`],
      wrong: [poly([[1, 'x²'], [p * q, '']]), poly([[1, 'x²'], [p + q, 'x'], [p + q, '']]), poly([[1, 'x²'], [p + q, 'x'], [-p * q, '']]), poly([[1, 'x²'], [p * q, 'x'], [p + q, '']]), poly([[2, 'x'], [p + q, '']])],
      verify: () => sameAt(expr, display, XS),
      params: { coefs: [1, p + q, p * q] },
    }
  }
  if (r.bool()) {
    const a = r.int(2, 5)
    const c = r.int(1, 4)
    const b = r.nz(-7, 7)
    const e = r.nz(-7, 7)
    need(a * e + b * c !== 0)
    const expr = `(${lin(a, 'x', b)})(${lin(c, 'x', e)})`
    const terms: [number, string][] = [[a * c, 'x²'], [a * e + b * c, 'x'], [b * e, '']]
    const display = poly(terms)
    return {
      prompt: `Expand and simplify ${expr}`,
      ...text(display, polyAccept(terms)),
      steps: [`Four products: ${poly([[a * c, 'x²'], [a * e, 'x'], [b * c, 'x'], [b * e, '']])}`, `Collect the x terms: ${poly([[a * e, 'x'], [b * c, 'x']])} = ${poly([[a * e + b * c, 'x']])}`, `Answer: ${display}`],
      why: 'Each term in the first bracket multiplies each term in the second. The coefficients multiply as well as the letters.',
      mistakes: [`Missing the two middle products gives ${poly([[a * c, 'x²'], [b * e, '']])}.`, `Adding the x coefficients for the first term gives ${poly([[a + c, 'x²'], [a * e + b * c, 'x'], [b * e, '']])}.`],
      wrong: [poly([[a * c, 'x²'], [b * e, '']]), poly([[a + c, 'x²'], [a * e + b * c, 'x'], [b * e, '']]), poly([[a * c, 'x²'], [a * e - b * c, 'x'], [b * e, '']]), poly([[a * c, 'x²'], [a * e + b * c, 'x'], [-b * e, '']]), poly([[a * c, 'x²'], [b + e, 'x'], [b * e, '']])],
      verify: () => sameAt(expr, display, XS),
      params: { coefs: [a * c, a * e + b * c, b * e] },
    }
  }
  const k = r.int(2, 6)
  const m = r.int(2, 6)
  const a = r.int(1, 5)
  const c = r.int(1, 5)
  const b = r.nz(-6, 6)
  const e = r.nz(-6, 6)
  need(k * a - m * c !== 0 && k * b - m * e !== 0)
  const expr = `${k}(${lin(a, 'x', b)}) − ${m}(${lin(c, 'x', e)})`
  const terms: [number, string][] = [[k * a - m * c, 'x'], [k * b - m * e, '']]
  const display = poly(terms)
  return {
    prompt: `Expand and simplify ${expr}`,
    ...text(display, polyAccept(terms)),
    steps: [`Expand the first bracket: ${poly([[k * a, 'x'], [k * b, '']])}`, `Expand the second bracket, multiplying by −${m}: ${poly([[-m * c, 'x'], [-m * e, '']])}`, `Collect like terms: ${poly([[k * a, 'x'], [-m * c, 'x']])} = ${poly([[k * a - m * c, 'x']])} and ${poly([[k * b, ''], [-m * e, '']])} = ${fmt(k * b - m * e)}`, `Answer: ${display}`],
    why: `The minus sign in front of the second bracket belongs to the ${m}, so every term in that bracket is multiplied by −${m}.`,
    mistakes: [`Applying the minus sign to the first term only gives ${poly([[k * a - m * c, 'x'], [k * b + m * e, '']])}.`, `Adding the second bracket instead of subtracting gives ${poly([[k * a + m * c, 'x'], [k * b + m * e, '']])}.`],
    wrong: [poly([[k * a - m * c, 'x'], [k * b + m * e, '']]), poly([[k * a + m * c, 'x'], [k * b + m * e, '']]), poly([[k * a - m * c, 'x'], [k * b - e, '']]), poly([[k * a - c, 'x'], [k * b - m * e, '']])],
    verify: () => sameAt(expr, display, XS),
    params: { coefs: [k * a - m * c, k * b - m * e] },
  }
}

/* ---------- factorising ---------- */

const factorising: Gen = (r, d) => {
  if (d === 1) {
    const k = r.int(2, 9)
    const a = r.int(1, 7)
    const b = r.nz(-9, 9)
    need(Fr.gcd(a, b) === 1)
    const expr = lin(k * a, 'x', k * b)
    const inner: [number, string][] = [[a, 'x'], [b, '']]
    const display = `${k}(${poly(inner)})`
    const f = [2, 3].find((p) => k % p === 0 && k !== p)
    return {
      prompt: `Factorise fully ${expr}`,
      ...text(display, polyAccept(inner, `${k}(`, ')')),
      steps: [`The highest common factor of ${k * a} and ${Math.abs(k * b)} is ${k}`, `${poly([[k * a, 'x']])} = ${k} × ${poly([[a, 'x']])} and ${fmt(k * b)} = ${k} × ${br(b)}`, `Answer: ${display}`],
      why: 'Factorising reverses expanding: the highest common factor of the terms goes outside the bracket and what is left of each term goes inside.',
      mistakes: [f ? `Taking out a common factor that is not the highest gives ${f}(${lin((k / f) * a, 'x', (k / f) * b)}), which is not fully factorised.` : `Dividing only the first term by ${k} gives ${k}(${lin(a, 'x', k * b)}).`, `Putting x outside the bracket as well, when the number term has no x.`],
      wrong: [f ? `${f}(${lin((k / f) * a, 'x', (k / f) * b)})` : `${k}(${lin(a + 1, 'x', b)})`, `${k}(${lin(a, 'x', k * b)})`, `${k}x(${lin(a, '', b)})`, `${k}(${lin(a, 'x', -b)})`],
      verify: () => sameAt(expr, display, XS) && Fr.gcd(a, b) === 1,
      params: { factor: k, inner: [a, b] },
    }
  }
  if (d === 2) {
    const p = r.nz(-9, 9)
    const q = r.nz(-9, 9)
    need(p !== q && p + q !== 0)
    const expr = poly([[1, 'x²'], [p + q, 'x'], [p * q, '']])
    const f1 = `(${lin(1, 'x', p)})`
    const f2 = `(${lin(1, 'x', q)})`
    const display = f1 + f2
    return {
      prompt: `Factorise ${expr}`,
      ...text(display, [f2 + f1]),
      steps: [`Find two numbers that multiply to ${fmt(p * q)} and add to ${fmt(p + q)}`, `${br(p)} × ${br(q)} = ${fmt(p * q)} and ${fmt(p)} + ${br(q)} = ${fmt(p + q)}`, `Answer: ${display}`],
      why: 'Expanding (x + p)(x + q) gives x² + (p + q)x + pq, so the two numbers must add to the x coefficient and multiply to the constant.',
      mistakes: [`Getting the signs the wrong way round gives (${lin(1, 'x', -p)})(${lin(1, 'x', -q)}).`, `Choosing numbers that multiply correctly but do not add to ${fmt(p + q)}, such as (${lin(1, 'x', p * q)})(${lin(1, 'x', 1)}).`],
      wrong: [`(${lin(1, 'x', -p)})(${lin(1, 'x', -q)})`, `(${lin(1, 'x', p * q)})(${lin(1, 'x', 1)})`, `(${lin(1, 'x', -p)})(${lin(1, 'x', q)})`, `(${lin(1, 'x', p)})(${lin(1, 'x', -q)})`, `x(${lin(1, 'x', p + q)})`],
      verify: () => sameAt(expr, display, XS),
      params: { roots: [-p, -q] },
    }
  }
  const k = r.int(0, 2)
  if (k === 0 || k === 1) {
    const a = k === 0 ? 1 : r.int(2, 5)
    const c = r.int(2, 12)
    need(Fr.gcd(a, c) === 1)
    const expr = poly([[a * a, 'x²'], [-c * c, '']])
    const f1 = `(${lin(a, 'x', c)})`
    const f2 = `(${lin(a, 'x', -c)})`
    return {
      prompt: `Factorise ${expr}`,
      ...text(f1 + f2, [f2 + f1]),
      steps: [`Both terms are squares: ${poly([[a * a, 'x²']])} = (${poly([[a, 'x']])})² and ${c * c} = ${c}²`, `A difference of two squares factorises as (first + second)(first − second)`, `Answer: ${f1}${f2}`],
      why: 'Expanding (A + B)(A − B) gives A² − B² because the two middle terms cancel, so any difference of two squares factorises this way.',
      mistakes: [`Writing ${f2}², which expands to give a middle term.`, `Not square-rooting the number gives (${lin(a, 'x', c * c)})(${lin(a, 'x', -c * c)}).`],
      wrong: [`${f2}²`, `(${lin(a, 'x', c * c)})(${lin(a, 'x', -c * c)})`, `${f1}²`, `x(${lin(a * a, 'x', -c * c)})`, `(${lin(a * a, 'x', c)})(${lin(1, 'x', -c)})`],
      verify: () => sameAt(expr, f1 + f2, XS),
      params: { roots: [c / a, -c / a] },
    }
  }
  const g = r.int(2, 6)
  const a = r.int(1, 5)
  const b = r.nz(-7, 7)
  need(Fr.gcd(a, b) === 1)
  const expr = poly([[g * a, 'x²'], [g * b, 'x']])
  const inner: [number, string][] = [[a, 'x'], [b, '']]
  const display = `${g}x(${poly(inner)})`
  return {
    prompt: `Factorise fully ${expr}`,
    ...text(display, polyAccept(inner, `${g}x(`, ')')),
    steps: [`The highest common factor of the numbers ${g * a} and ${Math.abs(g * b)} is ${g}`, `Both terms also contain x, so the highest common factor is ${g}x`, `${poly([[g * a, 'x²']])} = ${g}x × ${poly([[a, 'x']])} and ${poly([[g * b, 'x']])} = ${g}x × ${br(b)}`, `Answer: ${display}`],
    why: 'To factorise fully, take out everything the terms share: the largest common number and the common letter.',
    mistakes: [`Taking out only the number gives ${g}(${poly([[a, 'x²'], [b, 'x']])}), which is not fully factorised.`, `Taking out only x gives x(${lin(g * a, 'x', g * b)}), which is not fully factorised.`],
    wrong: [`${g}(${poly([[a, 'x²'], [b, 'x']])})`, `x(${lin(g * a, 'x', g * b)})`, `${g}x(${lin(a, 'x', g * b)})`, `${g}x(${lin(a, 'x', -b)})`],
    verify: () => sameAt(expr, display, XS) && Fr.gcd(a, b) === 1,
    params: { roots: [0, -b / a] },
  }
}

/* ---------- linear equations ---------- */

const linearEquations: Gen = (r, d) => {
  const xo: NumOpts = { pre: 'x = ' }
  const x = r.nz(-9, 12)
  if (d === 1) {
    const a = r.int(2, 9)
    const b = r.nz(-12, 12)
    if (r.bool()) {
      const c = a * x + b
      const eq = `${lin(a, 'x', b)} = ${fmt(c)}`
      return {
        prompt: `Solve ${eq}`,
        ...exact(x, xo),
        steps: [`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} ${b > 0 ? 'from' : 'to'} both sides: ${a}x = ${fmt(c - b)}`, `Divide both sides by ${a}: x = ${fmt(x)}`],
        why: 'Doing the same thing to both sides keeps the equation balanced. Undo the operations in reverse order: first the addition or subtraction, then the multiplication.',
        mistakes: [`${b > 0 ? 'Adding' : 'Subtracting'} ${Math.abs(b)} instead of ${b > 0 ? 'subtracting' : 'adding'} gives x = ${fmt((c + b) / a, 2)}.`, `Dividing ${fmt(c)} by ${a} before dealing with the ${fmt(b)}.`],
        wrong: [(c + b) / a, c - b, c / a - b, -x].map((w) => `x = ${fmt(w, 2)}`),
        verify: () => Fr.eq(evalAt(lin(a, 'x', b), { x }), Fr.of(c)),
        params: { lhs: lin(a, 'x', b), rhs: fmt(c), x },
      }
    }
    const x2 = a * r.nz(-6, 8)
    const c = x2 / a + b
    return {
      prompt: `Solve x/${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(c)}`,
      ...exact(x2, xo),
      steps: [`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} ${b > 0 ? 'from' : 'to'} both sides: x/${a} = ${fmt(c - b)}`, `Multiply both sides by ${a}: x = ${fmt(x2)}`],
      why: 'x/' + a + ' means x divided by ' + a + '. Undo the addition or subtraction first, then undo the division by multiplying.',
      mistakes: [`Dividing by ${a} instead of multiplying gives x = ${fmt((c - b) / a, 2)}.`, `Multiplying by ${a} before dealing with the ${fmt(b)} without multiplying every term gives x = ${fmt(c * a - b)}.`],
      wrong: [(c - b) / a, c * a - b, (c + b) * a, -x2].map((w) => `x = ${fmt(w, 2)}`),
      verify: () => Fr.eq(evalAt(`x ÷ ${a} + ${br(b)}`, { x: x2 }), Fr.of(c)),
      params: { lhs: `x ÷ ${a} + ${br(b)}`, rhs: fmt(c), x: x2 },
    }
  }
  if (d === 2) {
    const c = r.int(1, 6)
    const a = c + r.int(1, 6)
    const b = r.nz(-12, 12)
    const e = (a - c) * x + b
    need(e !== 0 && e !== b)
    const lhs = lin(a, 'x', b)
    const rhs = lin(c, 'x', e)
    return {
      prompt: `Solve ${lhs} = ${rhs}`,
      ...exact(x, xo),
      steps: [`Subtract ${poly([[c, 'x']])} from both sides: ${lin(a - c, 'x', b)} = ${fmt(e)}`, `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} ${b > 0 ? 'from' : 'to'} both sides: ${poly([[a - c, 'x']])} = ${fmt(e - b)}`, `Divide both sides by ${a - c}: x = ${fmt(x)}`],
      why: 'Collect the x terms on one side and the numbers on the other by doing the same to both sides, then divide by the number of x.',
      mistakes: [`Adding the x terms instead of subtracting gives ${a + c}x = ${fmt(e - b)}, so x = ${fmt((e - b) / (a + c), 2)}.`, `Moving ${fmt(b)} across without changing what is done to it gives x = ${fmt((e + b) / (a - c), 2)}.`],
      wrong: [(e - b) / (a + c), (e + b) / (a - c), e - b, -x].map((w) => `x = ${fmt(w, 2)}`),
      verify: () => Fr.eq(evalAt(lhs, { x }), evalAt(rhs, { x })),
      params: { lhs, rhs, x },
    }
  }
  const k = r.int(0, 2)
  if (k === 0) {
    const a = r.int(2, 6)
    const b = r.int(1, 4)
    const c = r.nz(-6, 6)
    const e = r.int(2, 6)
    need(a * b !== e && (a * (b * x + c)) % e === 0)
    const f = (a * (b * x + c)) / e - x
    need(f !== 0 && Math.abs(f) <= 20)
    const lhs = `${a}(${lin(b, 'x', c)})`
    const rhs = `${e}(${lin(1, 'x', f)})`
    return {
      prompt: `Solve ${lhs} = ${rhs}`,
      ...exact(x, xo),
      steps: [`Expand both sides: ${lin(a * b, 'x', a * c)} = ${lin(e, 'x', e * f)}`, `Subtract ${poly([[e, 'x']])} from both sides: ${lin(a * b - e, 'x', a * c)} = ${fmt(e * f)}`, `${a * c > 0 ? 'Subtract' : 'Add'} ${Math.abs(a * c)}: ${poly([[a * b - e, 'x']])} = ${fmt(e * f - a * c)}`, `Divide by ${fmt(a * b - e)}: x = ${fmt(x)}`],
      why: 'Expanding the brackets turns the equation into one with x terms and numbers on each side, which is then solved by collecting like terms.',
      mistakes: [`Multiplying only the first term in each bracket gives ${lin(a * b, 'x', c)} = ${lin(e, 'x', f)}, so x = ${fmt((f - c) / (a * b - e), 2)}.`, 'Subtracting the x terms on one side but adding them on the other.'],
      wrong: [(f - c) / (a * b - e), (e * f + a * c) / (a * b - e), (e * f - a * c) / (a * b + e), -x].map((w) => `x = ${fmt(w, 2)}`),
      verify: () => Fr.eq(evalAt(lhs, { x }), evalAt(rhs, { x })),
      params: { lhs, rhs, x },
    }
  }
  if (k === 1) {
    const a = r.int(2, 5)
    const c = r.int(2, 6)
    const e = r.nz(-6, 9)
    const b = c * e - a * x
    need(b !== 0)
    return {
      prompt: `Solve (${lin(a, 'x', b)})/${c} = ${fmt(e)}`,
      ...exact(x, xo),
      steps: [`Multiply both sides by ${c}: ${lin(a, 'x', b)} = ${fmt(c * e)}`, `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)}: ${a}x = ${fmt(c * e - b)}`, `Divide by ${a}: x = ${fmt(x)}`],
      why: 'The whole of the top is divided by ' + c + ', so multiplying both sides by ' + c + ' clears the fraction first.',
      mistakes: [`Dealing with the ${fmt(b)} before clearing the fraction gives x = ${fmt((c * (e - b)) / a, 2)}.`, `Dividing by ${c} instead of multiplying gives x = ${fmt((e / c - b) / a, 2)}.`],
      wrong: [(c * (e - b)) / a, (e / c - b) / a, (c * e + b) / a, -x].map((w) => `x = ${fmt(w, 2)}`),
      verify: () => Fr.eq(evalAt(`(${lin(a, 'x', b)}) ÷ ${c}`, { x }), Fr.of(e)),
      params: { lhs: `(${lin(a, 'x', b)}) ÷ ${c}`, rhs: fmt(e), x },
    }
  }
  const c = r.int(1, 4)
  const a = c + r.int(1, 5)
  const b = r.int(1, 15)
  const n = r.int(2, 15)
  const e = (a - c) * n - b
  need(e > 0)
  const name = r.pick(['Asha', 'Tom', 'Leila', 'Dev', 'Rosa', 'Ben'])
  return {
    prompt: `${name} thinks of a number. Multiplying the number by ${a} and then subtracting ${b} gives the same result as multiplying the number by ${c === 1 ? '1' : c} and then adding ${e}. Work out ${name}'s number.`,
    ...exact(n),
    steps: [`Let the number be x: ${lin(a, 'x', -b)} = ${lin(c, 'x', e)}`, `Subtract ${poly([[c, 'x']])} from both sides: ${lin(a - c, 'x', -b)} = ${e}`, `Add ${b} to both sides: ${poly([[a - c, 'x']])} = ${e + b}`, `Divide by ${a - c}: x = ${n}`],
    why: 'Writing the description as an equation with x for the unknown number turns the puzzle into a linear equation with x on both sides.',
    mistakes: [`Subtracting ${b} from ${e} instead of adding gives ${fmt((e - b) / (a - c), 2)}.`, `Adding the x terms together gives ${fmt((e + b) / (a + c), 2)}.`],
    wrong: [(e - b) / (a - c), (e + b) / (a + c), e + b, n + 1].map((w) => fmt(w, 2)),
    verify: () => a * n - b === c * n + e,
    params: { lhs: lin(a, 'x', -b), rhs: lin(c, 'x', e), x: n },
  }
}

/* ---------- linear inequalities ---------- */

type Op = '<' | '>' | '≤' | '≥'
const FLIP: Record<Op, Op> = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }
const holds = (l: number, op: Op, rr: number): boolean => (op === '<' ? l < rr : op === '>' ? l > rr : op === '≤' ? l <= rr : l >= rr)
const OPS: Op[] = ['<', '>', '≤', '≥']
const halves = Array.from({ length: 241 }, (_, i) => -60 + i / 2)
const ineqAns = (op: Op, bound: number) => text(`x ${op} ${fmt(bound)}`, [`${fmt(bound)} ${FLIP[op]} x`])

const linearInequalities: Gen = (r, d) => {
  const op = r.pick(OPS)
  const x = r.nz(-9, 12)
  if (d === 1) {
    const a = r.int(2, 9)
    const b = r.nz(-12, 12)
    const c = a * x + b
    return {
      prompt: `Solve ${lin(a, 'x', b)} ${op} ${fmt(c)}`,
      ...ineqAns(op, x),
      steps: [`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} ${b > 0 ? 'from' : 'to'} both sides: ${a}x ${op} ${fmt(c - b)}`, `Divide both sides by ${a}: x ${op} ${fmt(x)}`],
      why: 'An inequality is solved like an equation. Adding, subtracting, or dividing by a positive number keeps the inequality sign the same way round.',
      mistakes: [`Replacing the inequality sign with an equals sign gives x = ${fmt(x)}, which is only the boundary.`, `Turning the sign round for no reason gives x ${FLIP[op]} ${fmt(x)}.`],
      wrong: [`x = ${fmt(x)}`, `x ${FLIP[op]} ${fmt(x)}`, `x ${op} ${fmt((c + b) / a, 2)}`, `x ${op} ${fmt(c - b)}`],
      verify: () => halves.every((t) => holds(a * t + b, op, c) === holds(t, op, x)),
      params: { bound: x, op },
    }
  }
  if (d === 2) {
    if (r.bool()) {
      const a = r.int(2, 7)
      const b = r.int(1, 15)
      const c = b - a * x
      const out = FLIP[op]
      return {
        prompt: `Solve ${b} − ${a}x ${op} ${fmt(c)}`,
        ...ineqAns(out, x),
        steps: [`Subtract ${b} from both sides: −${a}x ${op} ${fmt(c - b)}`, `Divide both sides by −${a} and reverse the inequality sign: x ${out} ${fmt(x)}`],
        why: 'Dividing or multiplying an inequality by a negative number reverses the order of the two sides, so the sign must be turned round.',
        mistakes: [`Not reversing the sign when dividing by −${a} gives x ${op} ${fmt(x)}.`, `Losing the negative gives x ${op} ${fmt(-x)}.`],
        wrong: [`x ${op} ${fmt(x)}`, `x ${op} ${fmt(-x)}`, `x ${out} ${fmt(-x)}`, `x = ${fmt(x)}`],
        verify: () => halves.every((t) => holds(b - a * t, op, c) === holds(t, out, x)),
        params: { bound: x, op: out },
      }
    }
    const c = r.int(1, 6)
    const a = c + r.int(1, 6)
    const b = r.nz(-12, 12)
    const e = (a - c) * x + b
    return {
      prompt: `Solve ${lin(a, 'x', b)} ${op} ${lin(c, 'x', e)}`,
      ...ineqAns(op, x),
      steps: [`Subtract ${poly([[c, 'x']])} from both sides: ${lin(a - c, 'x', b)} ${op} ${fmt(e)}`, `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)}: ${poly([[a - c, 'x']])} ${op} ${fmt(e - b)}`, `Divide by ${a - c}: x ${op} ${fmt(x)}`],
      why: 'Collect the x terms on the side that keeps the coefficient positive, so the sign never needs reversing.',
      mistakes: [`Adding the x terms instead of subtracting gives x ${op} ${fmt((e - b) / (a + c), 2)}.`, `Turning the sign round when no negative division happened gives x ${FLIP[op]} ${fmt(x)}.`],
      wrong: [`x ${op} ${fmt((e - b) / (a + c), 2)}`, `x ${FLIP[op]} ${fmt(x)}`, `x ${op} ${fmt((e + b) / (a - c), 2)}`, `x = ${fmt(x)}`],
      verify: () => halves.every((t) => holds(a * t + b, op, c * t + e) === holds(t, op, x)),
      params: { bound: x, op },
    }
  }
  const a = r.int(2, 7)
  const b = r.nz(-9, 9)
  const ints = Array.from({ length: 401 }, (_, i) => i - 200)
  if (r.bool()) {
    const c = a * x + b + r.int(0, a - 1)
    const upper = op === '<' || op === '≤'
    const ok = ints.filter((n) => holds(a * n + b, op, c))
    const bound = (c - b) / a
    const value = upper ? (op === '<' ? Math.ceil(bound) - 1 : Math.floor(bound)) : op === '>' ? Math.floor(bound) + 1 : Math.ceil(bound)
    return {
      prompt: `Find the ${upper ? 'largest' : 'smallest'} integer n that satisfies ${lin(a, 'n', b)} ${op} ${fmt(c)}`,
      ...exact(value),
      steps: [`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)}: ${a}n ${op} ${fmt(c - b)}`, `Divide by ${a}: n ${op} ${fmt(bound, 3)}`, `The ${upper ? 'largest' : 'smallest'} integer for which this is true is ${fmt(value)}`],
      why: 'Solve the inequality first, then pick the whole number at the edge of the solution. A strict inequality (< or >) does not include the boundary itself.',
      mistakes: [Number.isInteger(bound) ? `Including the boundary ${fmt(bound)} when the sign is strict, or leaving it out when it is not.` : `Rounding ${fmt(bound, 3)} the wrong way gives ${fmt(upper ? Math.ceil(bound) : Math.floor(bound))}.`, `Giving the boundary value instead of an integer.`],
      wrong: [value + 1, value - 1, Math.round((c + b) / a), value + 2].map((w) => fmt(w)),
      verify: () => (upper ? Math.max(...ok) : Math.min(...ok)) === value,
      params: { a, b, c, op, value },
    }
  }
  const lo = a * x + b - r.int(0, a - 1)
  const count = r.int(3, 8)
  const hi = a * (x + count) + b - r.int(0, a - 1)
  const ok = ints.filter((n) => lo < a * n + b && a * n + b <= hi)
  const first = Math.floor((lo - b) / a) + 1
  const last = Math.floor((hi - b) / a)
  return {
    prompt: `How many integers n satisfy ${fmt(lo)} < ${lin(a, 'n', b)} ≤ ${fmt(hi)}?`,
    ...exact(ok.length),
    steps: [`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} throughout: ${fmt(lo - b)} < ${a}n ≤ ${fmt(hi - b)}`, `Divide by ${a}: ${fmt((lo - b) / a, 3)} < n ≤ ${fmt((hi - b) / a, 3)}`, `The integers are ${fmt(first)} up to ${fmt(last)}`, `That is ${fmt(last)} − ${br(first)} + 1 = ${ok.length} integers`],
    why: 'The same operation is applied to all three parts of the inequality. The left end is not included (<) but the right end is (≤) when they are whole numbers.',
    mistakes: [`Subtracting the end values without adding 1 gives ${ok.length - 1}.`, `Including an end value that the < sign rules out gives ${ok.length + 1}.`],
    wrong: [ok.length - 1, ok.length + 1, ok.length + 2, last].map((w) => fmt(w)),
    verify: () => ok.length === last - first + 1 && ok[0] === first && ok[ok.length - 1] === last,
    params: { a, b, lo, hi, value: ok.length },
  }
}

/* ---------- linear sequences ---------- */

const linearSequences: Gen = (r, d) => {
  const diff = r.nz(-7, 9)
  const first = r.int(-10, 20)
  const termsOf = (count: number): number[] => {
    const out = [first]
    while (out.length < count) out.push(out[out.length - 1] + diff)
    return out
  }
  const c = first - diff
  const shown = termsOf(4)
  const seq = `${list(shown)}, ...`
  if (d === 1) {
    const which = r.pick([5, 8, 10])
    const value = first + (which - 1) * diff
    return {
      prompt: which === 5 ? `Here are the first four terms of a sequence: ${seq} Work out the next term.` : `Here are the first four terms of a sequence: ${seq} The sequence continues in the same way. Work out the ${which}th term.`,
      ...exact(value),
      steps: [`The terms ${diff > 0 ? 'go up' : 'go down'} by ${Math.abs(diff)} each time`, which === 5 ? `Next term = ${fmt(shown[3])} ${diff > 0 ? '+' : '−'} ${Math.abs(diff)} = ${fmt(value)}` : `From the 4th term to the ${which}th term is ${which - 4} more steps: ${fmt(shown[3])} ${diff > 0 ? '+' : '−'} ${which - 4} × ${Math.abs(diff)} = ${fmt(value)}`],
      why: 'A linear sequence changes by the same amount each time, so each new term is the previous one plus the common difference.',
      mistakes: [`Changing the terms the wrong way gives ${fmt(shown[3] - (which - 4) * diff)}.`, which === 5 ? `Adding the difference twice gives ${fmt(value + diff)}.` : `Multiplying the first term by ${which} gives ${fmt(first * which)}.`],
      wrong: [shown[3] - (which - 4) * diff, which === 5 ? value + diff : first * which, value - diff, diff * which].map((w) => fmt(w)),
      verify: () => termsOf(which)[which - 1] === value,
      params: { first, diff, which, value },
    }
  }
  if (d === 2) {
    const terms: [number, string][] = [[diff, 'n'], [c, '']]
    const display = poly(terms)
    return {
      prompt: `Here are the first four terms of a sequence: ${seq} Find an expression for the nth term.`,
      ...text(display, polyAccept(terms)),
      steps: [`The common difference is ${fmt(diff)}, so the nth term starts ${poly([[diff, 'n']])}`, `Compare with the first term: ${fmt(diff)} × 1 = ${fmt(diff)}, and ${fmt(first)} − ${br(diff)} = ${fmt(c)}`, `nth term = ${display}`],
      why: 'The common difference is the coefficient of n because each step in n changes the term by that amount. The constant is whatever is needed to make the first term correct.',
      mistakes: [`Using the first term as the constant gives ${poly([[diff, 'n'], [first, '']])}.`, `Writing "n ${diff > 0 ? '+' : '−'} ${Math.abs(diff)}", the term-to-term rule, instead of the nth term.`],
      wrong: [poly([[diff, 'n'], [first, '']]), poly([[1, 'n'], [diff, '']]), poly([[first, 'n'], [diff, '']]), poly([[diff, 'n'], [-c || 1, '']]), poly([[diff, 'n'], [c + 1, '']])],
      verify: () => [1, 2, 3, 4, 9].every((n) => Fr.eq(evalAt(display, { n }), Fr.of(termsOf(9)[n - 1]))),
      params: { first, diff },
    }
  }
  const nth = poly([[diff, 'n'], [c, '']])
  if (r.bool()) {
    const n = r.int(15, 60)
    const value = diff * n + c
    return {
      prompt: `Here are the first four terms of a sequence: ${seq} The number ${fmt(value)} is a term in this sequence. Work out its position in the sequence.`,
      ...exact(n),
      steps: [`The common difference is ${fmt(diff)}, so the nth term is ${nth}`, `Set the nth term equal to ${fmt(value)}: ${nth} = ${fmt(value)}`, `${poly([[diff, 'n']])} = ${fmt(value - c)}`, `n = ${fmt(value - c)} ÷ ${br(diff)} = ${n}`],
      why: 'The nth term formula links a position n to its term, so setting it equal to the term and solving gives the position.',
      mistakes: [`Dividing the term by the difference without using the nth term gives ${fmt(value / diff, 1)}.`, `Using the first term as the constant gives ${fmt((value - first) / diff, 1)}.`],
      wrong: [fmt(value / diff, 1), fmt((value - first) / diff, 1), fmt(n + 1), fmt(n - 2), fmt(n + 2)],
      verify: () => termsOf(n)[n - 1] === value,
      params: { first, diff, value, n },
    }
  }
  const limit = diff > 0 ? r.int(100, 400) : -r.int(50, 200)
  const all = termsOf(600)
  const n = all.findIndex((t) => (diff > 0 ? t > limit : t < limit)) + 1
  need(n > 5)
  const bound = (limit - c) / diff
  return {
    prompt: `The nth term of a sequence is ${nth}. Which term is the first to be ${diff > 0 ? 'greater' : 'less'} than ${fmt(limit)}? Give the value of n.`,
    ...exact(n, { pre: 'n = ' }),
    steps: [`Solve ${nth} ${diff > 0 ? '>' : '<'} ${fmt(limit)}`, `${poly([[diff, 'n']])} ${diff > 0 ? '>' : '<'} ${fmt(limit - c)}`, `n > ${fmt(bound, 3)}${diff < 0 ? ' (the sign reverses when dividing by a negative)' : ''}`, `The first whole number that works is n = ${n}`],
    why: 'Turning the condition into an inequality in n and solving it shows where the terms cross the given value. The answer is the first whole number beyond that point.',
    mistakes: [`Rounding down gives n = ${n - 1}, but that term has not yet passed ${fmt(limit)}.`, `Giving the value of the term, ${fmt(all[n - 1])}, instead of its position.`],
    wrong: [`n = ${n - 1}`, `n = ${fmt(all[n - 1])}`, `n = ${n + 1}`, `n = ${fmt(Math.abs(Math.round(limit / diff)) === n ? n + 2 : Math.abs(Math.round(limit / diff)))}`],
    verify: () => {
      const beyond = (t: number): boolean => (diff > 0 ? t > limit : t < limit)
      return beyond(diff * n + c) && !beyond(diff * (n - 1) + c)
    },
    params: { first, diff, limit, n },
  }
}

/* ---------- straight-line graphs ---------- */

const lineEq = (m: number, c: number): string => `y = ${poly([[m, 'x'], [c, '']])}`
const lineAns = (m: number, c: number) => text(lineEq(m, c), polyAccept([[m, 'x'], [c, '']], 'y = '))

const straightLines: Gen = (r, d, tier) => {
  const x1 = r.int(-6, 6)
  const y1 = r.int(-9, 9)
  if (d === 1) {
    const run = r.int(1, 6)
    const rise = r.nz(-12, 12)
    const m = Fr.of(rise, run)
    need(m.d <= 4)
    const x2 = x1 + run
    const y2 = y1 + rise
    return {
      prompt: `Work out the gradient of the straight line that passes through the points ${point(x1, y1)} and ${point(x2, y2)}.`,
      ...exact(m),
      steps: [`Change in y = ${fmt(y2)} − ${br(y1)} = ${fmt(rise)}`, `Change in x = ${fmt(x2)} − ${br(x1)} = ${run}`, `Gradient = change in y ÷ change in x = ${fmt(rise)} ÷ ${run} = ${Fr.toString(m)}`],
      why: 'The gradient measures how far the line goes up (or down) for each 1 unit across, so it is the change in y divided by the change in x.',
      mistakes: [`Dividing the change in x by the change in y gives ${Fr.toString(Fr.of(run, rise))}.`, `Losing the sign of the gradient gives ${Fr.toString(Fr.neg(m))}.`],
      wrong: [Fr.toString(Fr.of(run, rise)), Fr.toString(Fr.neg(m)), fmt(rise), Fr.toString(Fr.add(m, Fr.of(1))), fmt(rise + run)],
      verify: () => Fr.eq(Fr.add(Fr.of(y1), Fr.mul(m, Fr.of(x2 - x1))), Fr.of(y2)),
      params: { p1: [x1, y1], p2: [x2, y2] },
    }
  }
  if (d === 2) {
    const m = r.nz(-5, 5)
    const run = r.int(1, 4)
    const x2 = x1 + run
    const c = y1 - m * x1
    const y2 = m * x2 + c
    need(Math.abs(c) <= 20 && x1 !== 0 && x2 !== 0)
    return {
      prompt: `A straight line passes through the points ${point(x1, y1)} and ${point(x2, y2)}. Find the equation of the line. Give your answer in the form y = mx + c.`,
      ...lineAns(m, c),
      steps: [`Gradient m = (${fmt(y2)} − ${br(y1)}) ÷ (${fmt(x2)} − ${br(x1)}) = ${fmt(y2 - y1)} ÷ ${run} = ${fmt(m)}`, `Substitute ${point(x1, y1)} into y = mx + c: ${fmt(y1)} = ${fmt(m)} × ${br(x1)} + c`, `c = ${fmt(y1)} − ${br(m * x1)} = ${fmt(c)}`, `Equation: ${lineEq(m, c)}`],
      why: 'Two points fix the gradient. Because the line passes through a known point, substituting that point into y = mx + c gives the intercept c.',
      mistakes: [`Using a y-coordinate as the intercept gives ${lineEq(m, y1)}.`, `Swapping the gradient and the intercept gives ${lineEq(c || 1, m)}.`],
      wrong: [lineEq(m, y1), lineEq(c || 1, m), lineEq(-m, c), lineEq(m, -c || 1), lineEq(m, c + 1)],
      verify: () => m * x1 + c === y1 && m * x2 + c === y2 && Fr.eq(evalAt(poly([[m, 'x'], [c, '']]), { x: x2 }), Fr.of(y2)),
      params: { p1: [x1, y1], p2: [x2, y2] },
    }
  }
  const c0 = r.nz(-9, 9)
  if (tier === 'foundation' || r.bool()) {
    const m = r.nz(-6, 6)
    const c = y1 - m * x1
    need(c !== c0 && x1 !== 0)
    return {
      prompt: `Line L is parallel to the line ${lineEq(m, c0)} and passes through the point ${point(x1, y1)}. Find the equation of line L. Give your answer in the form y = mx + c.`,
      ...lineAns(m, c),
      steps: [`Parallel lines have the same gradient, so m = ${fmt(m)}`, `Substitute ${point(x1, y1)} into y = ${poly([[m, 'x']])} + c: ${fmt(y1)} = ${fmt(m)} × ${br(x1)} + c`, `c = ${fmt(y1)} − ${br(m * x1)} = ${fmt(c)}`, `Equation: ${lineEq(m, c)}`],
      why: 'Parallel lines never meet because they rise at the same rate, so they share a gradient. The point on the line then fixes the intercept.',
      mistakes: [`Keeping the intercept of the original line gives ${lineEq(m, c0)}, which does not pass through ${point(x1, y1)}.`, `Using the y-coordinate of the point as the intercept gives ${lineEq(m, y1)}.`],
      wrong: [lineEq(m, c0), lineEq(m, y1), lineEq(-m, y1 + m * x1), lineEq(m, y1 + m * x1), lineEq(m, c + 2)],
      verify: () => m * x1 + c === y1 && Fr.eq(evalAt(poly([[m, 'x'], [c, '']]), { x: x1 }), Fr.of(y1)),
      params: { p1: [x1, y1], gradient: m, kind: 'parallel' },
    }
  }
  const kk = r.int(2, 5)
  const s = r.pick([1, -1])
  const m = -s * kk
  const c = y1 - m * x1
  need(x1 !== 0 && Math.abs(c) <= 30)
  const given = `y = ${s < 0 ? '−' : ''}x/${kk} ${c0 < 0 ? '−' : '+'} ${Math.abs(c0)}`
  return {
    prompt: `Line L is perpendicular to the line ${given} and passes through the point ${point(x1, y1)}. Find the equation of line L. Give your answer in the form y = mx + c.`,
    ...lineAns(m, c),
    steps: [`The gradient of the given line is ${s < 0 ? '−' : ''}1/${kk}`, `Perpendicular gradients multiply to −1, so m = ${fmt(m)}`, `Substitute ${point(x1, y1)}: ${fmt(y1)} = ${fmt(m)} × ${br(x1)} + c, so c = ${fmt(c)}`, `Equation: ${lineEq(m, c)}`],
    why: 'For perpendicular lines the gradients are negative reciprocals of each other, so their product is −1. The point on the line then fixes the intercept.',
    mistakes: [`Using the reciprocal without changing the sign gives ${lineEq(-m, y1 + m * x1)}.`, `Using the same gradient as the given line, as if the lines were parallel.`],
    wrong: [lineEq(-m, y1 + m * x1), lineEq(m, c0), lineEq(m, y1), lineEq(-m, c), lineEq(m, c + 1)],
    verify: () => Fr.eq(Fr.mul(Fr.of(m), Fr.of(s, kk)), Fr.of(-1)) && m * x1 + c === y1,
    params: { p1: [x1, y1], gradient: m, kind: 'perpendicular' },
  }
}

/* ---------- simultaneous equations ---------- */

const simultaneous: Gen = (r, d) => {
  if (d === 3) {
    const [i1, i2] = r.pick([['tea', 'coffee'], ['pen', 'ruler'], ['apple', 'banana'], ['adult ticket', 'child ticket'], ['sandwich', 'drink']] as const)
    const p1 = r.int(4, 30) * 10
    const p2 = r.int(4, 30) * 10
    const a1 = r.int(1, 5)
    const b1 = r.int(1, 5)
    const a2 = r.int(1, 5)
    const b2 = r.int(1, 5)
    const det = a1 * b2 - a2 * b1
    need(det !== 0 && p1 !== p2 && a1 !== a2)
    const c1 = a1 * p1 + b1 * p2
    const c2 = a2 * p1 + b2 * p2
    const askFirst = r.bool()
    const value = (askFirst ? p1 : p2) / 100
    const om: NumOpts = { money: true }
    const pl = (n: number, s: string): string => `${n} ${s}${n === 1 ? '' : s.endsWith('ch') ? 'es' : 's'}`
    return {
      prompt: `${pl(a1, i1)} and ${pl(b1, i2)} cost ${money(c1 / 100)} in total. ${pl(a2, i1)} and ${pl(b2, i2)} cost ${money(c2 / 100)} in total. Work out the cost of one ${askFirst ? i1 : i2}.`,
      ...exact(value, om),
      steps: [
        `Let x be the cost of one ${i1} and y the cost of one ${i2}, in pence: ${poly([[a1, 'x'], [b1, 'y']])} = ${c1} and ${poly([[a2, 'x'], [b2, 'y']])} = ${c2}`,
        `Multiply the first equation by ${a2} and the second by ${a1}: ${poly([[a1 * a2, 'x'], [b1 * a2, 'y']])} = ${c1 * a2} and ${poly([[a1 * a2, 'x'], [b2 * a1, 'y']])} = ${c2 * a1}`,
        `Subtract to eliminate x: ${poly([[b1 * a2 - b2 * a1, 'y']])} = ${fmt(c1 * a2 - c2 * a1)}, so y = ${p2}`,
        `Substitute back: ${poly([[a1, 'x']])} + ${b1 * p2} = ${c1}, so x = ${p1}`,
        `One ${askFirst ? i1 : i2} costs ${money(value)}`,
      ],
      why: 'Two different combinations give two equations. Scaling them so one unknown matches lets it be eliminated by subtraction, leaving a single unknown to solve.',
      mistakes: [`Giving the cost of the other item, ${money((askFirst ? p2 : p1) / 100)}.`, `Dividing a total by the number of items, which assumes both items cost the same: ${money(Math.round(c1 / (a1 + b1)) / 100)}.`],
      wrong: [(askFirst ? p2 : p1) / 100, Math.round(c1 / (a1 + b1)) / 100, value + 0.1, Math.round(c2 / (a2 + b2)) / 100, value + 0.2].map((w) => show(w, om)),
      verify: () => a1 * p1 + b1 * p2 === c1 && a2 * p1 + b2 * p2 === c2 && det !== 0 && Fr.eq(Fr.of(c1 * b2 - c2 * b1, det), Fr.of(p1)) && Fr.eq(Fr.of(a1 * c2 - a2 * c1, det), Fr.of(p2)),
      params: { eqs: [[a1, b1, c1], [a2, b2, c2]], x: p1, y: p2, ask: askFirst ? 'x' : 'y' },
    }
  }
  const x = r.nz(-5, 8)
  const y = r.nz(-5, 8)
  need(x !== y)
  const a1 = r.int(1, 5)
  const a2 = r.int(1, 5)
  const b2 = r.pick([1, -1])
  const b1 = d === 1 ? r.pick([1, -1]) : r.pick([2, 3, 4, 5]) * r.pick([1, -1])
  const mult = Math.abs(b1)
  const subtract = b2 * mult === b1
  const A = subtract ? a1 - a2 * mult : a1 + a2 * mult
  const c1 = a1 * x + b1 * y
  const c2 = a2 * x + b2 * y
  need(A !== 0 && a1 * b2 - a2 * b1 !== 0 && (d === 2 || a1 !== a2 || b1 !== b2))
  const C = subtract ? c1 - c2 * mult : c1 + c2 * mult
  const e1 = `${poly([[a1, 'x'], [b1, 'y']])} = ${fmt(c1)}`
  const e2 = `${poly([[a2, 'x'], [b2, 'y']])} = ${fmt(c2)}`
  const display = `x = ${fmt(x)}, y = ${fmt(y)}`
  const forms = (p: number, q: number): string[] => [`x=${fmt(p)},y=${fmt(q)}`, `y=${fmt(q)},x=${fmt(p)}`, `x=${fmt(p)} and y=${fmt(q)}`, `(${fmt(p)},${fmt(q)})`, `${fmt(p)},${fmt(q)}`, `x=${fmt(p)} y=${fmt(q)}`]
  return {
    prompt: `Solve the simultaneous equations ${e1} and ${e2}`,
    ...text(display, forms(x, y)),
    steps: [
      ...(mult > 1 ? [`Multiply the second equation by ${mult}: ${poly([[a2 * mult, 'x'], [b2 * mult, 'y']])} = ${fmt(c2 * mult)}`] : []),
      `${subtract ? 'Subtract' : 'Add'} the equations to eliminate y: ${poly([[A, 'x']])} = ${fmt(C)}`,
      `x = ${fmt(C)} ÷ ${br(A)} = ${fmt(x)}`,
      `Substitute x = ${fmt(x)} into ${e2}: ${fmt(a2 * x)} ${b2 > 0 ? '+' : '−'} y = ${fmt(c2)}, so y = ${fmt(y)}`,
      `Answer: ${display}`,
    ],
    why: 'When the y terms match in size, adding (opposite signs) or subtracting (same signs) the equations removes y and leaves an equation in x alone.',
    mistakes: [`${subtract ? 'Adding' : 'Subtracting'} the equations when they should be ${subtract ? 'subtracted' : 'added'}, so y is not eliminated.`, `Finding x correctly but making a sign error for y gives x = ${fmt(x)}, y = ${fmt(-y)}.`],
    wrong: [`x = ${fmt(x)}, y = ${fmt(-y)}`, `x = ${fmt(y)}, y = ${fmt(x)}`, `x = ${fmt(-x)}, y = ${fmt(y)}`, `x = ${fmt(x + 1)}, y = ${fmt(y - 1)}`],
    verify: () => Fr.eq(evalAt(poly([[a1, 'x'], [b1, 'y']]), { x, y }), Fr.of(c1)) && Fr.eq(evalAt(poly([[a2, 'x'], [b2, 'y']]), { x, y }), Fr.of(c2)) && a1 * b2 - a2 * b1 !== 0,
    params: { eqs: [[a1, b1, c1], [a2, b2, c2]], x, y },
  }
}

/* ---------- solving quadratics by factorising ---------- */

const rootsAns = (p: number, q: number) => {
  const [lo, hi] = p < q ? [p, q] : [q, p]
  return text(`x = ${fmt(lo)} or x = ${fmt(hi)}`, pairAccept(fmt(lo), fmt(hi)))
}
const rootsShow = (p: number, q: number): string => `x = ${fmt(Math.min(p, q))} or x = ${fmt(Math.max(p, q))}`
const intRoots = (f: (x: number) => number): number[] => Array.from({ length: 121 }, (_, i) => i - 60).filter((x) => f(x) === 0)
/** A quadratic has at most two roots, so it has exactly the roots p and q
    when it is zero at both and not zero somewhere else. */
const rootsAre = (f: (x: number) => number, p: number, q: number): boolean => p !== q && f(p) === 0 && f(q) === 0 && f(Math.max(Math.abs(p), Math.abs(q)) + 1) !== 0

const quadraticsFactorising: Gen = (r, d) => {
  const p = r.nz(-9, 9)
  const q = r.nz(-9, 9)
  need(p !== q && p + q !== 0)
  const b = -(p + q)
  const c = p * q
  const f1 = `(${lin(1, 'x', -p)})`
  const f2 = `(${lin(1, 'x', -q)})`
  const why = 'If two brackets multiply to zero, at least one of them must be zero. Setting each bracket equal to zero gives the solutions.'
  const wrong = [rootsShow(-p, -q), rootsShow(p, -q), rootsShow(-p, q), rootsShow(b, c), rootsShow(p + 1, q)]
  if (d === 1) {
    return {
      prompt: `Solve ${f1}${f2} = 0`,
      ...rootsAns(p, q),
      steps: [`Either ${lin(1, 'x', -p)} = 0 or ${lin(1, 'x', -q)} = 0`, `${lin(1, 'x', -p)} = 0 gives x = ${fmt(p)}`, `${lin(1, 'x', -q)} = 0 gives x = ${fmt(q)}`],
      why,
      mistakes: [`Reading the numbers straight from the brackets without changing the signs gives ${rootsShow(-p, -q)}.`, 'Giving only one of the two solutions.'],
      wrong,
      verify: () => {
        return rootsAre((x) => Fr.toNumber(evalAt(f1 + f2, { x })), p, q)
      },
      params: { roots: [p, q], b, c },
    }
  }
  if (d === 2 || r.bool()) {
    const move = d === 3
    const expr = poly([[1, 'x²'], [b, 'x'], [c, '']])
    const lhs = poly([[1, 'x²'], [b, 'x']])
    return {
      prompt: move ? `Solve ${lhs} = ${fmt(-c)}` : `Solve ${expr} = 0`,
      ...rootsAns(p, q),
      steps: [
        ...(move ? [`Rearrange so that one side is zero: ${expr} = 0`] : []),
        `Find two numbers that multiply to ${fmt(c)} and add to ${fmt(b)}: ${fmt(-p)} and ${fmt(-q)}`,
        `Factorise: ${f1}${f2} = 0`,
        `So x = ${fmt(p)} or x = ${fmt(q)}`,
      ],
      why: move ? 'Factorising only helps when the other side is zero, so the equation is rearranged first. ' + why : why,
      mistakes: [`Using the numbers from the brackets without changing their signs gives ${rootsShow(-p, -q)}.`, move ? `Factorising ${lhs} without first making the other side zero.` : 'Giving only one of the two solutions.'],
      wrong,
      verify: () => {
        return rootsAre((x) => Fr.toNumber(evalAt(lhs, { x })) + c, p, q)
      },
      params: { roots: [p, q], b, c },
    }
  }
  const w = r.int(2, 12)
  const extra = r.int(1, 9)
  const area = w * (w + extra)
  return {
    prompt: `A rectangle has width x cm and length (x + ${extra}) cm. The area of the rectangle is ${area} cm². Work out the value of x.`,
    ...exact(w, { pre: 'x = ' }),
    steps: [`Area = width × length: x(x + ${extra}) = ${area}`, `Expand and rearrange: ${poly([[1, 'x²'], [extra, 'x'], [-area, '']])} = 0`, `Factorise: (${lin(1, 'x', w + extra)})(${lin(1, 'x', -w)}) = 0`, `x = ${fmt(-(w + extra))} or x = ${w}`, `A length cannot be negative, so x = ${w}`],
    why: 'The area condition gives a quadratic equation. It has two solutions, but only the positive one makes sense as a length.',
    mistakes: [`Giving the negative solution, x = ${fmt(-(w + extra))}, which cannot be a length.`, `Giving the length of the rectangle, ${w + extra}, instead of x.`],
    wrong: [`x = ${fmt(-(w + extra))}`, `x = ${w + extra}`, `x = ${fmt(area / extra, 1)}`, `x = ${w + 1}`, `x = ${fmt((area - extra) / 2, 1)}`],
    verify: () => {
      const found = intRoots((x) => x * (x + extra) - area).filter((x) => x > 0)
      return found.length === 1 && found[0] === w
    },
    params: { roots: [w, -(w + extra)], b: extra, c: -area },
  }
}

/* ---------- quadratic formula (Higher) ---------- */

const isSquare = (n: number): boolean => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n

const quadraticFormula: Gen = (r, d) => {
  const xo: NumOpts = { pre: 'x = ' }
  let a = 1
  let b: number
  let c: number
  let prompt: string
  const lead: string[] = []
  if (d === 1) {
    b = r.nz(-9, 9)
    c = -r.int(1, 12)
    prompt = `Solve ${poly([[1, 'x²'], [b, 'x'], [c, '']])} = 0. Give the positive solution correct to 2 decimal places.`
  } else if (d === 2) {
    a = r.int(2, 5)
    b = r.nz(-9, 9)
    c = r.nz(-9, 9)
    prompt = `Solve ${poly([[a, 'x²'], [b, 'x'], [c, '']])} = 0. Give the larger solution correct to 2 decimal places.`
  } else {
    const p = r.nz(-6, 6)
    const q = r.nz(-6, 6)
    const k = r.int(1, 20)
    need(p + q !== 0 && p * q - k < 0)
    b = p + q
    c = p * q - k
    prompt = `Solve (${lin(1, 'x', p)})(${lin(1, 'x', q)}) = ${k}. Give the positive solution correct to 2 decimal places.`
    lead.push(`Expand: ${poly([[1, 'x²'], [p + q, 'x'], [p * q, '']])} = ${k}`, `Rearrange to equal zero: ${poly([[1, 'x²'], [b, 'x'], [c, '']])} = 0`)
  }
  const disc = b * b - 4 * a * c
  need(disc > 0 && !isSquare(disc))
  const root = (-b + Math.sqrt(disc)) / (2 * a)
  need(Math.abs(root) >= 0.1 && Math.abs(-b + Math.sqrt(disc) / (2 * a)) >= 0.005 && Math.abs((b + Math.sqrt(disc)) / (2 * a)) >= 0.005)
  const other = (-b - Math.sqrt(disc)) / (2 * a)
  const f = (x: number): number => a * x * x + b * x + c
  const rounded = Math.round(root * 100) / 100
  return {
    prompt,
    ...approx(root, 2, xo),
    steps: [
      ...lead,
      `a = ${a}, b = ${fmt(b)}, c = ${fmt(c)}`,
      `b² − 4ac = ${br(b)}² − 4 × ${a} × ${br(c)} = ${disc}`,
      `x = (${fmt(-b)} ± √${disc}) ÷ ${2 * a}`,
      `x = ${showApprox(root, 2)} or x = ${showApprox(other, 2)}, so the required solution is x = ${showApprox(root, 2)}`,
    ],
    why: 'The quadratic formula x = (−b ± √(b² − 4ac)) ÷ 2a gives the solutions of any quadratic ax² + bx + c = 0, including ones that do not factorise.',
    mistakes: [`Using b instead of −b gives ${showApprox((b + Math.sqrt(disc)) / (2 * a), 2, xo)}.`, `Dividing only the square root by 2a, not the whole top, gives ${showApprox(-b + Math.sqrt(disc) / (2 * a), 2, xo)}.`],
    wrong: [(b + Math.sqrt(disc)) / (2 * a), -b + Math.sqrt(disc) / (2 * a), other, (-b + Math.sqrt(Math.abs(b * b + 4 * a * c))) / (2 * a), root + 1].filter((w) => Math.abs(w) >= 0.005).map((w) => showApprox(w, 2, xo)),
    verify: () => f(rounded - 0.006) * f(rounded + 0.006) < 0 && root > other && (d === 2 || (root > 0 && other < 0)),
    params: { a, b, c },
  }
}

/* ---------- completing the square (Higher) ---------- */

const squareForm = (a: number, h: number, k: number): string => `${a === 1 ? '' : fmt(a)}(${lin(1, 'x', h)})²${k === 0 ? '' : k < 0 ? ` − ${fmt(-k)}` : ` + ${fmt(k)}`}`

const completingTheSquare: Gen = (r, d) => {
  const h = r.nz(-8, 8)
  const a = d === 3 ? r.int(2, 5) : 1
  const k = r.nz(-20, 20)
  const b = 2 * a * h
  const c = a * h * h + k
  const expr = poly([[a, 'x²'], [b, 'x'], [c, '']])
  need(c !== 0)
  if (d === 2) {
    return {
      prompt: `By completing the square, find the coordinates of the turning point of the graph of y = ${expr}`,
      ...text(point(-h, k), pointAccept(-h, k)),
      steps: [`Half of the x coefficient ${fmt(b)} is ${fmt(h)}`, `${expr} = ${squareForm(1, h, 0)} − ${h * h} ${c < 0 ? '−' : '+'} ${Math.abs(c)} = ${squareForm(1, h, k)}`, `The squared bracket is smallest (zero) when x = ${fmt(-h)}, and then y = ${fmt(k)}`, `Turning point: ${point(-h, k)}`],
      why: 'A squared bracket is never negative, so y is smallest when the bracket is zero. That happens at x = −(the number in the bracket), and the number outside gives y there.',
      mistakes: [`Not changing the sign of the number in the bracket gives ${point(h, k)}.`, `Using the constant term ${fmt(c)} as the y-coordinate gives ${point(-h, c)}.`],
      wrong: [point(h, k), point(-h, c), point(-b, k), point(-h, -k), point(h, c)],
      verify: () => {
        const y = (x: number): number => x * x + b * x + c
        return y(-h) === k && y(-h + 1) === y(-h - 1) && y(-h + 1) > k && y(-h + 0.5) > k
      },
      params: { a: 1, b, c, h, k },
    }
  }
  const display = squareForm(a, h, k)
  const rev = `${k < 0 ? '−' : ''}${fmt(Math.abs(k))} + ${squareForm(a, h, 0)}`
  return {
    prompt: d === 1 ? `Write ${expr} in the form (x + a)² + b` : `Write ${expr} in the form a(x + b)² + c`,
    ...text(display, [rev]),
    steps:
      d === 1
        ? [`Half of the x coefficient ${fmt(b)} is ${fmt(h)}, so start with ${squareForm(1, h, 0)}`, `${squareForm(1, h, 0)} expands to ${poly([[1, 'x²'], [b, 'x'], [h * h, '']])}, which has ${h * h} where ${fmt(c)} is needed`, `Adjust the constant: ${fmt(c)} − ${h * h} = ${fmt(k)}`, `Answer: ${display}`]
        : [`Take ${a} out of the x terms: ${a}(${poly([[1, 'x²'], [2 * h, 'x']])}) ${c < 0 ? '−' : '+'} ${Math.abs(c)}`, `Complete the square inside: ${poly([[1, 'x²'], [2 * h, 'x']])} = ${squareForm(1, h, 0)} − ${h * h}`, `Multiply out the ${a}: ${squareForm(a, h, 0)} − ${a * h * h} ${c < 0 ? '−' : '+'} ${Math.abs(c)}`, `Combine the constants: ${fmt(-a * h * h)} ${c < 0 ? '−' : '+'} ${Math.abs(c)} = ${fmt(k)}`, `Answer: ${display}`],
    why: 'Halving the x coefficient gives a squared bracket with the right x² and x terms. Its expansion brings an unwanted extra constant, which is then corrected.',
    mistakes: [`Forgetting to subtract the square of ${fmt(h)} gives ${squareForm(a, h, c)}.`, d === 1 ? `Not halving the x coefficient gives ${squareForm(1, b, c - b * b)}.` : `Subtracting ${h * h} instead of ${a} × ${h * h} gives ${squareForm(a, h, c - h * h)}.`],
    wrong: [squareForm(a, h, c), d === 1 ? squareForm(1, b, c - b * b) : squareForm(a, h, c - h * h), squareForm(a, h, c + a * h * h), squareForm(a, -h, k), squareForm(a, h, -k)],
    verify: () => sameAt(expr, display, XS) && sameAt(expr, display, [{ x: 0.5 }, { x: -4 }]),
    params: { a, b, c, h, k },
  }
}

/* ---------- quadratic sequences (Higher) ---------- */

const quadraticSequences: Gen = (r, d) => {
  const a = d === 3 ? r.pick([2, 3, 4]) : d === 1 ? r.pick([1, 1, 2]) : 1
  const b = r.int(-6, 6)
  const c = r.int(-8, 10)
  need(d !== 3 || b !== 0)
  const T = (n: number): number => a * n * n + b * n + c
  const shown = [1, 2, 3, 4, 5].map(T)
  const d1 = shown.slice(1).map((t, i) => t - shown[i])
  const seq = `${list(shown)}, ...`
  if (d === 1) {
    const value = T(6)
    const next1 = d1[3] + 2 * a
    return {
      prompt: `Here are the first five terms of a quadratic sequence: ${seq} Work out the next term.`,
      ...exact(value),
      steps: [`First differences: ${list(d1)}`, `Second differences: ${list(d1.slice(1).map((t, i) => t - d1[i]))} (constant)`, `The next first difference is ${fmt(d1[3])} + ${2 * a} = ${fmt(next1)}`, `Next term = ${fmt(shown[4])} + ${br(next1)} = ${fmt(value)}`],
      why: 'In a quadratic sequence the first differences change by a constant amount, the second difference. Extending the first differences by that amount gives the next term.',
      mistakes: [`Repeating the last first difference gives ${fmt(shown[4] + d1[3])}.`, `Adding the second difference to the last term gives ${fmt(shown[4] + 2 * a)}.`],
      wrong: [shown[4] + d1[3], shown[4] + 2 * a, value + 2 * a, value - 1].map((w) => fmt(w)),
      verify: () => {
        const six = [...shown, value]
        const first = six.slice(1).map((t, i) => t - six[i])
        return first.slice(1).every((t, i) => t - first[i] === 2 * a)
      },
      params: { a, b, c },
    }
  }
  const terms: [number, string][] = [[a, 'n²'], [b, 'n'], [c, '']]
  const display = poly(terms)
  const rest = shown.map((t, i) => t - a * (i + 1) ** 2)
  return {
    prompt: `Here are the first five terms of a quadratic sequence: ${seq} Find an expression for the nth term.`,
    ...text(display, polyAccept(terms)),
    steps: [
      `First differences: ${list(d1)}`,
      `Second differences: all ${2 * a}, so the nth term starts with ${poly([[a, 'n²']])} (half of ${2 * a})`,
      `Subtract ${poly([[a, 'n²']])} from each term: ${list(rest)}`,
      b === 0 ? `What is left is always ${fmt(c)}` : `What is left is a linear sequence with nth term ${poly([[b, 'n'], [c, '']])}`,
      `nth term = ${display}`,
    ],
    why: 'The coefficient of n² is half the second difference. Removing that part from every term leaves a linear sequence, whose nth term completes the formula.',
    mistakes: [`Using the second difference itself as the coefficient of n² gives ${poly([[2 * a, 'n²'], [b, 'n'], [c, '']])}.`, `Treating the sequence as linear and using the first difference gives ${poly([[d1[0], 'n'], [shown[0] - d1[0], '']])}.`],
    wrong: [poly([[2 * a, 'n²'], [b, 'n'], [c, '']]), poly([[d1[0], 'n'], [shown[0] - d1[0], '']]), poly([[a, 'n²'], [c, 'n'], [b, '']]), poly([[a, 'n²'], [b, 'n'], [c + 1, '']]), poly([[a, 'n²'], [-b || 1, 'n'], [c, '']])],
    verify: () => [1, 2, 3, 4, 5].every((n) => Fr.eq(evalAt(display, { n }), Fr.of(shown[n - 1]))) && d1.slice(1).every((t, i) => t - d1[i] === 2 * a),
    params: { a, b, c },
  }
}

/* ---------- functions (Higher) ---------- */

const functions: Gen = (r, d) => {
  const a = r.int(2, 7)
  const b = r.nz(-9, 9)
  const k = r.nz(-5, 7)
  if (d === 1) {
    const square = r.bool()
    const expr = square ? poly([[1, 'x²'], [b, '']]) : lin(a, 'x', b)
    const value = square ? k * k + b : a * k + b
    return {
      prompt: `f(x) = ${expr}. Work out the value of f(${fmt(k)}).`,
      ...exact(value),
      steps: [`Replace x with ${fmt(k)}: ${square ? `${br(k)}² ${b < 0 ? '−' : '+'} ${Math.abs(b)}` : `${a} × ${br(k)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`}`, `= ${square ? k * k : fmt(a * k)} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(value)}`],
      why: 'f(x) is a rule. f(' + fmt(k) + ') means apply the rule to the input ' + fmt(k) + ' by substituting it for x.',
      mistakes: [square ? `Doubling instead of squaring gives ${fmt(2 * k + b)}.` : `Adding ${a} and ${fmt(k)} instead of multiplying gives ${fmt(a + k + b)}.`, `Reading f(${fmt(k)}) as f multiplied by ${fmt(k)}.`],
      wrong: [square ? 2 * k + b : a + k + b, square ? -k * k + b : a * k - b, value * k, value + 1].map((w) => fmt(w)),
      verify: () => Fr.eq(evalAt(expr, { x: k }), Fr.of(value)),
      params: { f: expr, input: k, value },
    }
  }
  if (d === 2) {
    const c = r.int(1, 4)
    const e = r.nz(-6, 6)
    const square = r.bool()
    const fExpr = lin(a, 'x', b)
    const gExpr = square ? poly([[1, 'x²'], [e, '']]) : lin(c + 1, 'x', e)
    const g = (x: number): number => (square ? x * x + e : (c + 1) * x + e)
    const f = (x: number): number => a * x + b
    const fg = r.bool()
    const inner = fg ? g(k) : f(k)
    const value = fg ? f(inner) : g(inner)
    const other = fg ? g(f(k)) : f(g(k))
    need(value !== other)
    return {
      prompt: `f(x) = ${fExpr} and g(x) = ${gExpr}. Work out the value of ${fg ? 'fg' : 'gf'}(${fmt(k)}).`,
      ...exact(value),
      steps: [`${fg ? 'fg' : 'gf'}(${fmt(k)}) means apply ${fg ? 'g' : 'f'} first, then ${fg ? 'f' : 'g'}`, `${fg ? 'g' : 'f'}(${fmt(k)}) = ${fmt(inner)}`, `${fg ? 'f' : 'g'}(${fmt(inner)}) = ${fmt(value)}`],
      why: 'In a composite function the function written nearest the input is applied first. Its output becomes the input of the other function.',
      mistakes: [`Applying the functions in the wrong order gives ${fmt(other)}.`, `Multiplying f(${fmt(k)}) by g(${fmt(k)}) gives ${fmt(f(k) * g(k))}.`],
      wrong: [other, f(k) * g(k), f(k) + g(k), value + a].map((w) => fmt(w)),
      verify: () => Fr.eq(fg ? evalAt(fExpr, { x: Fr.toNumber(evalAt(gExpr, { x: k })) }) : evalAt(gExpr, { x: Fr.toNumber(evalAt(fExpr, { x: k })) }), Fr.of(value)),
      params: { f: fExpr, g: gExpr, order: fg ? 'fg' : 'gf', input: k, value },
    }
  }
  if (r.bool()) {
    const c = r.int(2, 6)
    const x0 = r.nz(-8, 9)
    const bb = c * k - a * x0
    need(bb !== 0)
    const top = lin(a, 'x', bb)
    return {
      prompt: `f(x) = (${top})/${c}. Work out the value of f⁻¹(${fmt(k)}).`,
      ...exact(x0),
      steps: [`f⁻¹(${fmt(k)}) is the input that gives the output ${fmt(k)}: solve (${top})/${c} = ${fmt(k)}`, `Multiply by ${c}: ${top} = ${fmt(c * k)}`, `${bb > 0 ? 'Subtract' : 'Add'} ${Math.abs(bb)}: ${a}x = ${fmt(c * k - bb)}`, `Divide by ${a}: x = ${fmt(x0)}, so f⁻¹(${fmt(k)}) = ${fmt(x0)}`],
      why: 'The inverse function undoes f. So f⁻¹(' + fmt(k) + ') is the value of x for which f(x) = ' + fmt(k) + ', found by solving that equation.',
      mistakes: [`Working out f(${fmt(k)}) instead gives ${fmt((a * k + bb) / c, 2)}.`, `Taking the reciprocal, 1 ÷ f(${fmt(k)}), because of the −1.`],
      wrong: [fmt((a * k + bb) / c, 2), fmt((c * k + bb) / a, 2), fmt(-x0), fmt(x0 + 1), fmt(c * k - bb)],
      verify: () => Fr.eq(evalAt(`(${top}) ÷ ${c}`, { x: x0 }), Fr.of(k)),
      params: { f: `(${top}) ÷ ${c}`, target: k, value: x0 },
    }
  }
  const c = r.int(2, 5)
  const e = r.nz(-6, 6)
  const x0 = r.nz(-6, 8)
  const target = a * (c * x0 + e) + b
  const fExpr = lin(a, 'x', b)
  const gExpr = lin(c, 'x', e)
  return {
    prompt: `f(x) = ${fExpr} and g(x) = ${gExpr}. Solve fg(x) = ${fmt(target)}.`,
    ...exact(x0, { pre: 'x = ' }),
    steps: [`fg(x) = f(${gExpr}) = ${a}(${gExpr}) ${b < 0 ? '−' : '+'} ${Math.abs(b)}`, `Expand and simplify: ${lin(a * c, 'x', a * e + b)}`, `Solve ${lin(a * c, 'x', a * e + b)} = ${fmt(target)}: ${a * c}x = ${fmt(target - a * e - b)}`, `x = ${fmt(x0)}`],
    why: 'fg(x) means g is applied first and f is applied to the result, so the whole of g(x) is substituted into f. That gives a linear equation in x.',
    mistakes: [`Using gf(x) instead of fg(x) gives x = ${fmt((target - c * b - e) / (a * c), 2)}.`, `Multiplying f(x) by g(x) instead of composing them.`],
    wrong: [(target - c * b - e) / (a * c), (target - b) / a, (target - a * e + b) / (a * c), x0 + 1].map((w) => `x = ${fmt(w, 2)}`),
    verify: () => Fr.eq(evalAt(fExpr, { x: Fr.toNumber(evalAt(gExpr, { x: x0 })) }), Fr.of(target)),
    params: { f: fExpr, g: gExpr, target, value: x0 },
  }
}

/* ---------- rearranging formulae ---------- */

const rearranging: Gen = (r, d) => {
  const [s, o] = r.pick([['x', 'y'], ['t', 'v'], ['m', 'p'], ['r', 'k'], ['h', 'w'], ['n', 'c']] as const)
  const a = r.int(2, 9)
  const b = r.int(2, 12)
  const probe = [2, 5, -3, 11]
  const roundTrip = (forward: (x: number) => number, back: (y: number) => number, xs: number[] = probe): boolean => xs.every((x) => close(back(forward(x)), x))
  const base = (formula: string, display: string, accepted: string[], steps: string[], mistakes: string[], wrong: string[], forward: (x: number) => number, back: (y: number) => number, xs?: number[]): Draft => ({
    prompt: `Make ${s} the subject of the formula ${formula}`,
    ...text(display, accepted),
    steps,
    why: 'Rearranging keeps the formula balanced by doing the same thing to both sides, undoing the operations on the subject in reverse order.',
    mistakes,
    wrong,
    verify: () => roundTrip(forward, back, xs),
    params: { formula, subject: s, answer: display },
  })
  if (d === 1) {
    const k = r.int(0, 3)
    if (k === 0) return base(`${o} = ${s} + ${b}`, `${s} = ${o} − ${b}`, [`${s}=-${b}+${o}`], [`${s} has ${b} added to it`, `Subtract ${b} from both sides: ${o} − ${b} = ${s}`, `${s} = ${o} − ${b}`], [`Adding ${b} instead of subtracting gives ${s} = ${o} + ${b}.`, `Subtracting the wrong way round gives ${s} = ${b} − ${o}.`], [`${s} = ${o} + ${b}`, `${s} = ${b} − ${o}`, `${s} = ${o}/${b}`, `${s} = ${b}${o}`], (x) => x + b, (y) => y - b)
    if (k === 1) return base(`${o} = ${s} − ${b}`, `${s} = ${o} + ${b}`, [`${s}=${b}+${o}`], [`${s} has ${b} subtracted from it`, `Add ${b} to both sides: ${o} + ${b} = ${s}`, `${s} = ${o} + ${b}`], [`Subtracting ${b} again gives ${s} = ${o} − ${b}.`, `Multiplying instead of adding gives ${s} = ${b}${o}.`], [`${s} = ${o} − ${b}`, `${s} = ${b}${o}`, `${s} = ${b} − ${o}`, `${s} = ${o}/${b}`], (x) => x - b, (y) => y + b)
    if (k === 2) return base(`${o} = ${a}${s}`, `${s} = ${o}/${a}`, [`${s}=${o}÷${a}`, `${s}=1/${a}${o}`, `${s}=(1/${a})${o}`], [`${s} is multiplied by ${a}`, `Divide both sides by ${a}: ${o}/${a} = ${s}`, `${s} = ${o}/${a}`], [`Subtracting ${a} instead of dividing gives ${s} = ${o} − ${a}.`, `Dividing the wrong way round gives ${s} = ${a}/${o}.`], [`${s} = ${o} − ${a}`, `${s} = ${a}/${o}`, `${s} = ${a}${o}`, `${s} = ${o} + ${a}`], (x) => a * x, (y) => y / a)
    return base(`${o} = ${s}/${a}`, `${s} = ${a}${o}`, [`${s}=${o}×${a}`, `${s}=${a}×${o}`, `${s}=${o}${a}`], [`${s} is divided by ${a}`, `Multiply both sides by ${a}: ${a}${o} = ${s}`, `${s} = ${a}${o}`], [`Dividing by ${a} again gives ${s} = ${o}/${a}.`, `Adding ${a} instead of multiplying gives ${s} = ${o} + ${a}.`], [`${s} = ${o}/${a}`, `${s} = ${o} + ${a}`, `${s} = ${a}/${o}`, `${s} = ${o} − ${a}`], (x) => x / a, (y) => a * y)
  }
  const minus = r.bool()
  const sg = minus ? '−' : '+'
  const inv = minus ? '+' : '−'
  const bs = minus ? -b : b
  if (d === 2) {
    const k = r.int(0, 2)
    if (k === 0) return base(`${o} = ${a}${s} ${sg} ${b}`, `${s} = (${o} ${inv} ${b})/${a}`, [`${s}=(${minus ? '' : '-'}${b}+${o})/${a}`, `${s}=${o}/${a}${inv}${b}/${a}`, `${s}=1/${a}(${o}${inv}${b})`], [`${minus ? 'Add' : 'Subtract'} ${b} ${minus ? 'to' : 'from'} both sides: ${o} ${inv} ${b} = ${a}${s}`, `Divide both sides by ${a}: (${o} ${inv} ${b})/${a} = ${s}`, `${s} = (${o} ${inv} ${b})/${a}`], [`Dividing only ${o} by ${a} gives ${s} = ${o}/${a} ${inv} ${b}.`, `Doing the same operation instead of the inverse gives ${s} = (${o} ${sg} ${b})/${a}.`], [`${s} = ${o}/${a} ${inv} ${b}`, `${s} = (${o} ${sg} ${b})/${a}`, `${s} = ${a}(${o} ${inv} ${b})`, `${s} = ${a}${o} ${inv} ${b}`], (x) => a * x + bs, (y) => (y - bs) / a)
    if (k === 1) return base(`${o} = ${a}(${s} ${sg} ${b})`, `${s} = ${o}/${a} ${inv} ${b}`, [`${s}=(${o}${inv}${a * b})/${a}`, `${s}=${minus ? '' : '-'}${b}+${o}/${a}`], [`Divide both sides by ${a}: ${o}/${a} = ${s} ${sg} ${b}`, `${minus ? 'Add' : 'Subtract'} ${b} ${minus ? 'to' : 'from'} both sides: ${o}/${a} ${inv} ${b} = ${s}`, `${s} = ${o}/${a} ${inv} ${b}`], [`Dealing with the ${b} before dividing gives ${s} = (${o} ${inv} ${b})/${a}.`, `Doing the same operation instead of the inverse gives ${s} = ${o}/${a} ${sg} ${b}.`], [`${s} = (${o} ${inv} ${b})/${a}`, `${s} = ${o}/${a} ${sg} ${b}`, `${s} = ${a}${o} ${inv} ${b}`, `${s} = ${a}(${o} ${inv} ${b})`], (x) => a * (x + bs), (y) => y / a - bs)
    return base(`${o} = ${s}/${a} ${sg} ${b}`, `${s} = ${a}(${o} ${inv} ${b})`, [`${s}=${a}${o}${inv}${a * b}`, `${s}=(${o}${inv}${b})${a}`, `${s}=(${o}${inv}${b})×${a}`, `${s}=${a}×(${o}${inv}${b})`], [`${minus ? 'Add' : 'Subtract'} ${b} ${minus ? 'to' : 'from'} both sides: ${o} ${inv} ${b} = ${s}/${a}`, `Multiply both sides by ${a}: ${a}(${o} ${inv} ${b}) = ${s}`, `${s} = ${a}(${o} ${inv} ${b})`], [`Multiplying only ${o} by ${a} gives ${s} = ${a}${o} ${inv} ${b}.`, `Dividing instead of multiplying gives ${s} = (${o} ${inv} ${b})/${a}.`], [`${s} = ${a}${o} ${inv} ${b}`, `${s} = (${o} ${inv} ${b})/${a}`, `${s} = ${a}(${o} ${sg} ${b})`, `${s} = ${o}/${a} ${inv} ${b}`], (x) => x / a + bs, (y) => a * (y - bs))
  }
  const c = r.int(2, 9)
  need(c !== a)
  if (r.bool()) return base(`${o} = (${a}${s} ${sg} ${b})/${c}`, `${s} = (${c}${o} ${inv} ${b})/${a}`, [`${s}=(${minus ? '' : '-'}${b}+${c}${o})/${a}`, `${s}=1/${a}(${c}${o}${inv}${b})`], [`Multiply both sides by ${c}: ${c}${o} = ${a}${s} ${sg} ${b}`, `${minus ? 'Add' : 'Subtract'} ${b} ${minus ? 'to' : 'from'} both sides: ${c}${o} ${inv} ${b} = ${a}${s}`, `Divide both sides by ${a}: ${s} = (${c}${o} ${inv} ${b})/${a}`], [`Dealing with the ${b} before multiplying by ${c} gives ${s} = ${c}(${o} ${inv} ${b})/${a}.`, `Dividing by ${c} instead of multiplying gives ${s} = (${o}/${c} ${inv} ${b})/${a}.`], [`${s} = ${c}(${o} ${inv} ${b})/${a}`, `${s} = (${o}/${c} ${inv} ${b})/${a}`, `${s} = (${c}${o} ${sg} ${b})/${a}`, `${s} = (${a}${o} ${inv} ${b})/${c}`], (x) => (a * x + bs) / c, (y) => (c * y - bs) / a)
  return base(
    `${o} = ${a}${s}² ${sg} ${b}, where ${s} is positive`,
    `${s} = √((${o} ${inv} ${b})/${a})`,
    [`${s}=sqrt((${o}${inv}${b})/${a})`, `${s}=√((${minus ? '' : '-'}${b}+${o})/${a})`],
    [`${minus ? 'Add' : 'Subtract'} ${b} ${minus ? 'to' : 'from'} both sides: ${o} ${inv} ${b} = ${a}${s}²`, `Divide both sides by ${a}: (${o} ${inv} ${b})/${a} = ${s}²`, `Square root both sides: ${s} = √((${o} ${inv} ${b})/${a})`],
    [`Square-rooting before dividing by ${a} gives ${s} = √(${o} ${inv} ${b})/${a}.`, `Halving instead of square-rooting gives ${s} = (${o} ${inv} ${b})/${2 * a}.`],
    [`${s} = √(${o} ${inv} ${b})/${a}`, `${s} = (${o} ${inv} ${b})/${2 * a}`, `${s} = √((${o} ${sg} ${b})/${a})`, `${s} = √(${o}/${a}) ${inv} ${b}`],
    (x) => a * x * x + bs,
    (y) => Math.sqrt((y - bs) / a),
    [2, 5, 3, 11],
  )
}

export const ALGEBRA_TOPICS: TopicDef[] = [
  { id: 'simplifying-expressions', name: 'Simplifying expressions', area: 'algebra', tier: 'both', summary: 'Collect like terms to write an expression in its simplest form.', gen: simplifying },
  { id: 'substitution', name: 'Substitution', area: 'algebra', tier: 'both', summary: 'Work out the value of an expression or formula for given values of the letters.', gen: substitution },
  { id: 'expanding-brackets', name: 'Expanding brackets', area: 'algebra', tier: 'both', summary: 'Multiply out single and double brackets and simplify the result.', gen: expanding },
  { id: 'factorising', name: 'Factorising', area: 'algebra', tier: 'both', summary: 'Factorise expressions using common factors, quadratics and the difference of two squares.', gen: factorising },
  { id: 'linear-equations', name: 'Solving linear equations', area: 'algebra', tier: 'both', summary: 'Solve linear equations, including ones with brackets and the unknown on both sides.', gen: linearEquations },
  { id: 'linear-inequalities', name: 'Linear inequalities', area: 'algebra', tier: 'both', summary: 'Solve linear inequalities and find the integers that satisfy them.', gen: linearInequalities },
  { id: 'linear-sequences', name: 'Linear sequences', area: 'algebra', tier: 'both', summary: 'Continue linear sequences and find and use the nth term.', gen: linearSequences },
  { id: 'straight-line-graphs', name: 'Straight-line graphs', area: 'algebra', tier: 'both', summary: 'Find the gradient and the equation of a straight line from points on it.', gen: straightLines },
  { id: 'simultaneous-equations', name: 'Simultaneous equations', area: 'algebra', tier: 'both', summary: 'Solve a pair of linear simultaneous equations by elimination.', gen: simultaneous },
  { id: 'quadratics-factorising', name: 'Solving quadratics by factorising', area: 'algebra', tier: 'both', summary: 'Solve quadratic equations by factorising.', gen: quadraticsFactorising },
  { id: 'rearranging-formulae', name: 'Rearranging formulae', area: 'algebra', tier: 'both', summary: 'Change the subject of a formula.', gen: rearranging },
  { id: 'quadratic-formula', name: 'The quadratic formula', area: 'algebra', tier: 'higher', summary: 'Solve quadratic equations that do not factorise using the quadratic formula.', gen: quadraticFormula },
  { id: 'completing-the-square', name: 'Completing the square', area: 'algebra', tier: 'higher', summary: 'Write quadratics in completed-square form and find turning points.', gen: completingTheSquare },
  { id: 'quadratic-sequences', name: 'Quadratic sequences', area: 'algebra', tier: 'higher', summary: 'Continue quadratic sequences and find the nth term.', gen: quadraticSequences },
  { id: 'functions', name: 'Functions', area: 'algebra', tier: 'higher', summary: 'Evaluate functions, composite functions and inverse functions.', gen: functions },
]
