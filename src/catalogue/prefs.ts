/* A student's subjects, and the exam board and tier for each one.

   Pure functions over StudyPrefs, plus the copy kept on this device. The
   account copy lives in its own Supabase table (see supabase-study.sql and
   studySync.ts); it is never mixed into the flashcard progress blob.

   Nothing here deletes progress. Flashcard marks are stored per deck, so
   changing board or removing a subject only changes what is shown, and a
   removed subject moves to `previous`, from where it can be put back. */

import { CATALOGUE } from './catalogue'
import type { AnyBoardId, Offering, StudyChoice, StudyPrefs, StudySubject, Tier } from './types'

const KEY = 'gradelab-study-prefs-v1'

/** Combined science and the three separate sciences are alternatives. */
export const COMBINED_ID = 'combined-science'
export const SEPARATE_IDS = ['biology', 'chemistry', 'physics']

export function emptyPrefs(): StudyPrefs {
  return { v: 1, onboardedAt: null, subjects: {}, previous: {}, updatedAt: 0 }
}

export function findSubject(id: string, catalogue: StudySubject[] = CATALOGUE): StudySubject | undefined {
  return catalogue.find((s) => s.id === id)
}

export function findOffering(subjectId: string, code: string, catalogue: StudySubject[] = CATALOGUE): Offering | undefined {
  return findSubject(subjectId, catalogue)?.offerings.find((o) => o.code === code)
}

/** Boards that offer this subject, in catalogue order, without repeats. */
export function boardsFor(subject: StudySubject): AnyBoardId[] {
  return [...new Set(subject.offerings.map((o) => o.board))]
}

function isTier(x: unknown): x is Tier {
  return x === 'foundation' || x === 'higher'
}

function cleanChoice(subjectId: string, raw: unknown, catalogue: StudySubject[]): StudyChoice | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.code !== 'string') return null
  const offering = findOffering(subjectId, r.code, catalogue)
  if (!offering) return null
  const choice: StudyChoice = {
    code: offering.code,
    board: offering.board,
    addedAt: typeof r.addedAt === 'number' && Number.isFinite(r.addedAt) ? r.addedAt : 0,
  }
  if (offering.tiered && isTier(r.tier)) choice.tier = r.tier
  return choice
}

/** Preferences read from storage or the network are untrusted: keep only
    what matches the catalogue, and drop everything else. */
export function sanitisePrefs(raw: unknown, catalogue: StudySubject[] = CATALOGUE): StudyPrefs {
  const out = emptyPrefs()
  if (!raw || typeof raw !== 'object') return out
  const r = raw as Record<string, unknown>
  if (typeof r.onboardedAt === 'number' && Number.isFinite(r.onboardedAt)) out.onboardedAt = r.onboardedAt
  if (typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt)) out.updatedAt = r.updatedAt
  if (r.subjects && typeof r.subjects === 'object') {
    for (const [id, c] of Object.entries(r.subjects as Record<string, unknown>)) {
      const choice = cleanChoice(id, c, catalogue)
      if (choice) out.subjects[id] = choice
    }
  }
  if (r.previous && typeof r.previous === 'object') {
    for (const [id, c] of Object.entries(r.previous as Record<string, unknown>)) {
      if (out.subjects[id]) continue
      const choice = cleanChoice(id, c, catalogue)
      if (!choice) continue
      const removedAt = (c as Record<string, unknown>).removedAt
      out.previous[id] = { ...choice, removedAt: typeof removedAt === 'number' && Number.isFinite(removedAt) ? removedAt : 0 }
    }
  }
  // Combined and separate sciences cannot both be current.
  if (out.subjects[COMBINED_ID]) {
    for (const id of SEPARATE_IDS) {
      const c = out.subjects[id]
      if (c) {
        out.previous[id] = { ...c, removedAt: out.updatedAt }
        delete out.subjects[id]
      }
    }
  }
  return out
}

export function loadLocalPrefs(): StudyPrefs {
  try {
    return sanitisePrefs(JSON.parse(localStorage.getItem(KEY) || 'null'))
  } catch {
    return emptyPrefs()
  }
}

export function saveLocalPrefs(prefs: StudyPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs))
  } catch {
    /* storage full or blocked: the in-memory copy still works this session */
  }
}

/** What to do with this device's copy and the account's copy.

    `base` is the `updatedAt` of the account copy this device last agreed
    with, or null when this device has never synced with this account.

    - No account copy yet: this device's copy goes up, if it has one.
    - This device has never synced and the account already has choices: the
      account wins. Answers given on a new device while the account could not
      be reached must not replace what the student chose before.
    - The account copy has not changed since the last sync: this device's
      changes go up.
    - Both changed: the later change wins, and the account wins a tie. */
export function reconcilePrefs(local: StudyPrefs, cloud: StudyPrefs, base: number | null): { prefs: StudyPrefs; push: boolean } {
  if (cloud.updatedAt <= 0) return { prefs: local, push: local.updatedAt > 0 }
  if (base === null) return { prefs: cloud, push: false }
  if (local.updatedAt > cloud.updatedAt) return { prefs: local, push: true }
  return { prefs: cloud, push: false }
}

/** Between this device and the account, the copy changed most recently wins. */
export function newerPrefs(a: StudyPrefs, b: StudyPrefs): StudyPrefs {
  return b.updatedAt > a.updatedAt ? b : a
}

function moveToPrevious(prefs: StudyPrefs, id: string, now: number): void {
  const cur = prefs.subjects[id]
  if (!cur) return
  prefs.previous[id] = { ...cur, removedAt: now }
  delete prefs.subjects[id]
}

function copy(prefs: StudyPrefs, now: number): StudyPrefs {
  return { ...prefs, subjects: { ...prefs.subjects }, previous: { ...prefs.previous }, updatedAt: now }
}

/** Add a subject, or change its board. `code` is the offering's specification
    code. The tier is kept when the new qualification is tiered too. Unknown
    subjects and codes leave the preferences unchanged. */
export function setSubject(
  prefs: StudyPrefs,
  subjectId: string,
  code: string,
  now: number,
  tier?: Tier,
  catalogue: StudySubject[] = CATALOGUE,
): StudyPrefs {
  const offering = findOffering(subjectId, code, catalogue)
  if (!offering) return prefs
  const next = copy(prefs, now)
  const before = next.subjects[subjectId] ?? next.previous[subjectId]
  const choice: StudyChoice = { code: offering.code, board: offering.board, addedAt: next.subjects[subjectId]?.addedAt ?? now }
  const keepTier = tier ?? before?.tier
  if (offering.tiered && keepTier) choice.tier = keepTier
  next.subjects[subjectId] = choice
  delete next.previous[subjectId]
  if (subjectId === COMBINED_ID) SEPARATE_IDS.forEach((id) => moveToPrevious(next, id, now))
  else if (SEPARATE_IDS.includes(subjectId)) moveToPrevious(next, COMBINED_ID, now)
  return next
}

/** Set or clear the tier of a current subject. Ignored for untiered qualifications. */
export function setTier(prefs: StudyPrefs, subjectId: string, tier: Tier | undefined, now: number, catalogue: StudySubject[] = CATALOGUE): StudyPrefs {
  const cur = prefs.subjects[subjectId]
  if (!cur) return prefs
  const offering = findOffering(subjectId, cur.code, catalogue)
  if (!offering || !offering.tiered) return prefs
  const next = copy(prefs, now)
  const choice: StudyChoice = { code: cur.code, board: cur.board, addedAt: cur.addedAt }
  if (tier) choice.tier = tier
  next.subjects[subjectId] = choice
  return next
}

/** Take a subject off the list. Its choice is remembered and its progress is untouched. */
export function removeSubject(prefs: StudyPrefs, subjectId: string, now: number): StudyPrefs {
  if (!prefs.subjects[subjectId]) return prefs
  const next = copy(prefs, now)
  moveToPrevious(next, subjectId, now)
  return next
}

/** Put a removed subject back with the board and tier it had. */
export function restoreSubject(prefs: StudyPrefs, subjectId: string, now: number, catalogue: StudySubject[] = CATALOGUE): StudyPrefs {
  const old = prefs.previous[subjectId]
  if (!old) return prefs
  return setSubject(prefs, subjectId, old.code, now, old.tier, catalogue)
}

export function markOnboarded(prefs: StudyPrefs, now: number): StudyPrefs {
  return { ...copy(prefs, now), onboardedAt: now }
}

export interface ChosenSubject {
  subject: StudySubject
  offering: Offering
  choice: StudyChoice
}

/** Current subjects with their catalogue entries, in catalogue order. */
export function chosenSubjects(prefs: StudyPrefs, catalogue: StudySubject[] = CATALOGUE): ChosenSubject[] {
  const out: ChosenSubject[] = []
  for (const subject of catalogue) {
    const choice = prefs.subjects[subject.id]
    if (!choice) continue
    const offering = subject.offerings.find((o) => o.code === choice.code)
    if (offering) out.push({ subject, offering, choice })
  }
  return out
}

export interface StudyView {
  /** Deck ids to show, or null to show every deck (nothing chosen yet). */
  deckIds: string[] | null
  /** Decks where separate-science-only cards are hidden (combined science). */
  combinedOnly: string[]
  /** Chosen subjects Grade Lab has no deck for on the chosen board. */
  withoutContent: ChosenSubject[]
  /** The chosen tier for each deck shown, where one was given. */
  tierByDeck: Record<string, Tier>
}

/** What the app shows for these preferences. `deckOrder` is the app's own
    deck order (SUBJECT_ORDER), which the result keeps. */
export function studyView(prefs: StudyPrefs, deckOrder: string[], catalogue: StudySubject[] = CATALOGUE): StudyView {
  const chosen = chosenSubjects(prefs, catalogue)
  if (!chosen.length) return { deckIds: null, combinedOnly: [], withoutContent: [], tierByDeck: {} }
  const show = new Set<string>()
  const combinedOnly: string[] = []
  const withoutContent: ChosenSubject[] = []
  const tierByDeck: Record<string, Tier> = {}
  for (const c of chosen) {
    const decks = (c.offering.content ?? []).filter((id) => deckOrder.includes(id))
    if (!decks.length) {
      withoutContent.push(c)
      continue
    }
    for (const id of decks) {
      show.add(id)
      if (c.offering.combinedOnly) combinedOnly.push(id)
      if (c.choice.tier) tierByDeck[id] = c.choice.tier
    }
  }
  return { deckIds: deckOrder.filter((id) => show.has(id)), combinedOnly, withoutContent, tierByDeck }
}

/** For someone who used Grade Lab before subjects could be chosen: the
    subjects whose decks they have marked cards in, on the board each deck
    was written for. Used to pre-select the first-run questions. */
export function prefsFromProgress(decksWithProgress: string[], now: number, catalogue: StudySubject[] = CATALOGUE): StudyPrefs {
  let prefs = emptyPrefs()
  for (const subject of catalogue) {
    if (subject.id === COMBINED_ID) continue
    const offering = subject.offerings.find((o) => (o.content ?? []).some((id) => decksWithProgress.includes(id)) && !o.combinedOnly)
    if (offering) prefs = setSubject(prefs, subject.id, offering.code, now, undefined, catalogue)
  }
  return prefs
}
