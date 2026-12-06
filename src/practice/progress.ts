/* Maths practice results, by topic.

   Counters only: how many questions were answered on a topic and how many
   were right, split by difficulty. Kept on this device, and in the
   account's `user_study.practice` column when signed in. Counters only ever
   grow, so two copies merge by taking the larger count per topic. */

export interface TopicResult {
  /** questions answered */
  n: number
  /** answered correctly */
  c: number
  /** [answered, correct] at difficulty 1, 2 and 3 */
  d: [[number, number], [number, number], [number, number]]
  /** last answered (ms) */
  at: number
}

export interface PracticeStore {
  v: 1
  topics: Record<string, TopicResult>
}

const KEY = 'gradelab-maths-practice-v1'
/** A topic needs this many answers before its accuracy means anything. */
export const MIN_ANSWERS = 4
/** Below this accuracy a topic is recommended for more practice. */
export const SECURE_PCT = 75

export function emptyStore(): PracticeStore {
  return { v: 1, topics: {} }
}

function count(x: unknown): number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0
}

function pair(x: unknown): [number, number] {
  const a = Array.isArray(x) ? x : []
  const n = count(a[0])
  return [n, Math.min(n, count(a[1]))]
}

/** Stored and downloaded copies are untrusted: keep only well-formed counters. */
export function sanitiseStore(raw: unknown): PracticeStore {
  const out = emptyStore()
  if (!raw || typeof raw !== 'object') return out
  const topics = (raw as Record<string, unknown>).topics
  if (!topics || typeof topics !== 'object') return out
  for (const [id, v] of Object.entries(topics as Record<string, unknown>)) {
    if (!v || typeof v !== 'object' || !/^[a-z0-9-]{1,80}$/.test(id)) continue
    const r = v as Record<string, unknown>
    const n = count(r.n)
    if (!n) continue
    const d = Array.isArray(r.d) ? r.d : []
    out.topics[id] = { n, c: Math.min(n, count(r.c)), d: [pair(d[0]), pair(d[1]), pair(d[2])], at: count(r.at) }
  }
  return out
}

export function loadStore(): PracticeStore {
  try {
    return sanitiseStore(JSON.parse(localStorage.getItem(KEY) || 'null'))
  } catch {
    return emptyStore()
  }
}

export function saveStore(store: PracticeStore): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {
    /* storage full or blocked */
  }
}

export interface Answered {
  topicId: string
  difficulty: 1 | 2 | 3
  correct: boolean
}

/** Add a finished set's answers. Returns a new store. */
export function recordAnswers(store: PracticeStore, answers: Answered[], now: number): PracticeStore {
  const topics = { ...store.topics }
  for (const a of answers) {
    const cur = topics[a.topicId]
    const d: TopicResult['d'] = cur ? [[...cur.d[0]], [...cur.d[1]], [...cur.d[2]]] : [[0, 0], [0, 0], [0, 0]]
    d[a.difficulty - 1][0] += 1
    if (a.correct) d[a.difficulty - 1][1] += 1
    topics[a.topicId] = { n: (cur?.n ?? 0) + 1, c: (cur?.c ?? 0) + (a.correct ? 1 : 0), d, at: now }
  }
  return { v: 1, topics }
}

/** Two copies of the same student's results: per topic, the one with more answers. */
export function mergeStores(a: PracticeStore, b: PracticeStore): PracticeStore {
  const topics = { ...a.topics }
  for (const [id, r] of Object.entries(b.topics)) {
    const cur = topics[id]
    if (!cur || r.n > cur.n || (r.n === cur.n && r.at > cur.at)) topics[id] = r
  }
  return { v: 1, topics }
}

export function sameStore(a: PracticeStore, b: PracticeStore): boolean {
  const ka = Object.keys(a.topics)
  if (ka.length !== Object.keys(b.topics).length) return false
  return ka.every((id) => b.topics[id] && b.topics[id].n === a.topics[id].n && b.topics[id].c === a.topics[id].c)
}

export function accuracy(r: TopicResult | undefined): number | null {
  return r && r.n ? Math.round((r.c / r.n) * 100) : null
}

export type TopicState = 'new' | 'started' | 'practise' | 'secure'

export function topicState(r: TopicResult | undefined): TopicState {
  if (!r || !r.n) return 'new'
  if (r.n < MIN_ANSWERS) return 'started'
  return (r.c / r.n) * 100 >= SECURE_PCT ? 'secure' : 'practise'
}

export interface Recommendation {
  topicId: string
  reason: string
}

/** What to practise next from `topicIds` (the topics for the student's
    tier, in teaching order): the weakest topics with enough answers to
    judge first, then ones barely started, then ones not tried. */
export function recommend(store: PracticeStore, topicIds: string[], limit = 3): Recommendation[] {
  const out: Recommendation[] = []
  const weak = topicIds
    .filter((id) => topicState(store.topics[id]) === 'practise')
    .sort((x, y) => store.topics[x].c / store.topics[x].n - store.topics[y].c / store.topics[y].n)
  for (const id of weak) {
    const r = store.topics[id]
    out.push({ topicId: id, reason: `${r.c} of ${r.n} right so far` })
  }
  for (const id of topicIds) {
    if (topicState(store.topics[id]) === 'started') out.push({ topicId: id, reason: 'Only a few questions answered' })
  }
  for (const id of topicIds) {
    if (topicState(store.topics[id]) === 'new') out.push({ topicId: id, reason: 'Not tried yet' })
  }
  return out.slice(0, limit)
}
