/* Shared body of the sweep tests (test support, not part of the engine).

   The sweep generates every topic at every tier, difficulty, format and seed
   and checks each question. It is split over several test files by area so
   that the test runner can run them side by side. */

import { describe, expect, it } from 'vitest'
import { MATHS_TOPICS, checkAnswer, generateQuestion, validateQuestion } from './index'
import type { AreaId, Difficulty, Question, Tier } from './index'

export const SEEDS = 60
const DIFFICULTIES: Difficulty[] = [1, 2, 3]

/** An input that must be marked wrong for this question. */
export function wrongInput(q: Question): string | number {
  if (q.format === 'choice') return ((q.correctIndex ?? 0) + 1) % 4
  const a = q.accept
  switch (a.kind) {
    case 'exact':
      return `${a.num + a.den}/${a.den}`
    case 'approx':
      return String(Math.round((a.value + 1) * 1000) / 1000)
    case 'ratio':
      return [a.parts[0] + 1, ...a.parts.slice(1)].join(':')
    case 'text':
      return 'zzz'
  }
}

export function describeSweep(areas: AreaId[]): void {
  describe(`every topic, tier, difficulty and format: ${areas.join(', ')}`, () => {
    for (const topic of MATHS_TOPICS.filter((t) => areas.includes(t.area))) {
      it(`${topic.id} generates valid, markable, reproducible questions`, () => {
        const tiers: Tier[] = topic.tier === 'higher' ? ['higher'] : ['foundation', 'higher']
        const failures: string[] = []
        const fail = (q: Question, why: string): void => {
          if (failures.length < 5) failures.push(`${q.id}: ${why} | ${q.prompt} → ${q.answer}`)
        }
        for (const tier of tiers) {
          for (const difficulty of DIFFICULTIES) {
            const prompts = new Set<string>()
            for (const format of topic.formats) {
              for (let seed = 1; seed <= SEEDS; seed++) {
                const opts = { tier, difficulty, format, seed }
                const q = generateQuestion(topic.id, opts)
                const problems = validateQuestion(q)
                if (problems.length > 0) fail(q, problems.join('; '))
                if (q.id !== `${topic.id}:${tier}:${difficulty}:${format}:${seed}`) fail(q, 'unexpected id')
                if (q.topicId !== topic.id || q.area !== topic.area || q.tier !== tier || q.difficulty !== difficulty || q.format !== format) fail(q, 'fields do not match the request')
                const right = q.format === 'choice' ? (q.correctIndex as number) : q.answer
                const marked = checkAnswer(q, right)
                if (!marked.correct) fail(q, 'own answer marked wrong')
                if (marked.expected !== q.answer) fail(q, 'expected is not the answer')
                if (checkAnswer(q, wrongInput(q)).correct) fail(q, `wrong input ${wrongInput(q)} marked right`)
                if (q.format !== 'choice' && checkAnswer(q, '').correct) fail(q, 'empty input marked right')
                // A question that asks for simplest form must refuse the same value unsimplified.
                if (q.format === 'numeric' && /simplest form/i.test(q.prompt) && q.accept.kind === 'exact' && Math.abs(q.accept.num) < 1e6) {
                  const { num, den } = q.accept
                  const loose = `${num < 0 ? '-' : ''}${Math.abs(num) * 2}/${Math.abs(den) * 2}`
                  if (checkAnswer(q, loose).reason !== 'not-simplest') fail(q, `unsimplified ${loose} was not refused`)
                }
                if (q.format === 'written' && (q.marks < 2 || q.marks > 5)) fail(q, `written question worth ${q.marks} marks`)
                if (q.format === 'choice' && q.options?.some((o, i) => i !== q.correctIndex && checkAnswer({ ...q, format: 'numeric' }, o).correct)) fail(q, 'a wrong option would be marked right if typed')
                if (JSON.stringify(generateQuestion(topic.id, opts)) !== JSON.stringify(q)) fail(q, 'not reproducible')
                prompts.add(q.prompt)
              }
            }
            // Each difficulty should offer real variety, not a handful of prompts.
            if (prompts.size < 20) failures.push(`${topic.id} ${tier} d${difficulty}: only ${prompts.size} distinct prompts in ${SEEDS} seeds`)
          }
        }
        expect(failures).toEqual([])
      })
    }
  })
}
