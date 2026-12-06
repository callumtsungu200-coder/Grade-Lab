/* The GCSE catalogue: which subjects a student can pick, and which of the
   three supported exam boards offers each one.

   This is separate from the content decks in src/data (see src/subjects.js).
   A deck is written for exactly one specification; the catalogue says which
   specification that is, and is honest when Grade Lab has nothing written
   for a board yet. */

/** The three boards a student can choose. */
export type BoardId = 'aqa' | 'edexcel' | 'ocr'

/** A board some existing Grade Lab content was written for, but which a
    student cannot pick for other subjects. */
export type LegacyBoardId = 'eduqas'

export type AnyBoardId = BoardId | LegacyBoardId

export type Tier = 'foundation' | 'higher'

export type SubjectGroup =
  | 'Core'
  | 'Sciences'
  | 'Languages'
  | 'Humanities'
  | 'Classics'
  | 'Social sciences'
  | 'Creative and practical'
  | 'Technology'

/** One GCSE qualification from one board. */
export interface Offering {
  board: AnyBoardId
  /** The board's specification code, e.g. '8300', '1MA1', 'J560'. Unique in the catalogue. */
  code: string
  /** The qualification's official title. */
  title: string
  /** Shown when one board has more than one qualification for the subject, e.g. 'Trilogy'. */
  variant?: string
  /** The board's own page for this specification. */
  url: string
  /** Foundation and Higher tiers. */
  tiered: boolean
  /** The date the page above was last checked (YYYY-MM-DD), or null if it could not be loaded. */
  verified: string | null
  /** Ids of the Grade Lab decks (src/subjects.js) written for this specification. */
  content?: string[]
  /** For combined science built from the separate-science decks: hide the cards marked separate-only. */
  combinedOnly?: boolean
  /** Anything a student should know, e.g. a last exam year. */
  note?: string
}

export interface StudySubject {
  /** Stable id. Preferences are keyed on it, so it is never renamed. */
  id: string
  name: string
  group: SubjectGroup
  offerings: Offering[]
}

/** What a student has chosen for one subject. */
export interface StudyChoice {
  /** Specification code of the chosen offering. */
  code: string
  board: AnyBoardId
  /** Only for tiered qualifications; absent until the student says. */
  tier?: Tier
  /** When the subject was added (ms). */
  addedAt: number
}

export interface StudyPrefs {
  v: 1
  /** When the student finished or skipped the first-run questions; null until then. */
  onboardedAt: number | null
  /** Current subjects, by catalogue subject id. */
  subjects: Record<string, StudyChoice>
  /** Subjects that were removed, kept so nothing about them is lost and they can be put back. */
  previous: Record<string, StudyChoice & { removedAt: number }>
  /** Last change (ms). The newer copy wins between this device and the account. */
  updatedAt: number
}
