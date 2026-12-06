/* Turns topic generators into validated Questions.

   generateQuestion draws a Draft from the topic's generator, runs the
   Draft's own verify() (an independent re-derivation of the answer), shapes
   it into the requested format and runs validateQuestion. If any of those
   fail it retries with a derived seed, up to MAX_TRIES times, and throws a
   descriptive error if none pass. buildSet assembles a practice set with no
   repeated prompts. Everything is a pure function of its inputs. */

import { matchAccept, normText, parseNumber, validateQuestion } from './check'
import { RETRY, type Draft } from './gen/helpers'
import { hashSeed, makeRng } from './rng'
import { GENERATORS, getTopic } from './topics'
import type { Difficulty, Format, GenerateOptions, MathsTopic, Question, SetOptions, Tier } from './types'

const MAX_TRIES = 20
const WRITTEN_SUFFIX = ' Show your working.'

/** True when a rounded answer sits so close to a rounding boundary that
    floating-point noise could tip it either way. Such draws are rejected. */
function nearRoundingTie(d: Draft): boolean {
  if (d.accept.kind !== 'approx') return false
  const { value, dp, sf } = d.accept
  if (!Number.isFinite(value)) return true
  let places = dp
  if (places === undefined && sf !== undefined && value !== 0) places = sf - 1 - Math.floor(Math.log10(Math.abs(value)))
  if (places === undefined) return false
  const scaled = Math.abs(value) * 10 ** places
  return Math.abs(scaled - Math.floor(scaled) - 0.5) < 1e-6
}

/** A key under which two options that mean the same thing collide. */
function optionKey(s: string): string {
  const p = parseNumber(s)
  return p ? `#${p.num}/${p.den}` : normText(s)
}

/** Fallback wrong answers: the real answer with its first number changed. */
function perturbations(answer: string): string[] {
  const m = /\d+(?:\.\d+)?/.exec(answer)
  if (!m) return []
  const token = m[0]
  const dp = token.includes('.') ? token.split('.')[1].length : 0
  const v = Number(token)
  const out: string[] = []
  for (const w of [v + 1, v - 1, v + 2, v * 2, v + 10, v + 3, v + 5, v * 10, v + 4]) {
    if (w <= 0) continue
    out.push(answer.slice(0, m.index) + w.toFixed(dp) + answer.slice(m.index + token.length))
  }
  return out
}

/** Three distinct wrong options, none of which would be marked correct. */
function pickDistractors(d: Draft): string[] | null {
  const keys = new Set([optionKey(d.answer)])
  const out: string[] = []
  for (const w of [...d.wrong, ...perturbations(d.answer)]) {
    if (out.length === 3) break
    if (typeof w !== 'string' || w.trim() === '' || /NaN|Infinity|undefined/.test(w)) continue
    // A fraction such as 3/3 or 4/1 is not a believable final answer.
    if (/\b(\d+)\/\1\b|\/[01]\b/.test(w)) continue
    const key = optionKey(w)
    if (keys.has(key) || keys.has(normText(w)) || matchAccept(d.accept, w)) continue
    keys.add(key)
    keys.add(normText(w))
    out.push(w)
  }
  return out.length === 3 ? out : null
}

/** Mark-scheme lines for a written answer: method marks from the working,
    then an accuracy mark for the final answer. */
function writtenScheme(d: Draft): string[] {
  const method = d.steps.length > 1 ? d.steps.slice(0, -1) : d.steps
  const marks = Math.min(5, Math.max(2, d.steps.length))
  const want = marks - 1
  // Spread the method marks evenly over the working when there is more
  // working than marks.
  const chosen = method.length <= want ? method : Array.from({ length: want }, (_, i) => method[Math.round((i * (method.length - 1)) / Math.max(1, want - 1))])
  const unique = chosen.filter((s, i) => chosen.indexOf(s) === i)
  return [...unique.map((s) => `M1 for ${s}`), `A1 for ${d.answer}`]
}

function shape(topic: MathsTopic, d: Draft, tier: Tier, difficulty: Difficulty, format: Format, seed: number): Question | null {
  const base = {
    id: `${topic.id}:${tier}:${difficulty}:${format}:${seed}`,
    topicId: topic.id,
    area: topic.area,
    tier,
    difficulty,
    format,
  }
  const solution = { steps: d.steps, explanation: d.why, commonMistakes: d.mistakes.slice(0, 3) }
  const scheme = writtenScheme(d)
  if (format === 'choice') {
    const wrong = pickDistractors(d)
    if (!wrong) return null
    const options = makeRng(hashSeed('options', topic.id, tier, difficulty, seed)).shuffle([d.answer, ...wrong])
    return {
      ...base,
      prompt: d.prompt,
      options,
      correctIndex: options.indexOf(d.answer),
      answer: d.answer,
      accept: d.accept,
      marks: 1,
      markScheme: [`B1 for ${d.answer}`],
      solution,
      generated: true,
    }
  }
  if (format === 'written') {
    return { ...base, prompt: d.prompt + WRITTEN_SUFFIX, answer: d.answer, accept: d.accept, marks: scheme.length, markScheme: scheme, solution, generated: true }
  }
  const marks = difficulty === 1 ? 1 : Math.min(scheme.length, difficulty + 1)
  return {
    ...base,
    prompt: d.prompt,
    answer: d.answer,
    accept: d.accept,
    marks,
    markScheme: [`${marks} ${marks === 1 ? 'mark' : 'marks'} for ${d.answer}`],
    solution,
    generated: true,
  }
}

/** Internal: the question together with the raw numbers behind it. Tests use
    `params` to re-derive answers; it is deliberately not part of Question. */
export function inspectQuestion(topicId: string, opts: GenerateOptions): { question: Question; params: Record<string, unknown> } {
  const topic = getTopic(topicId)
  const gen = GENERATORS[topicId]
  if (!topic || !gen) throw new Error(`Unknown maths topic '${topicId}'`)
  if (topic.tier === 'higher' && opts.tier !== 'higher') throw new Error(`Topic '${topicId}' is Higher tier only`)
  const difficulty: Difficulty = opts.difficulty === 1 || opts.difficulty === 3 ? opts.difficulty : 2
  const format: Format = opts.format && topic.formats.includes(opts.format) ? opts.format : 'numeric'
  const failures: string[] = []
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    // The format is left out of the stream so that the same seed gives the
    // same underlying question in every format.
    const rng = makeRng(hashSeed(topic.id, opts.tier, difficulty, opts.seed, attempt))
    let draft: Draft
    try {
      draft = gen(rng, difficulty, opts.tier)
    } catch (e) {
      if (e !== RETRY) throw e
      failures.push('draw rejected')
      continue
    }
    if (nearRoundingTie(draft)) {
      failures.push('answer too close to a rounding boundary')
      continue
    }
    let verified = false
    try {
      verified = draft.verify() === true
    } catch (e) {
      failures.push(`verify threw: ${e instanceof Error ? e.message : String(e)}`)
      continue
    }
    if (!verified) {
      failures.push(`verify failed for "${draft.prompt}" → ${draft.answer}`)
      continue
    }
    const question = shape(topic, draft, opts.tier, difficulty, format, opts.seed)
    if (!question) {
      failures.push(`could not build three distinct wrong options for "${draft.prompt}"`)
      continue
    }
    const problems = validateQuestion(question)
    if (problems.length > 0) {
      failures.push(`invalid: ${problems.join('; ')}`)
      continue
    }
    return { question, params: draft.params ?? {} }
  }
  throw new Error(`Could not generate a valid '${topicId}' question (${opts.tier}, difficulty ${difficulty}, ${format}, seed ${opts.seed}) in ${MAX_TRIES} tries: ${[...new Set(failures)].join(' | ')}`)
}

/** A validated question. The same inputs always give the same question.
    Throws only for an unknown topic or a Higher-only topic at Foundation.
    A format the topic does not support falls back to 'numeric'. */
export function generateQuestion(topicId: string, opts: GenerateOptions): Question {
  return inspectQuestion(topicId, opts).question
}

function basePrompt(q: Question): string {
  return q.format === 'written' && q.prompt.endsWith(WRITTEN_SUFFIX) ? q.prompt.slice(0, -WRITTEN_SUFFIX.length) : q.prompt
}

/** A practice set. Cycles through the topics evenly, never repeats a prompt
    and is fully determined by its options.

    - 'rising' gives roughly a third each of difficulty 1, 2 then 3;
      'mixed' picks a difficulty per question from the seed.
    - `formats` defaults to ['numeric']; each question takes the next listed
      format that its topic supports.
    - Unknown topic ids, and Higher-only topics at Foundation, are skipped.
    - If a topic cannot supply a fresh prompt at the wanted difficulty the
      other difficulties are tried; the set is shorter than `count` only when
      the topics have truly run out of distinct questions. */
export function buildSet(opts: SetOptions): Question[] {
  const topics = [...new Set(opts.topicIds)]
    .map((id) => getTopic(id))
    .filter((t): t is MathsTopic => t !== undefined && (opts.tier === 'higher' || t.tier === 'both'))
  const count = Math.max(0, Math.floor(opts.count))
  if (topics.length === 0 || count === 0) return []
  const formats: Format[] = opts.formats && opts.formats.length > 0 ? opts.formats : ['numeric']
  const mix = makeRng(hashSeed('set', opts.seed))
  const seen = new Set<string>()
  const out: Question[] = []

  for (let i = 0; i < count; i++) {
    let difficulty: Difficulty
    if (opts.difficulty === 'rising') difficulty = i < Math.ceil(count / 3) ? 1 : i < Math.ceil((2 * count) / 3) ? 2 : 3
    else if (opts.difficulty === 'mixed') difficulty = mix.pick([1, 2, 3] as const)
    else difficulty = opts.difficulty
    const wanted = formats[i % formats.length]

    let found: Question | undefined
    // First the wanted topic at the wanted difficulty; then, only if that
    // topic has no fresh prompts left, the other topics and difficulties.
    const fallbacks: [MathsTopic, Difficulty][] = [[topics[i % topics.length], difficulty]]
    for (let k = 1; k < topics.length; k++) fallbacks.push([topics[(i + k) % topics.length], difficulty])
    if (opts.difficulty !== 'rising') {
      for (const other of [1, 2, 3] as const) if (other !== difficulty) for (const t of topics) fallbacks.push([t, other])
    }
    search: for (const [topic, diff] of fallbacks) {
      const format = topic.formats.includes(wanted) ? wanted : formats.find((f) => topic.formats.includes(f)) ?? 'numeric'
      for (let attempt = 0; attempt < 40; attempt++) {
        const seed = hashSeed('q', opts.seed, i, attempt) & 0x7fffffff
        const q = generateQuestion(topic.id, { tier: opts.tier, difficulty: diff, format, seed })
        const key = basePrompt(q)
        if (!seen.has(key)) {
          seen.add(key)
          found = q
          break search
        }
      }
    }
    if (!found) break
    out.push(found)
  }
  return out
}
