/* GCSE Mathematics as each board sets it out: papers, content areas,
   weightings, assessment objectives, the formulae sheet, and where the
   board's own papers are.

   Everything here was read from the boards' specifications and pages on
   5 December 2026 (sources are in `sources`). Nothing is copied from a
   paper. Links go to the board's own site: AQA, Pearson and OCR do not
   allow their papers to be reproduced on or embedded in another website,
   so Grade Lab links to them and never stores or frames them. */

import type { BoardId, Tier } from '../catalogue/types'

/** The six areas the question generator sorts its topics into. They are the
    areas of the DfE subject content, which all three boards assess. */
export type MathsArea = 'number' | 'algebra' | 'ratio' | 'geometry' | 'probability' | 'statistics'

export interface PaperInfo {
  name: string
  calculator: boolean
}

export interface OfficialLink {
  title: string
  url: string
  /** Shown when the link covers one tier only. */
  tier?: Tier
  kind: 'papers' | 'question-paper' | 'mark-scheme' | 'sample' | 'formulae' | 'topic-test' | 'specification'
}

export interface MathsSpec {
  board: BoardId
  code: string
  /** Every paper is this long and worth this many marks. */
  minutes: number
  marks: number
  papers: Record<Tier, PaperInfo[]>
  grades: Record<Tier, string>
  /** How this board names the area a topic belongs to. */
  areaName: Record<MathsArea, string>
  /** The board's reference scheme for content statements, in a sentence. */
  references: string
  /** Approximate share of marks by area and tier, as the board publishes it. */
  weighting: { area: string; foundation: string; higher: string }[]
  weightingNote?: string
  /** AO1, AO2, AO3 percentages. */
  objectives: Record<Tier, [number, number, number]>
  formulae: string
  links: OfficialLink[]
  sources: string[]
}

export const OBJECTIVES = [
  'AO1: use and apply standard techniques',
  'AO2: reason, interpret and communicate mathematically',
  'AO3: solve problems within mathematics and in other contexts',
]

const DFE_AREAS: Record<MathsArea, string> = {
  number: 'Number',
  algebra: 'Algebra',
  ratio: 'Ratio, proportion and rates of change',
  geometry: 'Geometry and measures',
  probability: 'Probability',
  statistics: 'Statistics',
}

const DFE_REFS =
  'Content statements use the Department for Education references: N1 to N16, A1 to A25, R1 to R16, G1 to G25, P1 to P9 and S1 to S6.'

const THREE_PAPERS: PaperInfo[] = [
  { name: 'Paper 1', calculator: false },
  { name: 'Paper 2', calculator: true },
  { name: 'Paper 3', calculator: true },
]

export const MATHS_SPECS: Record<BoardId, MathsSpec> = {
  aqa: {
    board: 'aqa',
    code: '8300',
    minutes: 90,
    marks: 80,
    papers: { foundation: THREE_PAPERS, higher: THREE_PAPERS },
    grades: { foundation: '1 to 5', higher: '4 to 9' },
    areaName: DFE_AREAS,
    references: DFE_REFS,
    weighting: [
      { area: 'Number', foundation: '25%', higher: '15%' },
      { area: 'Algebra', foundation: '20%', higher: '30%' },
      { area: 'Ratio, proportion and rates of change', foundation: '25%', higher: '20%' },
      { area: 'Geometry and measures', foundation: '15%', higher: '20%' },
      { area: 'Probability and statistics', foundation: '15%', higher: '15%' },
    ],
    weightingNote: 'AQA gives these as approximate figures for the whole tier.',
    objectives: { foundation: [50, 25, 25], higher: [40, 30, 30] },
    formulae: 'AQA publishes a formulae sheet for the 2026 and 2027 exams, as Ofqual requires.',
    links: [
      { kind: 'papers', title: 'AQA past papers, mark schemes and examiner reports', url: 'https://www.aqa.org.uk/subjects/mathematics/gcse/mathematics-8300/assessment-resources' },
      { kind: 'question-paper', tier: 'foundation', title: 'June 2025 Paper 1 (non-calculator), question paper', url: 'https://www.aqa.org.uk/files/fHDU1dLPgDwvQhfFoL2Spm/e1b7736f029e91ae154d9a08fd85dfeed7d83e84.pdf' },
      { kind: 'mark-scheme', tier: 'foundation', title: 'June 2025 Paper 1, mark scheme', url: 'https://www.aqa.org.uk/files/cRIpdimsSKiybuSFvPliOc/df541b2ac63c4254ed316deef9a7d1d4ce4b2cf4.pdf' },
      { kind: 'question-paper', tier: 'higher', title: 'June 2025 Paper 1 (non-calculator), question paper', url: 'https://www.aqa.org.uk/files/fHDU1dLPgDwvQhfFoL2X3n/ef44bde7a57ba657aa1fb1927098c8bb9a68314c.pdf' },
      { kind: 'mark-scheme', tier: 'higher', title: 'June 2025 Paper 1, mark scheme', url: 'https://www.aqa.org.uk/files/2vT3LmcUzNO62qpl9Ik1ux/1233ce24afc243694455719b6ee7ef3995669b37.pdf' },
      { kind: 'formulae', tier: 'foundation', title: 'Formulae sheet for 2027', url: 'https://www.aqa.org.uk/files/5930961b-6918-4dfe-b9cf-71740d1b3b0d/fabc493bf6d595e6b6e4b253dc282c23a714d69d.pdf' },
      { kind: 'formulae', tier: 'higher', title: 'Formulae sheet for 2027', url: 'https://www.aqa.org.uk/files/3089b441-4202-4d84-b4ec-1d30e7713793/289d72256de6312191299efb73ec1331d421c5eb.pdf' },
      { kind: 'specification', title: 'AQA 8300 specification', url: 'https://www.aqa.org.uk/subjects/mathematics/gcse/mathematics-8300/specification' },
    ],
    sources: [
      'https://www.aqa.org.uk/subjects/mathematics/gcse/mathematics-8300/specification',
      'https://www.aqa.org.uk/about-us/who-we-are/our-standards/copyright-and-intellectual-property-policy',
    ],
  },

  edexcel: {
    board: 'edexcel',
    code: '1MA1',
    minutes: 90,
    marks: 80,
    papers: { foundation: THREE_PAPERS, higher: THREE_PAPERS },
    grades: { foundation: '1 to 5', higher: '4 to 9' },
    areaName: DFE_AREAS,
    references: DFE_REFS,
    weighting: [
      { area: 'Number', foundation: '22 to 28%', higher: '12 to 18%' },
      { area: 'Algebra', foundation: '17 to 23%', higher: '27 to 33%' },
      { area: 'Ratio, proportion and rates of change', foundation: '22 to 28%', higher: '17 to 23%' },
      { area: 'Geometry and measures', foundation: '12 to 18%', higher: '17 to 23%' },
      { area: 'Statistics and probability', foundation: '12 to 18%', higher: '12 to 18%' },
    ],
    objectives: { foundation: [50, 25, 25], higher: [40, 30, 30] },
    formulae:
      'Pearson published an exam aid (formulae sheet) for each tier for 2026. Ofqual requires one for 2027 as well; Pearson’s 2027 sheet was not on its site when this was checked.',
    links: [
      { kind: 'papers', title: 'Pearson Edexcel past papers and mark schemes', url: 'https://qualifications.pearson.com/en/qualifications/edexcel-gcses/mathematics-2015.coursematerials.html' },
      { kind: 'question-paper', tier: 'foundation', title: 'November 2025 Paper 1F (non-calculator), question paper', url: 'https://qualifications.pearson.com/content/dam/pdf/GCSE/Mathematics/2015/Exam-materials/1ma1-1f-que-20251106.pdf' },
      { kind: 'mark-scheme', tier: 'foundation', title: 'November 2025 Paper 1F, mark scheme', url: 'https://qualifications.pearson.com/content/dam/pdf/GCSE/Mathematics/2015/Exam-materials/1ma1-1f-rms-20260108.pdf' },
      { kind: 'question-paper', tier: 'higher', title: 'November 2025 Paper 1H (non-calculator), question paper', url: 'https://qualifications.pearson.com/content/dam/pdf/GCSE/Mathematics/2015/Exam-materials/1ma1-1h-que-20251106.pdf' },
      { kind: 'mark-scheme', tier: 'higher', title: 'November 2025 Paper 1H, mark scheme', url: 'https://qualifications.pearson.com/content/dam/pdf/GCSE/Mathematics/2015/Exam-materials/1ma1-1h-rms-20260108.pdf' },
      { kind: 'sample', title: 'Sample assessment materials (both tiers)', url: 'https://qualifications.pearson.com/content/dam/pdf/GCSE/mathematics/2015/specification-and-sample-assesment/GCSE-Mathematics-2015-SAM.pdf' },
      { kind: 'formulae', tier: 'foundation', title: 'Exam aid (formulae sheet) for 2026', url: 'https://qualifications.pearson.com/content/dam/pdf/GCSE/mathematics/2015/exam-materials/2026-exam-aid-foundation.pdf' },
      { kind: 'formulae', tier: 'higher', title: 'Exam aid (formulae sheet) for 2026', url: 'https://qualifications.pearson.com/content/dam/pdf/GCSE/mathematics/2015/exam-materials/2026-exam-aid-higher.pdf' },
      { kind: 'specification', title: 'Pearson Edexcel 1MA1 specification', url: 'https://qualifications.pearson.com/en/qualifications/edexcel-gcses/mathematics-2015.html' },
    ],
    sources: [
      'https://qualifications.pearson.com/content/dam/pdf/GCSE/mathematics/2015/specification-and-sample-assesment/gcse-maths-2015-specification.pdf',
      'https://www.pearson.com/en-gb/legal-information/terms-of-use.html',
    ],
  },

  ocr: {
    board: 'ocr',
    code: 'J560',
    minutes: 90,
    marks: 100,
    papers: {
      foundation: [
        { name: 'Paper 1 (J560/01)', calculator: true },
        { name: 'Paper 2 (J560/02)', calculator: false },
        { name: 'Paper 3 (J560/03)', calculator: true },
      ],
      higher: [
        { name: 'Paper 4 (J560/04)', calculator: true },
        { name: 'Paper 5 (J560/05)', calculator: false },
        { name: 'Paper 6 (J560/06)', calculator: true },
      ],
    },
    grades: { foundation: '1 to 5', higher: '4 to 9' },
    // OCR splits the same content into twelve numbered sections. A generator
    // area can span several, so each is named with all the sections it covers.
    areaName: {
      number:
        'Sections 1 to 4: Number Operations and Integers; Fractions, Decimals and Percentages; Indices and Surds; Approximation and Estimation',
      algebra: 'Sections 6 and 7: Algebra; Graphs of Equations and Functions',
      ratio: 'Section 5: Ratio, Proportion and Rates of Change',
      geometry: 'Sections 8 to 10: Basic Geometry; Congruence and Similarity; Mensuration',
      probability: 'Section 11: Probability',
      statistics: 'Section 12: Statistics',
    },
    references:
      'OCR numbers its content in twelve sections, from 1.01 to 12.03, and maps each statement to the Department for Education references.',
    weighting: [],
    weightingNote:
      'OCR’s specification does not give a weighting by content area. It publishes one in a separate guide to its question papers.',
    objectives: { foundation: [50, 25, 25], higher: [40, 30, 30] },
    formulae: 'OCR publishes a formulae sheet for each tier for the June and November exams in 2026 and 2027, as Ofqual requires.',
    links: [
      { kind: 'papers', title: 'OCR past papers, mark schemes and examiners’ reports', url: 'https://www.ocr.org.uk/qualifications/gcse/mathematics-j560-from-2015/assessment/' },
      { kind: 'question-paper', tier: 'foundation', title: 'June 2025 Paper 1, question paper', url: 'https://www.ocr.org.uk/Images/753551-question-paper-paper-1.pdf' },
      { kind: 'mark-scheme', tier: 'foundation', title: 'June 2025 Paper 1, mark scheme', url: 'https://www.ocr.org.uk/Images/753558-mark-scheme-paper-1.pdf' },
      { kind: 'question-paper', tier: 'higher', title: 'June 2025 Paper 4, question paper', url: 'https://www.ocr.org.uk/Images/753554-question-paper-paper-4.pdf' },
      { kind: 'mark-scheme', tier: 'higher', title: 'June 2025 Paper 4, mark scheme', url: 'https://www.ocr.org.uk/Images/753561-mark-scheme-paper-4.pdf' },
      { kind: 'sample', tier: 'foundation', title: 'Sample assessment materials, papers and mark schemes', url: 'https://www.ocr.org.uk/Images/169000-foundation-tier-sample-assessment-materials.pdf' },
      { kind: 'sample', tier: 'higher', title: 'Sample assessment materials, papers and mark schemes', url: 'https://www.ocr.org.uk/Images/169001-higher-tier-sample-assessment-materials.pdf' },
      { kind: 'topic-test', title: 'Topic check-in tests (planning and teaching page)', url: 'https://www.ocr.org.uk/qualifications/gcse/mathematics-j560-from-2015/planning-and-teaching/' },
      { kind: 'formulae', tier: 'foundation', title: 'Formulae sheet for June 2027', url: 'https://www.ocr.org.uk/Images/760271-foundation-tier-formulae-sheet.pdf' },
      { kind: 'formulae', tier: 'higher', title: 'Formulae sheet for June 2027', url: 'https://www.ocr.org.uk/Images/760272-higher-tier-formulae-sheet.pdf' },
      { kind: 'specification', title: 'OCR J560 specification', url: 'https://www.ocr.org.uk/qualifications/gcse/mathematics-j560-from-2015/' },
    ],
    sources: [
      'https://www.ocr.org.uk/Images/168982-specification-gcse-mathematics.pdf',
      'https://www.ocr.org.uk/about/our-policies/website-policies/terms-and-conditions/index.aspx',
    ],
  },
}

/** Free worksheet sites that are not exam boards. Each one's terms allow
    linking but not copying, hosting or framing, so these are links only. */
export const WORKSHEET_SITES: { name: string; what: string; url: string; terms: string }[] = [
  {
    name: 'Corbettmaths',
    what: 'Topic worksheets with answers, videos and practice papers',
    url: 'https://corbettmaths.com/contents/',
    terms: 'https://corbettmaths.com/2018/05/17/terms-and-conditions/',
  },
  {
    name: 'Maths Genie',
    what: 'Exam questions by topic and past papers',
    url: 'https://www.mathsgenie.co.uk/papers.html',
    terms: 'https://mathsgenie.co.uk/terms',
  },
  {
    name: 'Oak National Academy',
    what: 'Key stage 4 maths lessons with worksheets and quizzes',
    url: 'https://www.thenational.academy/teachers/programmes/maths-secondary/units?keystages=ks4&tiers=foundation',
    terms: 'https://www.thenational.academy/legal/terms-and-conditions',
  },
]

export const LINK_KIND_LABEL: Record<OfficialLink['kind'], string> = {
  papers: 'All papers',
  'question-paper': 'Question paper',
  'mark-scheme': 'Mark scheme',
  sample: 'Sample papers',
  formulae: 'Formulae sheet',
  'topic-test': 'Topic tests',
  specification: 'Specification',
}

/** Links for one tier: those for that tier plus those for both. */
export function linksFor(board: BoardId, tier: Tier): OfficialLink[] {
  return MATHS_SPECS[board].links.filter((l) => !l.tier || l.tier === tier)
}
