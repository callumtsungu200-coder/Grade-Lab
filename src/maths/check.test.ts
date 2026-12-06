import { describe, expect, it } from 'vitest'
import { checkAnswer, generateQuestion, parseNumber, validateQuestion } from './index'
import { matchAccept } from './check'
import type { AcceptSpec, Question } from './index'

/** A small hand-written question to mark against. */
function make(accept: AcceptSpec, answer: string, extra: Partial<Question> = {}): Question {
  return {
    id: 'percentages:foundation:1:numeric:1',
    topicId: 'percentages',
    area: 'number',
    tier: 'foundation',
    difficulty: 1,
    format: 'numeric',
    prompt: 'Work out 3/4 of 1.',
    answer,
    accept,
    marks: 1,
    markScheme: [`B1 for ${answer}`],
    solution: { steps: ['3 ÷ 4 = 0.75', `Answer: ${answer}`], explanation: 'A fraction is a division.', commonMistakes: ['Dividing 4 by 3.'] },
    generated: true,
    ...extra,
  }
}
const marks = (accept: AcceptSpec, answer: string, input: string | number): boolean => checkAnswer(make(accept, answer), input).correct

describe('parseNumber', () => {
  it('reads fractions, decimals and mixed numbers exactly', () => {
    expect(parseNumber('3/4')).toEqual({ num: 3, den: 4 })
    expect(parseNumber('6/8')).toEqual({ num: 3, den: 4 })
    expect(parseNumber('-0.75')).toEqual({ num: -3, den: 4 })
    expect(parseNumber('1 1/2')).toEqual({ num: 3, den: 2 })
    expect(parseNumber('-2 1/4')).toEqual({ num: -9, den: 4 })
    expect(parseNumber('0.1')).toEqual({ num: 1, den: 10 })
    expect(parseNumber('.5')).toEqual({ num: 1, den: 2 })
    expect(parseNumber('5.')).toEqual({ num: 5, den: 1 })
    expect(parseNumber('007')).toEqual({ num: 7, den: 1 })
    expect(parseNumber('2.50')).toEqual({ num: 5, den: 2 })
    expect(parseNumber('+4')).toEqual({ num: 4, den: 1 })
    expect(parseNumber('0')).toEqual({ num: 0, den: 1 })
    expect(parseNumber('-0')).toEqual({ num: 0, den: 1 })
  })

  it('treats a percent sign as a unit, so 75% is 75', () => {
    expect(parseNumber('75%')).toEqual({ num: 75, den: 1 })
    expect(parseNumber('12.5 %')).toEqual({ num: 25, den: 2 })
  })

  it('reads thousands commas, currency, units and a Unicode minus', () => {
    expect(parseNumber('1,200')).toEqual({ num: 1200, den: 1 })
    expect(parseNumber('1,234,567')).toEqual({ num: 1234567, den: 1 })
    expect(parseNumber('£4.50')).toEqual({ num: 9, den: 2 })
    expect(parseNumber('−£4.50')).toEqual({ num: -9, den: 2 })
    expect(parseNumber('£-4.50')).toEqual({ num: -9, den: 2 })
    expect(parseNumber('4.5cm')).toEqual({ num: 9, den: 2 })
    expect(parseNumber('4.5 cm')).toEqual({ num: 9, den: 2 })
    expect(parseNumber('12 cm²')).toEqual({ num: 12, den: 1 })
    expect(parseNumber('12 cm^2')).toEqual({ num: 12, den: 1 })
    expect(parseNumber('30 km/h')).toEqual({ num: 30, den: 1 })
    expect(parseNumber('2.7 g/cm³')).toEqual({ num: 27, den: 10 })
    expect(parseNumber('35°')).toEqual({ num: 35, den: 1 })
    expect(parseNumber('−3')).toEqual({ num: -3, den: 1 })
    expect(parseNumber('  −3/4  ')).toEqual({ num: -3, den: 4 })
  })

  it('returns null for anything that is not one number', () => {
    for (const bad of ['', '   ', 'abc', '3/0', '1/2/3', '3 or 4', '1.2.3', '--3', '3,4', '1,20', 'x = 3', '3 4', '£', '1e5', 'NaN', 'Infinity', '½']) {
      expect(parseNumber(bad), `"${bad}"`).toBeNull()
    }
  })
})

describe('checkAnswer', () => {
  const half: AcceptSpec = { kind: 'exact', num: 1, den: 2 }

  it('accepts every equivalent way of writing an exact answer', () => {
    for (const ok of ['1/2', '2/4', '50/100', '0.5', '0.50', '.5', ' 1 / 2 ', '0.5 m']) expect(marks(half, '1/2', ok), ok).toBe(true)
    for (const bad of ['0.51', '2/1', '1/3', '-1/2', '50', '', 'half']) expect(marks(half, '1/2', bad), bad).toBe(false)
    const mixed: AcceptSpec = { kind: 'exact', num: 7, den: 4 }
    for (const ok of ['1 3/4', '7/4', '1.75', '1.750', '14/8']) expect(marks(mixed, '1 3/4', ok), ok).toBe(true)
    expect(marks(mixed, '1 3/4', '13/4')).toBe(false)
  })

  it('accepts units, currency, commas and a leading "x ="', () => {
    expect(marks({ kind: 'exact', num: 1200, den: 1 }, '1200 cm', '1,200cm')).toBe(true)
    expect(marks({ kind: 'exact', num: 9, den: 2 }, '£4.50', '4.5')).toBe(true)
    expect(marks({ kind: 'exact', num: 9, den: 2 }, '£4.50', '£4.50')).toBe(true)
    expect(marks({ kind: 'exact', num: -3, den: 1 }, 'x = −3', 'x = -3')).toBe(true)
    expect(marks({ kind: 'exact', num: -3, den: 1 }, 'x = −3', '−3')).toBe(true)
    expect(marks({ kind: 'exact', num: -3, den: 1 }, 'x = −3', '3')).toBe(false)
  })

  it('keeps percentages and decimals apart', () => {
    const percent: AcceptSpec = { kind: 'exact', num: 75, den: 1 }
    expect(marks(percent, '75%', '75%')).toBe(true)
    expect(marks(percent, '75%', '75')).toBe(true)
    expect(marks(percent, '75%', '0.75')).toBe(false)
    const decimal: AcceptSpec = { kind: 'exact', num: 3, den: 4 }
    expect(marks(decimal, '0.75', '0.75')).toBe(true)
    expect(marks(decimal, '0.75', '75%')).toBe(false)
  })

  it('marks rounded answers by rounding the input the same way', () => {
    const dp: AcceptSpec = { kind: 'approx', value: 12.3456, dp: 2 }
    for (const ok of ['12.35', '12.3456', '12.346', '12.350', '12.35 cm']) expect(marks(dp, '12.35', ok), ok).toBe(true)
    for (const bad of ['12.34', '12.3', '12.36', '12.355', '12', '-12.35']) expect(marks(dp, '12.35', bad), bad).toBe(false)
    const sf: AcceptSpec = { kind: 'approx', value: 0.045678, sf: 2 }
    expect(marks(sf, '0.046', '0.046')).toBe(true)
    expect(marks(sf, '0.046', '0.0457')).toBe(true)
    expect(marks(sf, '0.046', '0.045')).toBe(false)
    const plain: AcceptSpec = { kind: 'approx', value: 2.5 }
    expect(marks(plain, '2.5', '5/2')).toBe(true)
    expect(marks(plain, '2.5', '2.51')).toBe(false)
  })

  it('marks ratios in exactly the given form', () => {
    const r: AcceptSpec = { kind: 'ratio', parts: [2, 3] }
    for (const ok of ['2:3', '2 : 3', ' 2: 3 ', '2 to 3']) expect(marks(r, '2 : 3', ok), ok).toBe(true)
    for (const bad of ['3:2', '4:6', '2:3:1', '2/3', '2', '2:3.5', '']) expect(marks(r, '2 : 3', bad), bad).toBe(false)
    expect(marks({ kind: 'ratio', parts: [2, 3, 5] }, '2 : 3 : 5', '2:3:5')).toBe(true)
  })

  it('marks text answers ignoring case, spaces and spelling of symbols', () => {
    const t: AcceptSpec = { kind: 'text', accepted: ['x² + 5x + 6', '5x + x² + 6'] }
    for (const ok of ['x² + 5x + 6', 'x^2+5x+6', 'X^2 + 5X + 6', '5x + x^2 + 6', 'x²+5x+6.']) expect(marks(t, 'x² + 5x + 6', ok), ok).toBe(true)
    for (const bad of ['x² + 5x − 6', 'x + 5x + 6', '', 'x² + 5x']) expect(marks(t, 'x² + 5x + 6', bad), bad).toBe(false)
    const ineq: AcceptSpec = { kind: 'text', accepted: ['x ≥ −2'] }
    expect(marks(ineq, 'x ≥ −2', 'x >= -2')).toBe(true)
    expect(marks(ineq, 'x ≥ −2', 'x > -2')).toBe(false)
    const surd: AcceptSpec = { kind: 'text', accepted: ['3√2'] }
    expect(marks(surd, '3√2', '3 sqrt(2)')).toBe(true)
    expect(marks(surd, '3√2', '3root2')).toBe(true)
    const eqn: AcceptSpec = { kind: 'text', accepted: ['y = 2x + 1'] }
    expect(marks(eqn, 'y = 2x + 1', 'y=2x+1')).toBe(true)
    expect(marks(eqn, 'y = 2x + 1', '2x + 1')).toBe(true)
    expect(marks(eqn, 'y = 2x + 1', 'y = 2x − 1')).toBe(false)
    expect(marks({ kind: 'text', accepted: ['12π'] }, '12π', '12 pi')).toBe(true)
  })

  it('marks a choice question by index and reports the expected answer', () => {
    const q = generateQuestion('percentages', { tier: 'foundation', difficulty: 1, format: 'choice', seed: 9 })
    const right = q.correctIndex as number
    expect(checkAnswer(q, right)).toEqual({ correct: true, expected: q.answer })
    expect(checkAnswer(q, String(right)).correct).toBe(true)
    for (const wrong of [(right + 1) % 4, (right + 2) % 4, (right + 3) % 4, -1, 4, 1.5]) expect(checkAnswer(q, wrong).correct).toBe(false)
    expect(checkAnswer(q, q.answer).correct).toBe(false)
    expect(checkAnswer(q, '').expected).toBe(q.answer)
  })
})

describe('validateQuestion', () => {
  const good = (): Question => generateQuestion('percentages', { tier: 'foundation', difficulty: 2, format: 'numeric', seed: 4 })
  const choice = (): Question => generateQuestion('percentages', { tier: 'foundation', difficulty: 2, format: 'choice', seed: 4 })
  const written = (): Question => generateQuestion('percentages', { tier: 'foundation', difficulty: 2, format: 'written', seed: 4 })
  /** Deliberately malformed values, as they might arrive from stored JSON. */
  const broken = (base: Question, patch: Record<string, unknown>): Question => JSON.parse(JSON.stringify({ ...base, ...patch })) as Question

  it('passes well-formed questions of every format', () => {
    expect(validateQuestion(good())).toEqual([])
    expect(validateQuestion(choice())).toEqual([])
    expect(validateQuestion(written())).toEqual([])
    expect(validateQuestion(make({ kind: 'exact', num: 3, den: 4 }, '3/4'))).toEqual([])
  })

  const faults: [string, () => Question, RegExp][] = [
    ['an empty prompt', () => ({ ...good(), prompt: '  ' }), /prompt is empty/],
    ['an empty answer', () => ({ ...good(), answer: '' }), /answer is empty/],
    ['an id that does not match', () => ({ ...good(), id: 'percentages:higher:2:numeric:4' }), /id does not match/],
    ['an unknown area', () => broken(good(), { area: 'shape' }), /unknown area/],
    ['an unknown tier', () => broken(good(), { tier: 'middle' }), /unknown tier/],
    ['a difficulty out of range', () => broken(good(), { difficulty: 4 }), /difficulty 4/],
    ['an unknown format', () => broken(good(), { format: 'essay' }), /unknown format/],
    ['a missing generated flag', () => broken(good(), { generated: false }), /generated flag/],
    ['zero marks', () => ({ ...good(), marks: 0 }), /marks 0/],
    ['six marks', () => ({ ...good(), marks: 6 }), /marks 6/],
    ['fractional marks', () => ({ ...good(), marks: 1.5 }), /marks 1.5/],
    ['an empty mark scheme', () => ({ ...good(), markScheme: [] }), /mark scheme is empty/],
    ['a written mark scheme of the wrong length', () => ({ ...written(), markScheme: ['A1 for the answer'], marks: 3 }), /one line per mark/],
    ['a numeric question with a long mark scheme', () => ({ ...good(), markScheme: ['M1 for a', 'A1 for b'] }), /single line/],
    ['no solution steps', () => ({ ...good(), solution: { ...good().solution, steps: [] } }), /no steps/],
    ['a blank solution step', () => ({ ...good(), solution: { ...good().solution, steps: ['', 'x'] } }), /no steps/],
    ['no explanation', () => ({ ...good(), solution: { ...good().solution, explanation: '' } }), /no explanation/],
    ['no common mistakes', () => ({ ...good(), solution: { ...good().solution, commonMistakes: [] } }), /common mistakes/],
    ['too many common mistakes', () => ({ ...good(), solution: { ...good().solution, commonMistakes: ['a', 'b', 'c', 'd'] } }), /common mistakes/],
    ['a missing solution', () => broken(good(), { solution: null }), /no steps/],
    ['three options', () => ({ ...choice(), options: (choice().options ?? []).slice(0, 3), correctIndex: 0 }), /exactly 4 options/],
    ['duplicate options', () => { const q = choice(); const o = [...(q.options ?? [])]; o[(q.correctIndex as number + 1) % 4] = o[(q.correctIndex as number + 2) % 4]; return { ...q, options: o } }, /not distinct/],
    ['options that differ only in spacing', () => { const q = choice(); const o = [...(q.options ?? [])]; o[(q.correctIndex as number + 1) % 4] = ` ${o[(q.correctIndex as number + 2) % 4].toUpperCase()} `; return { ...q, options: o } }, /not distinct/],
    ['a correctIndex out of range', () => ({ ...choice(), correctIndex: 4 }), /correctIndex is out of range/],
    ['a correctIndex pointing at a wrong option', () => { const q = choice(); return { ...q, correctIndex: ((q.correctIndex as number) + 1) % 4 } }, /does not point at the answer/],
    ['a choice question with no options', () => broken(choice(), { options: undefined, correctIndex: undefined }), /exactly 4 options/],
    ['options on a typed question', () => ({ ...good(), options: ['1', '2', '3', '4'], correctIndex: 0 }), /only choice questions/],
    ['a missing accept spec', () => broken(good(), { accept: undefined }), /accept spec is missing/],
    ['an unknown accept kind', () => broken(good(), { accept: { kind: 'regex', pattern: '.*' } }), /unknown kind/],
    ['an exact answer with a zero denominator', () => ({ ...good(), accept: { kind: 'exact', num: 1, den: 0 } }), /not a valid fraction/],
    ['a non-finite approximate answer', () => ({ ...good(), accept: { kind: 'approx', value: Number.NaN, dp: 1 } }), /not a finite number/],
    ['a one-part ratio', () => ({ ...good(), accept: { kind: 'ratio', parts: [3] } }), /ratio needs/],
    ['a text answer with nothing accepted', () => ({ ...good(), accept: { kind: 'text', accepted: [] } }), /no accepted forms/],
    ['an answer its own accept spec rejects', () => make({ kind: 'exact', num: 4, den: 5 }, '3/4'), /not accepted by its own accept spec/],
    ['NaN in the answer', () => make({ kind: 'text', accepted: ['NaN cm'] }, 'NaN cm'), /answer contains NaN/],
    ['Infinity in a step', () => ({ ...good(), solution: { ...good().solution, steps: ['1 ÷ 0 = Infinity', 'x'] } }), /solution steps contains Infinity/],
    ['undefined in the prompt', () => ({ ...good(), prompt: 'Work out undefined + 2.' }), /prompt contains 'undefined'/],
    ['a floating-point artefact', () => ({ ...good(), solution: { ...good().solution, steps: ['0.1 + 0.2 = 0.30000000000000004', 'x'] } }), /floating-point artefact/],
    ['exponent notation', () => ({ ...good(), prompt: 'Work out 2e+21 × 3.' }), /exponent notation/],
    ['an em dash', () => ({ ...good(), solution: { ...good().solution, explanation: 'Percent means out of 100 — always.' } }), /explanation contains an em dash/],
    ['HTML', () => ({ ...good(), prompt: 'Work out <b>20%</b> of 50.' }), /prompt contains HTML/],
    ['LaTeX', () => ({ ...good(), prompt: 'Work out \\frac{1}{2} of 50.' }), /prompt contains LaTeX/],
    ['a hyphen used as a minus sign', () => ({ ...good(), solution: { ...good().solution, commonMistakes: ['Writing the answer as -5.'] } }), /common mistakes contains a hyphen/],
  ]

  for (const [name, build, expected] of faults) {
    it(`catches ${name}`, () => {
      const problems = validateQuestion(build())
      expect(problems.join(' | ')).toMatch(expected)
    })
  }

  it('does not mistake ordinary maths text for a fault', () => {
    const fine = { ...good(), prompt: 'Is 3 < 5 and 7 > 2? Work out 0.0000034 × 10 and the 5-sided spinner score, then x - y.' }
    expect(validateQuestion(fine)).toEqual([])
  })
})

describe('generation never falls back on its error path', () => {
  it('throws a descriptive error only for a bad request', () => {
    expect(() => generateQuestion('percentages', { tier: 'foundation', difficulty: 1, seed: 1 })).not.toThrow()
    expect(() => generateQuestion('', { tier: 'foundation', difficulty: 1, seed: 1 })).toThrow(/Unknown maths topic ''/)
    expect(() => generateQuestion('functions', { tier: 'foundation', difficulty: 1, seed: 1 })).toThrow(/functions.*Higher tier only/)
  })

  it('copes with awkward seeds', () => {
    for (const seed of [0, -1, 2 ** 31, 2 ** 53 - 1, 1.5, -1234567]) {
      const q = generateQuestion('linear-equations', { tier: 'higher', difficulty: 3, format: 'choice', seed })
      expect(validateQuestion(q), `seed ${seed}`).toEqual([])
      expect(generateQuestion('linear-equations', { tier: 'higher', difficulty: 3, format: 'choice', seed })).toEqual(q)
    }
  })
})

describe('units and percentages against the displayed answer', () => {
  const km = { kind: 'approx', value: 8.2, dp: 1 } as const
  it('accepts the right unit in any spelling, or none', () => {
    for (const t of ['8.2', '8.2 km', '8.2km']) expect(matchAccept(km, t, '8.2 km')).toBe(true)
    const area = { kind: 'exact', num: 44, den: 1 } as const
    for (const t of ['44 mm²', '44mm2', '44 mm^2']) expect(matchAccept(area, t, '44 mm²')).toBe(true)
    const time = { kind: 'exact', num: 48, den: 1 } as const
    for (const t of ['48 minutes', '48 mins', '48 min']) expect(matchAccept(time, t, '48 minutes')).toBe(true)
    expect(matchAccept({ kind: 'approx', value: 19.7, dp: 1 }, '19.7 g per cm^3', '19.7 g/cm³')).toBe(true)
    expect(matchAccept({ kind: 'exact', num: 45, den: 1 }, '45 degrees', '45°')).toBe(true)
    expect(matchAccept({ kind: 'exact', num: 9, den: 1 }, 'x = 9', 'x = 9')).toBe(true)
  })
  it('rejects a different unit, stray letters and exponent notation', () => {
    for (const t of ['8.2 cm', '8.2x', '8.2e3']) expect(matchAccept(km, t, '8.2 km')).toBe(false)
    expect(matchAccept({ kind: 'exact', num: 7, den: 1 }, '7 minutes', '7 hours')).toBe(false)
    expect(matchAccept({ kind: 'exact', num: 3, den: 100 }, '0.03%', '0.03')).toBe(false)
  })
  it('keeps percentages and decimals apart', () => {
    expect(matchAccept({ kind: 'exact', num: 24, den: 1 }, '24%', '24%')).toBe(true)
    expect(matchAccept({ kind: 'exact', num: 24, den: 1 }, '0.24', '24%')).toBe(false)
    expect(matchAccept({ kind: 'exact', num: 3, den: 200 }, '1.5%', '0.015')).toBe(false)
    expect(matchAccept({ kind: 'exact', num: 5, den: 2 }, '2.5 people', '2.5')).toBe(true)
  })
  it('reads a letter x between numbers as a times sign', () => {
    expect(matchAccept({ kind: 'text', accepted: ['2 × 3 × 5 × 7'] }, '2 x 3 x 5 x 7')).toBe(true)
  })
})

describe('simplest form', () => {
  const base = generateQuestion('fractions-four-operations', { tier: 'foundation', difficulty: 1, format: 'numeric', seed: 1 })
  const ask = (prompt: string, num: number, den: number, answer: string): Question => ({ ...base, prompt, answer, accept: { kind: 'exact', num, den } })
  const simplest = ask('Work out 1/2 + 1/4. Give your answer in its simplest form.', 3, 4, '3/4')

  it('marks an equal but unsimplified fraction wrong, and says why', () => {
    expect(checkAnswer(simplest, '3/4')).toEqual({ correct: true, expected: '3/4' })
    for (const t of ['6/8', '75/100', '-6/-8'.replace(/-/g, ''), 'x = 6/8']) expect(checkAnswer(simplest, t)).toEqual({ correct: false, expected: '3/4', reason: 'not-simplest' })
    expect(checkAnswer(simplest, '2/3')).toEqual({ correct: false, expected: '3/4' })
  })
  it('still accepts a decimal when the question does not ask for a fraction', () => {
    expect(checkAnswer(simplest, '0.75').correct).toBe(true)
  })
  it('wants a fraction when the question says so', () => {
    const asFraction = ask('Work out the probability. Give your answer as a fraction in its simplest form.', 3, 4, '3/4')
    expect(checkAnswer(asFraction, '0.75')).toEqual({ correct: false, expected: '3/4', reason: 'not-a-fraction' })
    expect(checkAnswer(asFraction, '3/4').correct).toBe(true)
    const whole = ask('Give your answer as a fraction in its simplest form.', 2, 1, '2')
    expect(checkAnswer(whole, '2').correct).toBe(true)
    expect(checkAnswer(whole, '4/2')).toMatchObject({ correct: false, reason: 'not-simplest' })
    expect(checkAnswer(whole, '2/1')).toMatchObject({ correct: false, reason: 'not-simplest' })
  })
  it('checks mixed numbers and negatives', () => {
    const mixed = ask('Give your answer in its simplest form.', 3, 2, '1 1/2')
    for (const t of ['1 1/2', '3/2', '1.5']) expect(checkAnswer(mixed, t).correct).toBe(true)
    for (const t of ['1 2/4', '6/4', '0 3/2', '1 0/2']) expect(checkAnswer(mixed, t).correct).toBe(false)
    const neg = ask('Give your answer in its simplest form.', -1, 2, '−1/2')
    expect(checkAnswer(neg, '-1/2').correct).toBe(true)
    expect(checkAnswer(neg, '−2/4')).toMatchObject({ correct: false, reason: 'not-simplest' })
    expect(checkAnswer(neg, '1/2').correct).toBe(false)
  })
  it('leaves questions that do not ask for simplest form alone', () => {
    const plain = ask('Work out 1/2 + 1/4.', 3, 4, '3/4')
    expect(checkAnswer(plain, '6/8')).toEqual({ correct: true, expected: '3/4' })
  })
  it('explains a text answer that has the value but not the form', () => {
    const q: Question = { ...base, prompt: 'Write 0.75 as a fraction in its simplest form.', answer: '3/4', accept: { kind: 'text', accepted: ['3/4'] } }
    expect(checkAnswer(q, '3/4').correct).toBe(true)
    expect(checkAnswer(q, '75/100')).toEqual({ correct: false, expected: '3/4', reason: 'not-simplest' })
    expect(checkAnswer(q, '0.75')).toEqual({ correct: false, expected: '3/4', reason: 'not-a-fraction' })
    expect(checkAnswer(q, '2/3')).toEqual({ correct: false, expected: '3/4' })
  })
})
