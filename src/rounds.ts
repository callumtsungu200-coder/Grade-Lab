/* Mixed question rounds — builds a quiz that mixes question types from the
   flashcard bank:
     mc     multiple choice (the card's answer among other cards' answers)
     tf     true or false (the question with an answer that may be wrong)
     type   type the answer (only cards with a short answer)
     match  match four questions to their answers
   Marking is exact, so typed answers are compared after normalising case,
   punctuation, accents and filler words. */

import { shuffle, distractorsFor } from './quiz.js'

export interface RoundCard {
  id: string
  q: string
  a: string
  code: string
  topicName?: string
}

interface Base {
  id: string
  topicName?: string
  /** Every card this question uses (a match uses four). */
  cardIds: string[]
}
export interface McQuestion extends Base {
  type: 'mc'
  q: string
  options: string[]
  correct: string
}
export interface TfQuestion extends Base {
  type: 'tf'
  q: string
  shown: string
  isTrue: boolean
  correct: string
}
export interface TypeQuestion extends Base {
  type: 'type'
  q: string
  correct: string
}
export interface MatchQuestion extends Base {
  type: 'match'
  pairs: { id: string; q: string; a: string }[]
  /** The pairs' answers, shuffled. */
  answers: string[]
}
export type RoundQuestion = McQuestion | TfQuestion | TypeQuestion | MatchQuestion

const MATCH_PAIRS = 4
const MATCH_MAX_LEN = 90 // longer answers don't fit a match tile
const TYPE_MAX_LEN = 28
const TYPE_MAX_WORDS = 4
const FILLER = new Set(['a', 'an', 'the', 'and'])

/** Lower-case, strip accents and punctuation, drop filler words. */
export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((w) => w && !FILLER.has(w))
    .join(' ')
}

/** Accepted forms of an answer: in full, and without bracketed notes. */
function acceptedForms(answer: string): string[] {
  const full = normalizeAnswer(answer)
  const bare = normalizeAnswer(answer.replace(/\([^)]*\)/g, ' '))
  return [...new Set([bare, full])].filter(Boolean)
}

export function isTypedCorrect(input: string, answer: string): boolean {
  const typed = normalizeAnswer(input)
  return !!typed && acceptedForms(answer).includes(typed)
}

/** Short enough to type exactly: a word, a number or a short phrase. */
export function isTypeable(card: RoundCard): boolean {
  const [bare] = acceptedForms(card.a)
  if (!bare || /[;:]/.test(card.a)) return false
  return bare.length <= TYPE_MAX_LEN && bare.split(' ').length <= TYPE_MAX_WORDS
}

function mc(card: RoundCard, cards: RoundCard[]): McQuestion {
  const options = shuffle([card.a, ...distractorsFor(card, cards)])
  return { type: 'mc', id: card.id, cardIds: [card.id], q: card.q, topicName: card.topicName, options, correct: card.a }
}

function tf(card: RoundCard, cards: RoundCard[]): TfQuestion {
  const [wrong] = distractorsFor(card, cards, 1)
  const isTrue = !wrong || Math.random() < 0.5
  return {
    type: 'tf',
    id: card.id,
    cardIds: [card.id],
    q: card.q,
    topicName: card.topicName,
    shown: isTrue ? card.a : wrong,
    isTrue,
    correct: card.a,
  }
}

/** Three partners for `card` with different questions and answers that fit a tile. */
function matchPartners(card: RoundCard, cards: RoundCard[], used: Set<string>): RoundCard[] | null {
  if (card.a.length > MATCH_MAX_LEN) return null
  const fits = (c: RoundCard) => c.id !== card.id && !used.has(c.id) && c.a.length <= MATCH_MAX_LEN
  const sameTopic = cards.filter((c) => fits(c) && c.code === card.code)
  const pool = sameTopic.length >= MATCH_PAIRS - 1 ? sameTopic : cards.filter(fits)
  const answers = new Set([card.a])
  const questions = new Set([card.q])
  const partners: RoundCard[] = []
  for (const c of shuffle(pool)) {
    if (answers.has(c.a) || questions.has(c.q)) continue
    answers.add(c.a)
    questions.add(c.q)
    partners.push(c)
    if (partners.length === MATCH_PAIRS - 1) return partners
  }
  return null
}

// Build up to `count` questions of mixed types from `cards`.
export function buildRound(
  cards: RoundCard[],
  count: number,
  { excludeIds }: { excludeIds?: Set<string> | null } = {},
): RoundQuestion[] {
  const all = cards.filter((c) => c.q && c.a)
  let pool = all

  // Skip already-answered questions if asked and enough remain.
  if (excludeIds && excludeIds.size) {
    const fresh = pool.filter((c) => !excludeIds.has(c.id))
    if (fresh.length >= 4) pool = fresh
  }

  const chosen: RoundCard[] = shuffle(pool).slice(0, Math.min(count, pool.length))
  const maxType = Math.ceil(chosen.length / 4)
  const maxMatch = Math.max(1, Math.floor(chosen.length / 5))
  const chosenIds = chosen.map((c) => c.id)
  const usedInMatch = new Set<string>()
  let typed = 0
  let matched = 0

  return chosen.map((card, i) => {
    if (typed < maxType && isTypeable(card)) {
      typed++
      return { type: 'type', id: card.id, cardIds: [card.id], q: card.q, topicName: card.topicName, correct: card.a }
    }
    // Otherwise cycle: multiple choice, true/false, multiple choice, match.
    const slot = i % 4
    if (slot === 3 && matched < maxMatch) {
      // Prefer partners that aren't questions in this round themselves.
      const partners =
        matchPartners(card, all, new Set([...usedInMatch, ...chosenIds])) ?? matchPartners(card, all, usedInMatch)
      if (partners) {
        matched++
        const pairs = [card, ...partners].map((c) => ({ id: c.id, q: c.q, a: c.a }))
        pairs.forEach((p) => usedInMatch.add(p.id))
        return {
          type: 'match',
          id: card.id,
          cardIds: pairs.map((p) => p.id),
          topicName: card.topicName,
          pairs: shuffle(pairs),
          answers: shuffle(pairs.map((p) => p.a)),
        }
      }
    }
    return slot === 1 ? tf(card, all) : mc(card, all)
  })
}
