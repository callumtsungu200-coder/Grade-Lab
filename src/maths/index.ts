/* GCSE Mathematics question engine: public API.

   A pure, framework-free generator of original practice questions. Every
   question comes from a seeded pseudo-random stream (no Math.random, no
   clock), carries a full worked solution, and is checked twice before it is
   returned: the generator's own verify() re-derives the answer by a
   different route, and validateQuestion checks the structure. The questions
   are generated practice, not exam-board material, and are flagged with
   `generated: true` so the interface can label them. */

export type { AcceptSpec, AreaId, Difficulty, Format, MathsTopic, Question, Tier, WorkedSolution } from './types'
export { MATHS_TOPICS, getTopic, topicsFor } from './topics'
export { generateQuestion, buildSet } from './engine'
export { checkAnswer, parseNumber, validateQuestion } from './check'
export type { CheckReason } from './check'
