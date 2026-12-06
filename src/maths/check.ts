/* Marking and structural validation for the maths engine.

   parseNumber reads what a student types ('3/4', '1 1/2', '£4.50', '4.5cm')
   into an exact fraction. checkAnswer marks an input against a question's
   AcceptSpec. validateQuestion lists structural faults in a Question; an
   empty list means it is safe to show.

   Percentages: parseNumber treats '%' as a unit, so '75%' is 75, not 0.75.
   A question whose answer is a percentage stores the number of percent
   (answer '75%', accept 75), so '75' and '75%' are both right and '0.75' is
   wrong. A question that asks for a decimal stores 0.75, so '75%' is wrong
   there. That keeps "write as a percentage" and "write as a decimal"
   questions honest without parseNumber needing to know the question. */

import { gcd } from './fraction'
import { round, roundSf } from './format'
import type { AcceptSpec, Question } from './types'

const SUPER_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const SUPER_RUN = /[⁻⁰¹²³⁴-⁹]+/g
const DASHES = /[−–‐‑﹣－]/g

// A unit after the number: 'cm', 'cm²', 'cm^2', '%', '°', 'm/s', 'g/cm³',
// 'km per hour'. One word (plus an optional "per" part), so that '3 or 4'
// is not read as 3.
const UNIT = String.raw`[a-zA-Z°%µ]+(?:[²³23]|\^-?\d)?(?:\s?(?:\/|per)\s?[a-zA-Z]+(?:[²³23]|\^-?\d)?)?`
const NUMBER = new RegExp(
  String.raw`^([+-])?\s*[£$€]?\s*(?:(\d+)\s+(\d+)\s*\/\s*(\d+)|(\d+)\s*\/\s*(\d+)|(\d+\.?\d*|\.\d+))\s*(?:` + UNIT + String.raw`)?$`,
)

function reduce(num: number, den: number): { num: number; den: number } | null {
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den) || den === 0) return null
  const g = gcd(num, den) || 1
  return { num: num / g + 0, den: den / g }
}

/** Read a typed number as an exact fraction in lowest terms, or null.
    Accepts fractions, mixed numbers, decimals, a Unicode minus, thousands
    commas, a leading currency sign and a trailing unit (including '%', which
    is treated as a unit: see the note at the top of this file). */
export function parseNumber(input: string): { num: number; den: number } | null {
  let s = input.trim().replace(DASHES, '-')
  // The sign may come before or after the currency sign: '-£4.50', '£-4.50'.
  s = s.replace(/^([£$€])\s*([+-])/, '$2$1')
  // Thousands separators only: a comma followed by exactly three digits.
  s = s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
  const m = NUMBER.exec(s)
  if (!m) return null
  const sign = m[1] === '-' ? -1 : 1
  if (m[2] !== undefined) {
    const den = Number(m[4])
    return reduce(sign * (Number(m[2]) * den + Number(m[3])), den)
  }
  if (m[5] !== undefined) return reduce(sign * Number(m[5]), Number(m[6]))
  const [whole, decimals = ''] = m[7].split('.')
  return reduce(sign * Number((whole || '0') + decimals), 10 ** decimals.length)
}

const UNIT_WORDS: Record<string, string> = {
  hour: 'h', hr: 'h', minute: 'min', second: 's', sec: 's', degree: '°', deg: '°',
  metre: 'm', meter: 'm', centimetre: 'cm', centimeter: 'cm', millimetre: 'mm', millimeter: 'mm',
  kilometre: 'km', kilometer: 'km', gram: 'g', kilogram: 'kg', litre: 'l', liter: 'l',
  millilitre: 'ml', milliliter: 'ml', kph: 'km/h', pound: '', pence: 'p',
}

/** The unit written after a number, in one spelling: 'cm^2' and 'cm2' are
    'cm²', 'minutes' and 'mins' are 'min', 'km per hour' is 'km/h'. Empty when
    there is none. */
export function unitOf(text: string): string {
  const tail = /[a-zA-Z°%µ].*$/.exec(stripSubject(text).trim())
  if (!tail) return ''
  const s = tail[0].toLowerCase().replace(/\s+/g, '').replace(/per/g, '/').replace(/\^?2/g, '²').replace(/\^?3/g, '³')
  return s
    .split('/')
    .map((part) => {
      const m = /^([a-z°%µ]+?)(s?)([²³]?)$/.exec(part)
      if (!m) return part
      const word = UNIT_WORDS[m[1]] ?? (UNIT_WORDS[m[1] + m[2]] ?? m[1] + (m[1].length > 2 ? '' : m[2]))
      return word + m[3]
    })
    .join('/')
}

/** A typed number as a fraction, checked against the unit of the displayed
    answer: a different unit ('8.2 cm' for '8.2 km', '8.2e3') is not the
    answer. No unit typed is always fine. */
function typedNumber(input: string, expected: string | undefined): { num: number; den: number } | null {
  const p = parseNumber(stripSubject(input))
  if (p === null || expected === undefined) return p
  const typed = unitOf(input)
  if (typed === '') return p
  const want = unitOf(expected)
  if (typed === want) return p
  // The answer is shown without a unit: a word after the number ('20
  // people') does no harm, but an algebra letter, a per cent sign or an exponent
  // ('3x', '0.03%', '8.2e3') makes it a different answer.
  if (want === '') return /^[a-z°µ/]+[²³]?$/.test(typed) && !/^[xyzne]$/.test(typed) ? p : null
  return null
}

/** Normalise a text answer: lower case, no spaces, one spelling for each
    maths symbol ('x^2' and 'x²', '>=' and '≥', 'sqrt' and '√', 'pi' and 'π'). */
export function normText(input: string): string {
  let s = input.toLowerCase().replace(DASHES, '-')
  s = s.replace(SUPER_RUN, (run) => '^' + run.split('').map((ch) => (ch === '⁻' ? '-' : String(SUPER_DIGITS.indexOf(ch)))).join(''))
  s = s.replace(/\s+/g, '')
  s = s.replace(/>=|=>/g, '≥').replace(/<=|=</g, '≤')
  s = s.replace(/[×·*]/g, '×').replace(/(\d)x(?=10\^)/g, '$1×')
  s = s.replace(/÷/g, '/')
  s = s.replace(/sqrt|root/g, '√').replace(/√\((\d+)\)/g, '√$1')
  s = s.replace(/pi/g, 'π')
  // A letter x between numbers is a times sign: '2 x 3 x 5', '144 x pi'.
  s = s.replace(/(\d)x(?=\d|π|√)/g, '$1×')
  s = s.replace(/\^\((-?\d+)\)/g, '^$1')
  return s.replace(/[.;]+$/, '')
}

/** 'x = 4' → '4', 'f(x) = 2x' → '2x': the part after a leading "letter =". */
function stripSubject(s: string): string {
  return s.replace(/^\s*[a-zA-Z](?:\([a-zA-Z]\))?\s*=(?!=)\s*/, '')
}

/** Does this typed answer satisfy the spec? */
export function matchAccept(accept: AcceptSpec, raw: string, expected?: string): boolean {
  const input = raw.trim()
  if (input === '') return false
  switch (accept.kind) {
    case 'exact': {
      const p = typedNumber(input, expected)
      return p !== null && p.num * accept.den === accept.num * p.den
    }
    case 'approx': {
      const p = typedNumber(input, expected)
      if (p === null) return false
      const x = p.num / p.den
      if (accept.dp !== undefined) return round(x, accept.dp) === round(accept.value, accept.dp)
      if (accept.sf !== undefined) return roundSf(x, accept.sf) === roundSf(accept.value, accept.sf)
      return Math.abs(x - accept.value) <= 1e-9 * Math.max(1, Math.abs(accept.value))
    }
    case 'ratio': {
      const parts = input.replace(/\bto\b/gi, ':').split(':')
      if (parts.length !== accept.parts.length) return false
      return parts.every((part, i) => {
        const p = parseNumber(part)
        return p !== null && p.den === 1 && p.num === accept.parts[i]
      })
    }
    case 'text': {
      const typed = normText(input)
      const bare = normText(stripSubject(input))
      return accept.accepted.some((a) => {
        const want = normText(a)
        return want === typed || want === bare || normText(stripSubject(a)) === bare
      })
    }
    default: {
      const never: never = accept
      return never
    }
  }
}

/** Why a typed answer with the right value still loses the mark. */
export type CheckReason = 'not-simplest' | 'not-a-fraction'

const MIXED = /^[+-]?\s*\d+\s+(\d+)\s*\/\s*(\d+)/
const FRACTION = /^[+-]?\s*(\d+)\s*\/\s*(\d+)/

/** How a typed number falls short of "a fraction in its simplest form":
    '6/8', '4/1' and '1 2/4' are not simplest, and '1 5/4' is not a proper
    mixed number. Null when the form is fine or the input is not a fraction. */
function formFault(raw: string): CheckReason | null {
  const s = stripSubject(raw).trim().replace(DASHES, '-')
  const mixed = MIXED.exec(s)
  if (mixed) {
    const n = Number(mixed[1])
    const d = Number(mixed[2])
    return n === 0 || n >= d || gcd(n, d) !== 1 ? 'not-simplest' : null
  }
  const frac = FRACTION.exec(s)
  if (frac) {
    const d = Number(frac[2])
    return d === 1 || gcd(Number(frac[1]), d) !== 1 ? 'not-simplest' : null
  }
  return null
}

/** Mark an answer. For 'numeric' and 'written' questions `input` is the typed
    text; for 'choice' it is the index of the chosen option.

    A question that asks for its "simplest form" marks an equal but
    unsimplified fraction wrong and says why in `reason`; one that also asks
    for "a fraction" or "a mixed number" does the same for a decimal. */
export function checkAnswer(q: Question, input: string | number): { correct: boolean; expected: string; reason?: CheckReason } {
  const expected = q.answer
  if (q.format === 'choice') {
    const index = typeof input === 'number' ? input : /^\s*\d+\s*$/.test(input) ? Number(input) : -1
    return { correct: Number.isInteger(index) && index === q.correctIndex, expected }
  }
  const raw = String(input)
  const correct = matchAccept(q.accept, raw, expected)
  if (!/simplest form/i.test(q.prompt) || q.accept.kind === 'ratio' || q.accept.kind === 'approx') return { correct, expected }
  const typed = parseNumber(stripSubject(raw))
  if (typed === null) return { correct, expected }
  const fault = formFault(raw)
  const bare = stripSubject(raw).trim().replace(DASHES, '-')
  const isFraction = MIXED.test(bare) || FRACTION.test(bare)
  if (q.accept.kind === 'exact') {
    if (!correct) return { correct, expected }
    if (fault) return { correct: false, expected, reason: fault }
    // "Give your answer as a fraction": a decimal has the value, not the form.
    const wantsFraction = /as a (?:mixed number|fraction)/i.test(q.prompt)
    if (wantsFraction && typed.den !== 1 && !isFraction) return { correct: false, expected, reason: 'not-a-fraction' }
    return { correct, expected }
  }
  // A text answer is matched as written, so say why an equal value missed.
  if (!correct) {
    const want = parseNumber(expected)
    const reason = fault ?? (isFraction ? null : 'not-a-fraction')
    if (reason && want !== null && want.num * typed.den === typed.num * want.den) return { correct, expected, reason }
  }
  return { correct, expected }
}

const AREAS = ['number', 'algebra', 'ratio', 'geometry', 'probability', 'statistics']
const FORMATS = ['numeric', 'choice', 'written']
const BAD_TEXT: [RegExp, string][] = [
  [/\bNaN\b/, 'NaN'],
  [/Infinity/, 'Infinity'],
  [/undefined/, "'undefined'"],
  [/\bnull\b/, "'null'"],
  [/\[object /, 'an unformatted object'],
  [/\d\.\d{9,}/, 'a floating-point artefact'],
  [/\d+e[+-]\d+/, 'a number in exponent notation'],
  [/—/, 'an em dash'],
  [/<\/?[a-zA-Z][^<>]*>/, 'HTML'],
  [/\\[a-zA-Z]+|\$\$/, 'LaTeX'],
  [/(^|[\s(=])-\d/, 'a hyphen used as a minus sign'],
]
// One pass over all the text: the per-field search only runs on a hit.
const ANY_BAD = new RegExp(BAD_TEXT.map(([p]) => p.source).join('|'), 'm')

function isNonEmpty(s: unknown): s is string {
  return typeof s === 'string' && s.trim() !== ''
}

/** List the structural problems in a question. An empty array means valid. */
export function validateQuestion(q: Question): string[] {
  const problems: string[] = []
  const strings = (xs: unknown): string[] => (Array.isArray(xs) ? xs.filter((x): x is string => typeof x === 'string') : [])

  if (!isNonEmpty(q.id)) problems.push('id is empty')
  else if (!q.id.startsWith(`${q.topicId}:${q.tier}:${q.difficulty}:${q.format}:`)) problems.push('id does not match the question fields')
  if (!isNonEmpty(q.topicId)) problems.push('topicId is empty')
  if (!AREAS.includes(q.area)) problems.push(`unknown area '${q.area}'`)
  if (q.tier !== 'foundation' && q.tier !== 'higher') problems.push(`unknown tier '${q.tier}'`)
  if (![1, 2, 3].includes(q.difficulty)) problems.push(`difficulty ${q.difficulty} is not 1, 2 or 3`)
  if (!FORMATS.includes(q.format)) problems.push(`unknown format '${q.format}'`)
  if (q.generated !== true) problems.push('generated flag is not true')

  if (!isNonEmpty(q.prompt)) problems.push('prompt is empty')
  if (!isNonEmpty(q.answer)) problems.push('answer is empty')

  if (!Number.isInteger(q.marks) || q.marks < 1 || q.marks > 5) problems.push(`marks ${q.marks} is not a whole number from 1 to 5`)
  const scheme = strings(q.markScheme)
  if (!Array.isArray(q.markScheme) || scheme.length === 0 || scheme.some((s) => !isNonEmpty(s))) problems.push('mark scheme is empty')
  else if (q.format === 'written' && scheme.length !== q.marks) problems.push('written mark scheme does not have one line per mark')
  else if (q.format !== 'written' && scheme.length !== 1) problems.push('mark scheme should be a single line')

  const solution: Partial<Question['solution']> = q.solution ?? {}
  const steps = strings(solution.steps)
  const mistakes = strings(solution.commonMistakes)
  if (steps.length === 0 || steps.some((s) => !isNonEmpty(s))) problems.push('solution has no steps')
  if (!isNonEmpty(solution.explanation)) problems.push('solution has no explanation')
  if (mistakes.length < 1 || mistakes.length > 3 || mistakes.some((s) => !isNonEmpty(s))) problems.push('solution needs one to three common mistakes')

  const options = strings(q.options)
  if (q.format === 'choice') {
    if (options.length !== 4 || q.options?.length !== 4) problems.push('choice question does not have exactly 4 options')
    else if (options.some((o) => !isNonEmpty(o))) problems.push('choice question has an empty option')
    else if (new Set(options.map(normText)).size !== 4) problems.push('choice options are not distinct')
    const i = q.correctIndex
    if (i === undefined || !Number.isInteger(i) || i < 0 || i >= options.length) problems.push('correctIndex is out of range')
    else if (options[i] !== q.answer) problems.push('correctIndex does not point at the answer')
  } else if (q.options !== undefined || q.correctIndex !== undefined) {
    problems.push('only choice questions may have options')
  }

  const a: AcceptSpec | undefined = q.accept
  let acceptOk = false
  if (!a) problems.push('accept spec is missing')
  else if (a.kind === 'exact') {
    if (!Number.isSafeInteger(a.num) || !Number.isSafeInteger(a.den) || a.den === 0) problems.push('exact answer is not a valid fraction')
    else acceptOk = true
  } else if (a.kind === 'approx') {
    if (!Number.isFinite(a.value)) problems.push('approximate answer is not a finite number')
    else acceptOk = true
  } else if (a.kind === 'ratio') {
    if (!Array.isArray(a.parts) || a.parts.length < 2 || a.parts.some((p) => !Number.isInteger(p) || p <= 0)) problems.push('ratio needs two or more positive whole parts')
    else acceptOk = true
  } else if (a.kind === 'text') {
    if (!Array.isArray(a.accepted) || a.accepted.length === 0 || a.accepted.some((s) => !isNonEmpty(s))) problems.push('text answer has no accepted forms')
    else acceptOk = true
  } else {
    problems.push('accept spec has an unknown kind')
  }
  if (acceptOk && a && isNonEmpty(q.answer) && !matchAccept(a, q.answer)) problems.push('the displayed answer is not accepted by its own accept spec')

  const texts: [string, string][] = [
    ['prompt', String(q.prompt ?? '')],
    ['answer', String(q.answer ?? '')],
    ...options.map((o): [string, string] => ['options', o]),
    ...scheme.map((s): [string, string] => ['mark scheme', s]),
    ...steps.map((s): [string, string] => ['solution steps', s]),
    ['explanation', String(solution.explanation ?? '')],
    ...mistakes.map((s): [string, string] => ['common mistakes', s]),
  ]
  if (!ANY_BAD.test(texts.map(([, text]) => text).join('\n'))) return problems
  const seen = new Set<string>()
  for (const [where, text] of texts) {
    for (const [pattern, label] of BAD_TEXT) {
      const key = `${where}|${label}`
      if (pattern.test(text) && !seen.has(key)) {
        seen.add(key)
        problems.push(`${where} contains ${label}`)
      }
    }
  }
  return problems
}
