import { describe, expect, it } from 'vitest'
import { SUBJECTS, SUBJECT_ORDER } from '../subjects.js'
import { BOARD_IDS } from './boards'
import { CATALOGUE } from './catalogue'
import {
  COMBINED_ID,
  boardsFor,
  chosenSubjects,
  emptyPrefs,
  findSubject,
  markOnboarded,
  newerPrefs,
  reconcilePrefs,
  prefsFromProgress,
  removeSubject,
  restoreSubject,
  sanitisePrefs,
  setSubject,
  setTier,
  studyView,
} from './prefs'

const boardsOf = (id: string) => boardsFor(findSubject(id)!)

describe('the catalogue', () => {
  it('gives every subject a unique id and every offering a unique code within it', () => {
    const ids = CATALOGUE.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const s of CATALOGUE) {
      const codes = s.offerings.map((o) => o.code)
      expect(new Set(codes).size, s.id).toBe(codes.length)
      expect(s.offerings.length, s.id).toBeGreaterThan(0)
    }
  })

  it('links every supported-board offering to that board’s own site, over https', () => {
    const host = { aqa: 'www.aqa.org.uk', edexcel: 'qualifications.pearson.com', ocr: 'www.ocr.org.uk' } as const
    for (const s of CATALOGUE) {
      for (const o of s.offerings) {
        const url = new URL(o.url)
        expect(url.protocol).toBe('https:')
        if (o.board !== 'eduqas') {
          expect(url.hostname, `${s.id} ${o.code}`).toBe(host[o.board])
          expect(o.verified, `${s.id} ${o.code}`).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        }
      }
    }
  })

  it('only points at decks that exist, and covers every existing deck', () => {
    const used = new Set<string>()
    for (const s of CATALOGUE) {
      for (const o of s.offerings) {
        for (const id of o.content ?? []) {
          expect(SUBJECTS[id], `${s.id} ${o.code} -> ${id}`).toBeTruthy()
          used.add(id)
        }
      }
    }
    expect(SUBJECT_ORDER.filter((id: string) => !used.has(id))).toEqual([])
  })

  it('labels each deck with the specification it was written for', () => {
    for (const s of CATALOGUE) {
      for (const o of s.offerings) {
        if (o.combinedOnly || o.board === 'eduqas') continue
        for (const id of o.content ?? []) expect(SUBJECTS[id].spec, id).toContain(o.code)
      }
    }
  })

  it('does not claim a subject for a board that does not offer it', () => {
    for (const id of ['french', 'german', 'spanish']) expect(boardsOf(id)).toEqual(['aqa', 'edexcel'])
    for (const id of ['latin', 'classical-greek', 'classical-civilisation', 'ancient-history']) expect(boardsOf(id)).toEqual(['ocr'])
    expect(boardsOf('economics')).toEqual(['aqa', 'ocr'])
    expect(boardsOf('sociology')).toEqual(['aqa'])
    expect(boardsOf('astronomy')).toEqual(['edexcel'])
    expect(boardsOf('media-studies')).not.toContain('edexcel')
    const everyBoard = ['maths', 'english-language', 'english-literature', 'biology', 'chemistry', 'physics', 'combined-science', 'computer-science', 'history', 'geography']
    for (const id of everyBoard) expect(boardsOf(id), id).toEqual(BOARD_IDS)
  })

  it('keeps combined science separate from the three sciences, and tiered', () => {
    const combined = findSubject(COMBINED_ID)!
    expect(combined.offerings.every((o) => o.tiered)).toBe(true)
    expect(combined.offerings.map((o) => o.code)).toEqual(['8464', '8465', '1SC0', 'J250', 'J260'])
  })

  it('marks tiers where the boards have them', () => {
    const tiered = (id: string) => findSubject(id)!.offerings.filter((o) => o.board !== 'eduqas').every((o) => o.tiered)
    for (const id of ['maths', 'biology', 'french', 'german', 'spanish', 'statistics']) expect(tiered(id), id).toBe(true)
    for (const id of ['english-language', 'history', 'computer-science', 'latin']) {
      expect(findSubject(id)!.offerings.some((o) => o.tiered), id).toBe(false)
    }
  })
})

describe('study preferences', () => {
  it('lets each subject have its own board', () => {
    let p = emptyPrefs()
    p = setSubject(p, 'maths', '1MA1', 1, 'higher')
    p = setSubject(p, 'biology', '8461', 2)
    p = setSubject(p, 'computer-science', 'J277', 3)
    expect(chosenSubjects(p).map((c) => [c.subject.id, c.choice.board])).toEqual([
      ['maths', 'edexcel'],
      ['biology', 'aqa'],
      ['computer-science', 'ocr'],
    ])
    expect(p.subjects.maths.tier).toBe('higher')
    expect(p.updatedAt).toBe(3)
  })

  it('ignores a board that does not offer the subject', () => {
    const p = setSubject(emptyPrefs(), 'french', 'J560', 1)
    expect(p.subjects.french).toBeUndefined()
    expect(setSubject(emptyPrefs(), 'not-a-subject', '8300', 1)).toEqual(emptyPrefs())
  })

  it('keeps the tier when the board changes, and drops it for an untiered qualification', () => {
    let p = setSubject(emptyPrefs(), 'maths', '1MA1', 1, 'foundation')
    p = setSubject(p, 'maths', '8300', 2)
    expect(p.subjects.maths).toMatchObject({ code: '8300', board: 'aqa', tier: 'foundation', addedAt: 1 })
    p = setSubject(emptyPrefs(), 'history', '1HI0', 1, 'higher')
    expect(p.subjects.history.tier).toBeUndefined()
    expect(setTier(p, 'history', 'higher', 2)).toBe(p)
  })

  it('sets and clears a tier', () => {
    let p = setSubject(emptyPrefs(), 'maths', 'J560', 1)
    p = setTier(p, 'maths', 'higher', 2)
    expect(p.subjects.maths.tier).toBe('higher')
    p = setTier(p, 'maths', undefined, 3)
    expect(p.subjects.maths.tier).toBeUndefined()
  })

  it('treats combined science and the separate sciences as alternatives', () => {
    let p = emptyPrefs()
    for (const [id, code] of [['biology', '8461'], ['chemistry', '8462'], ['physics', '8463']]) p = setSubject(p, id, code, 1)
    p = setSubject(p, COMBINED_ID, '8464', 2, 'higher')
    expect(Object.keys(p.subjects)).toEqual([COMBINED_ID])
    expect(Object.keys(p.previous).sort()).toEqual(['biology', 'chemistry', 'physics'])
    p = setSubject(p, 'physics', '1PH0', 3)
    expect(Object.keys(p.subjects)).toEqual(['physics'])
    expect(p.previous[COMBINED_ID].code).toBe('8464')
  })

  it('remembers a removed subject and puts it back as it was', () => {
    let p = setSubject(emptyPrefs(), 'maths', 'J560', 1, 'higher')
    p = removeSubject(p, 'maths', 5)
    expect(p.subjects.maths).toBeUndefined()
    expect(p.previous.maths).toMatchObject({ code: 'J560', tier: 'higher', removedAt: 5 })
    p = restoreSubject(p, 'maths', 9)
    expect(p.subjects.maths).toMatchObject({ code: 'J560', board: 'ocr', tier: 'higher' })
    expect(p.previous.maths).toBeUndefined()
  })

  it('never changes the preferences it was given', () => {
    const a = setSubject(emptyPrefs(), 'maths', '1MA1', 1)
    const frozen = JSON.stringify(a)
    setSubject(a, 'biology', '8461', 2)
    removeSubject(a, 'maths', 3)
    setTier(a, 'maths', 'higher', 4)
    markOnboarded(a, 5)
    expect(JSON.stringify(a)).toBe(frozen)
  })

  it('drops anything in stored preferences that does not match the catalogue', () => {
    const clean = sanitisePrefs({
      v: 1,
      onboardedAt: 7,
      updatedAt: 8,
      subjects: {
        maths: { code: '1MA1', board: 'ocr', tier: 'higher', addedAt: 1 },
        french: { code: 'J560', board: 'ocr' },
        history: { code: '1HI0', tier: 'higher' },
        made_up: { code: 'x' },
        biology: 'aqa',
      },
      previous: { maths: { code: '8300' }, geography: { code: '8035', removedAt: 3 } },
    })
    expect(Object.keys(clean.subjects).sort()).toEqual(['history', 'maths'])
    expect(clean.subjects.maths).toEqual({ code: '1MA1', board: 'edexcel', tier: 'higher', addedAt: 1 })
    expect(clean.subjects.history.tier).toBeUndefined()
    expect(Object.keys(clean.previous)).toEqual(['geography'])
    expect(clean.onboardedAt).toBe(7)
    for (const junk of [null, 'x', 42, [], { subjects: 'no' }]) expect(sanitisePrefs(junk)).toEqual(emptyPrefs())
  })

  it('takes the more recently changed copy', () => {
    const older = setSubject(emptyPrefs(), 'maths', '1MA1', 1)
    const newer = setSubject(emptyPrefs(), 'maths', '8300', 2)
    expect(newerPrefs(older, newer)).toBe(newer)
    expect(newerPrefs(newer, older)).toBe(newer)
  })
})

describe('what the app shows', () => {
  it('shows every deck until subjects are chosen', () => {
    expect(studyView(emptyPrefs(), SUBJECT_ORDER).deckIds).toBeNull()
  })

  it('shows a deck only when the chosen board is the one it was written for', () => {
    let p = setSubject(emptyPrefs(), 'maths', '1MA1', 1, 'foundation')
    p = setSubject(p, 'biology', '1BI0', 1)
    p = setSubject(p, 'french', '8652', 1)
    const v = studyView(p, SUBJECT_ORDER)
    expect(v.deckIds).toEqual(['maths'])
    expect(v.tierByDeck).toEqual({ maths: 'foundation' })
    expect(v.withoutContent.map((c) => `${c.subject.id}:${c.offering.code}`)).toEqual(['biology:1BI0', 'french:8652'])
  })

  it('moves a subject out of the decks when its board changes, without touching anything else', () => {
    let p = setSubject(emptyPrefs(), 'maths', '1MA1', 1)
    p = setSubject(p, 'history', '1HI0', 1)
    expect(studyView(p, SUBJECT_ORDER).deckIds).toEqual(['maths', 'history'])
    p = setSubject(p, 'maths', '8300', 2)
    const v = studyView(p, SUBJECT_ORDER)
    expect(v.deckIds).toEqual(['history'])
    expect(v.withoutContent.map((c) => c.offering.code)).toEqual(['8300'])
  })

  it('builds AQA Trilogy from the three science decks with separate-only cards hidden', () => {
    const p = setSubject(emptyPrefs(), COMBINED_ID, '8464', 1, 'higher')
    const v = studyView(p, SUBJECT_ORDER)
    expect(v.deckIds).toEqual(['biology', 'chemistry', 'physics'])
    expect([...v.combinedOnly].sort()).toEqual(['biology', 'chemistry', 'physics'])
    expect(v.tierByDeck.physics).toBe('higher')
    const triple = studyView(setSubject(emptyPrefs(), 'biology', '8461', 1), SUBJECT_ORDER)
    expect(triple.combinedOnly).toEqual([])
  })

  it('has no deck for combined science on the other boards and says so', () => {
    const v = studyView(setSubject(emptyPrefs(), COMBINED_ID, 'J250', 1), SUBJECT_ORDER)
    expect(v.deckIds).toEqual([])
    expect(v.withoutContent).toHaveLength(1)
  })

  it('pre-fills an existing student’s subjects from the decks they have used', () => {
    const p = prefsFromProgress(['maths', 'biology', 'media-studies', 'spanish'], 4)
    expect(Object.fromEntries(Object.entries(p.subjects).map(([id, c]) => [id, c.code]))).toEqual({
      maths: '1MA1',
      biology: '8461',
      'media-studies': 'Eduqas Media Studies',
      spanish: '8692',
    })
    expect(p.onboardedAt).toBeNull()
    expect(studyView(p, SUBJECT_ORDER).deckIds).toEqual(['maths', 'biology', 'media-studies', 'spanish'])
  })
})

describe('reconcilePrefs: this device against the account', () => {
  const at = (t: number, onboarded = true) => ({ ...emptyPrefs(), updatedAt: t, onboardedAt: onboarded && t ? t : null })
  it('new account, nothing saved anywhere: nothing to send', () => {
    const local = emptyPrefs()
    expect(reconcilePrefs(local, emptyPrefs(), null)).toEqual({ prefs: local, push: false })
  })
  it('new account, first answers on this device: they go up', () => {
    const local = at(100)
    expect(reconcilePrefs(local, emptyPrefs(), null)).toEqual({ prefs: local, push: true })
  })
  it('new device, existing account: the account wins even over newer local answers', () => {
    const cloud = at(100)
    expect(reconcilePrefs(at(500), cloud, null)).toEqual({ prefs: cloud, push: false })
    expect(reconcilePrefs(emptyPrefs(), cloud, null)).toEqual({ prefs: cloud, push: false })
  })
  it('existing device, account unchanged: local changes go up', () => {
    const local = at(200)
    expect(reconcilePrefs(local, at(100), 100)).toEqual({ prefs: local, push: true })
  })
  it('existing device, nothing changed: nothing is sent', () => {
    const cloud = at(100)
    expect(reconcilePrefs(at(100), cloud, 100)).toEqual({ prefs: cloud, push: false })
  })
  it('another device changed the account: the later change wins, the account wins a tie', () => {
    const cloud = at(300)
    expect(reconcilePrefs(at(200), cloud, 100)).toEqual({ prefs: cloud, push: false })
    expect(reconcilePrefs(at(300), cloud, 100)).toEqual({ prefs: cloud, push: false })
    const local = at(400)
    expect(reconcilePrefs(local, cloud, 100)).toEqual({ prefs: local, push: true })
  })
  it('account copy deleted after this device synced: this device restores it', () => {
    const local = at(200)
    expect(reconcilePrefs(local, emptyPrefs(), 200)).toEqual({ prefs: local, push: true })
  })
})
