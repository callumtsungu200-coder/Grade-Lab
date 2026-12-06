/* Where each body of educational content came from.

   Grade Lab's flashcards and questions are plain arrays with no room for
   per-item fields, so provenance is recorded here per content file. Every
   card or question in a file takes that file's entry; an item that differs
   from the rest of its file gets its own line in `exceptions`.

   The register is honest about what is not known. Most files do not say who
   wrote them or how, so they are 'unconfirmed' until the owner fills this in
   (see docs/compliance/COPYRIGHT_POLICY.md, "Content review procedure").
   `reviewed` stays null until a person has checked the file against that
   procedure; a test fails if a content file has no entry at all. */

export type ProvenanceStatus =
  /** Written for Grade Lab by a named person, from their own knowledge of the specification. */
  | 'original'
  /** Produced by Grade Lab's own code (the maths engine). */
  | 'generated'
  /** Drafted with an AI tool, then checked by a person. Not assumed free of copyright issues. */
  | 'ai-assisted'
  /** Based on someone else's material, changed by Grade Lab. Needs a licence or permission. */
  | 'adapted'
  /** Someone else's material, linked to but not copied. */
  | 'linked'
  /** The file does not say. Treat as unreviewed. */
  | 'unconfirmed'

export interface Provenance {
  /** Where the content came from, in a sentence. */
  source: string
  /** Who wrote it, when known. */
  creator: string | null
  status: ProvenanceStatus
  /** Permission or licence held for third-party material, when any is used. */
  licence: string | null
  examBoard: string | null
  /** Specification code the content was written to. */
  specification: string | null
  /** ISO date a person last reviewed the file, or null if never. */
  reviewed: string | null
  /** What a reviewer needs to look at. */
  note?: string
  /** Items that differ from the rest of the file, by item id. */
  exceptions?: Record<string, Partial<Omit<Provenance, 'exceptions'>>>
}

const unconfirmed = (examBoard: string, specification: string, note?: string): Provenance => ({
  source: 'Written for Grade Lab to the specification. The file does not record who wrote it or how.',
  creator: null,
  status: 'unconfirmed',
  licence: null,
  examBoard,
  specification,
  reviewed: null,
  ...(note ? { note } : {}),
})

/** Flashcard decks, by file name in src/data (without the extension). */
export const FLASHCARD_PROVENANCE: Record<string, Provenance> = {
  'biology': unconfirmed('AQA', '8461', 'The file header says "Save My Exams depth". The owner must confirm this describes the level of detail only and that no text was copied from that site.'),
  'business': unconfirmed('AQA', '8132'),
  'chemistry': unconfirmed('AQA', '8462'),
  'citizenship': unconfirmed('Pearson Edexcel', '1CS0'),
  'computer-science': unconfirmed('OCR', 'J277'),
  'english-language': unconfirmed('AQA', '8700'),
  'english-literature': unconfirmed('AQA', '8702', 'Contains short quotations from set texts, some still in copyright, each with commentary. Solicitor to confirm the fair dealing position.'),
  'history': unconfirmed('Pearson Edexcel', '1HI0'),
  'maths': unconfirmed('Pearson Edexcel', '1MA1'),
  'media-studies-sets': unconfirmed('WJEC Eduqas', 'C680QS', 'The file header says "Generated from validated chunks": drafted with software help, so treat as AI-assisted until the owner says otherwise.'),
  'media-studies': unconfirmed('WJEC Eduqas', 'C680QS', 'The Eduqas specification code is not stated in the file; check it.'),
  'physics': unconfirmed('AQA', '8463'),
  'religious-studies': unconfirmed('AQA', '8062', 'Contains short scripture quotations; the translation used is not recorded.'),
  'spanish-vocab': unconfirmed('AQA', '8692', 'The file header says "Generated from validated chunks": drafted with software help, so treat as AI-assisted until the owner says otherwise.'),
  'spanish': unconfirmed('AQA', '8692'),
}

/** Exam-style questions with Grade Lab's own mark points, by file name in src/questions. */
export const QUESTION_PROVENANCE: Record<string, Provenance> = {
  'biology': unconfirmed('AQA', '8461'),
  'business': unconfirmed('AQA', '8132'),
  'chemistry': unconfirmed('AQA', '8462'),
  'citizenship': unconfirmed('Pearson Edexcel', '1CS0'),
  'computer-science': unconfirmed('OCR', 'J277'),
  'english-language': unconfirmed('AQA', '8700', 'The file states that every reading extract is original, written for Grade Lab.'),
  'english-literature': unconfirmed('AQA', '8702', 'Contains short quotations from set texts, some still in copyright, each with commentary. Solicitor to confirm the fair dealing position.'),
  'history': unconfirmed('Pearson Edexcel', '1HI0'),
  'maths': unconfirmed('Pearson Edexcel', '1MA1'),
  'media-studies': unconfirmed('WJEC Eduqas', 'C680QS'),
  'physics': unconfirmed('AQA', '8463'),
  'religious-studies': unconfirmed('AQA', '8062'),
}

/** Everything else that carries educational content or points at someone else's. */
export const OTHER_PROVENANCE: Record<string, Provenance> = {
  'maths-engine': {
    source: 'Questions, answers, mark schemes and worked solutions produced by the generators in src/maths.',
    creator: 'Grade Lab',
    status: 'generated',
    licence: null,
    examBoard: null,
    specification: null,
    reviewed: null,
    note: 'Labelled "Generated practice question" wherever shown. Not exam board questions.',
  },
  'past-papers': {
    source: 'Links to question papers, mark schemes and inserts on the exam boards\' own sites (src/pastPapersSeed.ts).',
    creator: null,
    status: 'linked',
    licence: null,
    examBoard: 'AQA, Pearson Edexcel, OCR, WJEC Eduqas',
    specification: null,
    reviewed: null,
    note: "Links only: each paper opens on the exam board's own site. The in-app viewer and its proxy were removed in December 2026. OCR asks that links point to its home page.",
  },
  catalogue: {
    source: 'Qualification titles, specification codes and links, taken as facts from the exam boards\' sites (src/catalogue).',
    creator: 'Grade Lab',
    status: 'original',
    licence: null,
    examBoard: 'AQA, Pearson Edexcel, OCR',
    specification: null,
    reviewed: null,
  },
  'mock-topics': {
    source: 'A topic checklist worded from a school\'s revision slides (src/mockTopics.ts). Shown to one account only.',
    creator: null,
    status: 'adapted',
    licence: null,
    examBoard: null,
    specification: null,
    reviewed: null,
    note: 'Third-party wording. Remove before any wider release, or get the school\'s permission.',
  },
}

/** The provenance of one flashcard or question: its file's entry, with any
    exception for that item laid over it. */
export function provenanceOf(register: Record<string, Provenance>, file: string, itemId?: string): Provenance | null {
  const entry = register[file]
  if (!entry) return null
  const { exceptions, ...base } = entry
  return itemId && exceptions?.[itemId] ? { ...base, ...exceptions[itemId] } : base
}

/** Files nobody has reviewed yet, for the pre-launch checklist. */
export function unreviewed(): string[] {
  const all: [string, Record<string, Provenance>][] = [
    ['data', FLASHCARD_PROVENANCE],
    ['questions', QUESTION_PROVENANCE],
    ['other', OTHER_PROVENANCE],
  ]
  return all.flatMap(([kind, register]) => Object.entries(register).filter(([, p]) => p.reviewed === null).map(([file]) => `${kind}/${file}`))
}
