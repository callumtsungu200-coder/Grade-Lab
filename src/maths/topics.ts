/* The catalogue of GCSE Mathematics topics the engine can generate.

   Topic ids are stable: student progress is keyed on them, so an id is never
   renamed once shipped. Each topic has a generator (in gen/) that produces
   three genuinely different question shapes, one per difficulty. Every topic
   can be asked as a typed answer, as multiple choice and as a written
   multi-mark question. */

import { ALGEBRA_TOPICS } from './gen/algebra'
import { GEOMETRY_TOPICS } from './gen/geometry'
import type { Gen } from './gen/helpers'
import { NUMBER_TOPICS } from './gen/number'
import { PROBABILITY_TOPICS, STATISTICS_TOPICS } from './gen/probstats'
import { RATIO_TOPICS } from './gen/ratio'
import type { Format, MathsTopic, Tier } from './types'

/** A topic as declared next to its generator. */
export interface TopicDef extends Omit<MathsTopic, 'formats'> {
  gen: Gen
  formats?: Format[]
}

const DEFS: TopicDef[] = [...NUMBER_TOPICS, ...ALGEBRA_TOPICS, ...RATIO_TOPICS, ...GEOMETRY_TOPICS, ...PROBABILITY_TOPICS, ...STATISTICS_TOPICS]

export const MATHS_TOPICS: MathsTopic[] = DEFS.map(({ id, name, area, tier, summary, formats }) => ({
  id,
  name,
  area,
  tier,
  summary,
  formats: formats ?? ['numeric', 'choice', 'written'],
}))

/** Internal: topic id → generator. */
export const GENERATORS: Record<string, Gen> = Object.fromEntries(DEFS.map((t) => [t.id, t.gen]))

const BY_ID = new Map(MATHS_TOPICS.map((t) => [t.id, t]))

export function getTopic(id: string): MathsTopic | undefined {
  return BY_ID.get(id)
}

/** The topics available at a tier. Foundation leaves out Higher-only topics. */
export function topicsFor(tier: Tier): MathsTopic[] {
  return MATHS_TOPICS.filter((t) => tier === 'higher' || t.tier === 'both')
}
