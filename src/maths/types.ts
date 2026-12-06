/* Shared types for the GCSE Mathematics question engine (see index.ts).
   Everything here is plain data: a Question can be stored, sent over the
   wire or compared with a deep equal. */

export type Tier = 'foundation' | 'higher'
/** 1 = fluency, 2 = standard, 3 = stretch / problem solving. */
export type Difficulty = 1 | 2 | 3
export type AreaId = 'number' | 'algebra' | 'ratio' | 'geometry' | 'probability' | 'statistics'
export type Format = 'numeric' | 'choice' | 'written'

export interface MathsTopic {
  /** Stable kebab-case id. Never renamed once shipped: progress is keyed on it. */
  id: string
  name: string
  area: AreaId
  /** 'higher' = Higher tier only. */
  tier: 'both' | 'higher'
  /** One plain sentence: what the student practises. */
  summary: string
  formats: Format[]
}

export interface WorkedSolution {
  /** Ordered method steps, one line each, with the question's own numbers. */
  steps: string[]
  /** One or two sentences on why the method works. */
  explanation: string
  /** One to three mistakes specific to this question type. */
  commonMistakes: string[]
}

/** How a typed answer is marked. */
export type AcceptSpec =
  /** Exact rational: equivalent fractions, decimals and mixed numbers all match. */
  | { kind: 'exact'; num: number; den: number }
  /** Rounded answer: matches when the input rounds to the same value at dp / sf. */
  | { kind: 'approx'; value: number; dp?: number; sf?: number }
  /** A ratio such as 2:3:5, in exactly this form. */
  | { kind: 'ratio'; parts: number[] }
  /** Case- and space-insensitive text match against a list of accepted forms. */
  | { kind: 'text'; accepted: string[] }

export interface Question {
  /** `${topicId}:${tier}:${difficulty}:${format}:${seed}` */
  id: string
  topicId: string
  area: AreaId
  tier: Tier
  difficulty: Difficulty
  format: Format
  /** Plain text with Unicode maths. No LaTeX, no HTML. */
  prompt: string
  /** 'choice' only: exactly four distinct options. */
  options?: string[]
  /** 'choice' only. */
  correctIndex?: number
  /** The final answer as displayed, with its unit if it has one. */
  answer: string
  accept: AcceptSpec
  /** 1 to 5. */
  marks: number
  /** 'written': one line per mark. Otherwise a single line. */
  markScheme: string[]
  solution: WorkedSolution
  generated: true
}

export interface GenerateOptions {
  tier: Tier
  difficulty: Difficulty
  format?: Format
  seed: number
}

export interface SetOptions {
  topicIds: string[]
  tier: Tier
  difficulty: Difficulty | 'rising' | 'mixed'
  count: number
  seed: number
  formats?: Format[]
}
