/* Every GCSE a student can pick, with the boards that offer it.

   Source of truth: the three boards' own websites. Each entry below was
   read from the board's GCSE listing and that qualification's own page on
   5 December 2026 (aqa.org.uk, qualifications.pearson.com, ocr.org.uk).
   A subject is listed under a board only if that board's site lists it as
   a current GCSE. Notably:
     - OCR offers no French, German, Spanish or Sociology GCSE.
     - Latin, Classical Greek, Classical Civilisation and Ancient History
       are OCR only; AQA and Pearson Edexcel offer none of them.
     - Pearson Edexcel offers no Economics or Media Studies GCSE.
   Boards change their lists. Re-check an entry against its `url` before
   relying on it, and update `verified`.

   `content` names the Grade Lab decks written for that specification
   (src/subjects.js). An offering without it has no Grade Lab content yet,
   and the app says so rather than showing another board's deck. */

import type { AnyBoardId, Offering, StudySubject, SubjectGroup } from './types'

const CHECKED = '2026-12-05'
const AQA = 'https://www.aqa.org.uk/subjects/'
const PEARSON = 'https://qualifications.pearson.com/en/qualifications/edexcel-gcses/'
const OCR = 'https://www.ocr.org.uk/qualifications/gcse/'

type Extra = Partial<Pick<Offering, 'variant' | 'content' | 'combinedOnly' | 'note' | 'tiered'>>

function offering(board: AnyBoardId, code: string, title: string, url: string, extra: Extra = {}): Offering {
  return { board, code, title, url, tiered: false, verified: CHECKED, ...extra }
}
const aqa = (code: string, title: string, path: string, extra?: Extra) => offering('aqa', code, title, `${AQA}${path}/specification`, extra)
const edexcel = (code: string, title: string, page: string, extra?: Extra) => offering('edexcel', code, title, `${PEARSON}${page}.html`, extra)
const ocr = (code: string, title: string, slug: string, extra?: Extra) => offering('ocr', code, title, `${OCR}${slug}/`, extra)
const TIERED: Extra = { tiered: true }

function subject(id: string, name: string, group: SubjectGroup, offerings: Offering[]): StudySubject {
  return { id, name, group, offerings }
}

const ART_TITLES: [string, string, string, string][] = [
  // title, AQA code, Edexcel code, OCR code
  ['Art, craft and design', '8201', '1AD0', 'J170'],
  ['Fine art', '8202', '1FA0', 'J171'],
  ['Graphic communication', '8203', '1GC0', 'J172'],
  ['Textile design', '8204', '1TE0', 'J174'],
  ['Three-dimensional design', '8205', '1TD0', 'J175'],
  ['Photography', '8206', '1PY0', 'J173'],
]

const SCIENCES = [
  ['biology', 'Biology', '8461', '1BI0', 'J247', 'J257'],
  ['chemistry', 'Chemistry', '8462', '1CH0', 'J248', 'J258'],
  ['physics', 'Physics', '8463', '1PH0', 'J249', 'J259'],
] as const

export const CATALOGUE: StudySubject[] = [
  /* ------------------------------------------------------------ Core */
  subject('maths', 'Mathematics', 'Core', [
    aqa('8300', 'GCSE Mathematics', 'mathematics/gcse/mathematics-8300', TIERED),
    edexcel('1MA1', 'GCSE (9-1) Mathematics', 'mathematics-2015', { tiered: true, content: ['maths'] }),
    ocr('J560', 'GCSE (9-1) Mathematics', 'mathematics-j560-from-2015', TIERED),
  ]),
  subject('english-language', 'English Language', 'Core', [
    aqa('8700', 'GCSE English Language', 'english/gcse/english-8700', { content: ['english-language'] }),
    edexcel('1EN0', 'GCSE (9-1) English Language', 'english-language-2015', { variant: 'English Language' }),
    edexcel('1EN2', 'GCSE (9-1) English Language 2.0', 'english-language-2021', {
      variant: 'English Language 2.0',
      note: 'English Language 2.0 is an alternative to 1EN0, not a replacement. Check which one your school enters you for.',
    }),
    ocr('J351', 'GCSE (9-1) English Language', 'english-language-j351-from-2015'),
  ]),
  subject('english-literature', 'English Literature', 'Core', [
    aqa('8702', 'GCSE English Literature', 'english/gcse/english-8702', { content: ['english-literature'] }),
    edexcel('1ET0', 'GCSE (9-1) English Literature', 'english-literature-2015'),
    ocr('J352', 'GCSE (9-1) English Literature', 'english-literature-j352-from-2015'),
  ]),

  /* -------------------------------------------------------- Sciences */
  subject('combined-science', 'Combined Science', 'Sciences', [
    aqa('8464', 'GCSE Combined Science: Trilogy', 'science/gcse/science-8464', {
      tiered: true,
      variant: 'Trilogy',
      content: ['biology', 'chemistry', 'physics'],
      combinedOnly: true,
    }),
    aqa('8465', 'GCSE Combined Science: Synergy', 'science/gcse/science-8465', { tiered: true, variant: 'Synergy' }),
    edexcel('1SC0', 'GCSE (9-1) Combined Science', 'sciences-2016', TIERED),
    ocr('J250', 'GCSE (9-1) Combined Science A (Gateway)', 'gateway-science-suite-combined-science-a-j250-from-2016', {
      tiered: true,
      variant: 'Gateway (A)',
    }),
    ocr('J260', 'GCSE (9-1) Combined Science B (Twenty First Century)', 'twenty-first-century-science-suite-combined-science-b-j260-from-2016', {
      tiered: true,
      variant: 'Twenty First Century (B)',
    }),
  ]),
  ...SCIENCES.map(([id, name, a, e, oA, oB]) =>
    subject(id, name, 'Sciences', [
      aqa(a, `GCSE ${name}`, `${id}/gcse/${id}-${a}`, { tiered: true, content: [id] }),
      edexcel(e, `GCSE (9-1) ${name}`, 'sciences-2016', TIERED),
      ocr(oA, `GCSE (9-1) ${name} A (Gateway)`, `gateway-science-suite-${id}-a-${oA.toLowerCase()}-from-2016`, {
        tiered: true,
        variant: 'Gateway (A)',
      }),
      ocr(oB, `GCSE (9-1) ${name} B (Twenty First Century)`, `twenty-first-century-science-suite-${id}-b-${oB.toLowerCase()}-from-2016`, {
        tiered: true,
        variant: 'Twenty First Century (B)',
      }),
    ]),
  ),
  subject('astronomy', 'Astronomy', 'Sciences', [edexcel('1AS0', 'GCSE (9-1) Astronomy', 'astronomy-2017')]),

  /* ------------------------------------------------------ Technology */
  subject('computer-science', 'Computer Science', 'Technology', [
    aqa('8525', 'GCSE Computer Science', 'computer-science/gcse/computer-science-8525', {
      note: 'AQA updated this specification for first teaching in September 2025, with first exams in summer 2027, under the same code.',
    }),
    edexcel('1CP2', 'GCSE (9-1) Computer Science', 'computer-science-2020'),
    ocr('J277', 'GCSE (9-1) Computer Science', 'computer-science-j277-from-2020', { content: ['computer-science'] }),
  ]),
  subject('design-and-technology', 'Design and Technology', 'Technology', [
    aqa('8552', 'GCSE Design and Technology', 'design-and-technology/gcse/design-and-technology-8552'),
    edexcel('1DT0', 'GCSE (9-1) Design and Technology', 'design-and-technology-9-1-from-2017'),
    ocr('J310', 'GCSE (9-1) Design and Technology', 'design-and-technology-j310-from-2017'),
  ]),
  subject('engineering', 'Engineering', 'Technology', [aqa('8852', 'GCSE Engineering', 'engineering/gcse/engineering-8852')]),
  subject('food', 'Food Preparation and Nutrition', 'Technology', [
    aqa('8585', 'GCSE Food Preparation and Nutrition', 'food-preparation-and-nutrition/gcse/food-preparation-and-nutrition-8585'),
    ocr('J309', 'GCSE (9-1) Food Preparation and Nutrition', 'food-preparation-and-nutrition-j309-from-2016'),
  ]),

  /* ------------------------------------------------------ Humanities */
  subject('history', 'History', 'Humanities', [
    aqa('8145', 'GCSE History', 'history/gcse/history-8145'),
    edexcel('1HI0', 'GCSE (9-1) History', 'history-2016', { content: ['history'] }),
    ocr('J410', 'GCSE (9-1) History A (Explaining the Modern World)', 'history-a-explaining-the-modern-world-j410-from-2016', {
      variant: 'History A, Explaining the Modern World',
    }),
    ocr('J411', 'GCSE (9-1) History B (Schools History Project)', 'history-b-schools-history-project-j411-from-2016', {
      variant: 'History B, Schools History Project',
    }),
  ]),
  subject('geography', 'Geography', 'Humanities', [
    aqa('8035', 'GCSE Geography', 'geography/gcse/geography-8035'),
    edexcel('1GA0', 'GCSE (9-1) Geography A', 'geography-a-2016', { variant: 'Geography A' }),
    edexcel('1GB0', 'GCSE (9-1) Geography B', 'geography-b-2016', { variant: 'Geography B' }),
    ocr('J383', 'GCSE (9-1) Geography A (Geographical Themes)', 'geography-a-geographical-themes-j383-from-2016', {
      variant: 'Geography A, Geographical Themes',
    }),
    ocr('J384', 'GCSE (9-1) Geography B (Geography for Enquiring Minds)', 'geography-b-geography-for-enquiring-minds-j384-from-2016', {
      variant: 'Geography B, Geography for Enquiring Minds',
    }),
  ]),
  subject('religious-studies', 'Religious Studies', 'Humanities', [
    aqa('8062', 'GCSE Religious Studies A', 'religious-studies/gcse/religious-studies-8062', {
      variant: 'Religious Studies A',
      content: ['religious-studies'],
    }),
    aqa('8063', 'GCSE Religious Studies B', 'religious-studies/gcse/religious-studies-8063', { variant: 'Religious Studies B' }),
    aqa('8061', 'GCSE Religious Studies Short Course', 'religious-studies/gcse/religious-studies-8061', { variant: 'Short course' }),
    edexcel('1RA0', 'GCSE (9-1) Religious Studies A (Faith and Practice in the 21st Century)', 'religious-studies-a-2016', {
      variant: 'Religious Studies A',
    }),
    edexcel('1RB0', 'GCSE (9-1) Religious Studies B (Beliefs in Action)', 'religious-studies-b-2016', { variant: 'Religious Studies B' }),
    ocr('J625', 'GCSE (9-1) Religious Studies', 'religious-studies-j625-j125-from-2016'),
  ]),
  subject('citizenship', 'Citizenship Studies', 'Humanities', [
    aqa('8100', 'GCSE Citizenship Studies', 'citizenship-studies/gcse/citizenship-studies-8100'),
    edexcel('1CS0', 'GCSE (9-1) Citizenship Studies', 'citizenship-studies-2016', { content: ['citizenship'] }),
    ocr('J270', 'GCSE (9-1) Citizenship Studies', 'citizenship-studies-j270-from-2016'),
  ]),

  /* ------------------------------------------------- Social sciences */
  subject('business', 'Business', 'Social sciences', [
    aqa('8132', 'GCSE Business', 'business/gcse/business-8132', { content: ['business'] }),
    edexcel('1BS0', 'GCSE (9-1) Business', 'business-2017'),
    ocr('J204', 'GCSE (9-1) Business', 'business-j204-from-2017'),
  ]),
  subject('economics', 'Economics', 'Social sciences', [
    aqa('8136', 'GCSE Economics', 'economics/gcse/economics-8136'),
    ocr('J205', 'GCSE (9-1) Economics', 'economics-j205-from-2017'),
  ]),
  subject('psychology', 'Psychology', 'Social sciences', [
    aqa('8182', 'GCSE Psychology', 'psychology/gcse/psychology-8182'),
    edexcel('1PS0', 'GCSE (9-1) Psychology', 'psychology-2017'),
    ocr('J203', 'GCSE (9-1) Psychology', 'psychology-j203-from-2017'),
  ]),
  subject('sociology', 'Sociology', 'Social sciences', [aqa('8192', 'GCSE Sociology', 'sociology/gcse/sociology-8192')]),
  subject('statistics', 'Statistics', 'Social sciences', [
    aqa('8382', 'GCSE Statistics', 'mathematics/gcse/mathematics-8382', TIERED),
    edexcel('1ST0', 'GCSE (9-1) Statistics', 'statistics-2017', TIERED),
  ]),
  subject('media-studies', 'Media Studies', 'Social sciences', [
    aqa('8572', 'GCSE Media Studies', 'media-studies/gcse/media-studies-8572'),
    ocr('J200', 'GCSE (9-1) Media Studies', 'media-studies-j200-from-2023'),
    {
      board: 'eduqas',
      code: 'Eduqas Media Studies',
      title: 'Eduqas GCSE Media Studies',
      url: 'https://www.eduqas.co.uk/',
      tiered: false,
      verified: null,
      content: ['media-studies'],
      note: 'Grade Lab’s Media Studies deck was written for Eduqas before boards could be chosen. Eduqas is not one of the three supported boards, so its specification has not been checked here.',
    },
  ]),

  /* ------------------------------------------------------- Languages */
  subject('french', 'French', 'Languages', [
    aqa('8652', 'GCSE French', 'french/gcse/french-8652', TIERED),
    edexcel('1FR1', 'GCSE (9-1) French', 'french-2024', TIERED),
  ]),
  subject('german', 'German', 'Languages', [
    aqa('8662', 'GCSE German', 'german/gcse/german-8662', TIERED),
    edexcel('1GN1', 'GCSE (9-1) German', 'german-2024', TIERED),
  ]),
  subject('spanish', 'Spanish', 'Languages', [
    aqa('8692', 'GCSE Spanish', 'spanish/gcse/spanish-8692', { tiered: true, content: ['spanish'] }),
    edexcel('1SP1', 'GCSE (9-1) Spanish', 'spanish-2024', TIERED),
  ]),
  subject('italian', 'Italian', 'Languages', [
    aqa('8633', 'GCSE Italian', 'italian/gcse/italian-8633', TIERED),
    edexcel('1IN0', 'GCSE (9-1) Italian', 'italian-2017', TIERED),
  ]),
  subject('chinese', 'Chinese', 'Languages', [
    aqa('8673', 'GCSE Chinese (Spoken Mandarin)', 'chinese-mandarin/gcse/chinese-mandarin-8673', TIERED),
    edexcel('1CN0', 'GCSE (9-1) Chinese (spoken Mandarin/spoken Cantonese)', 'chinese-2017', TIERED),
  ]),
  subject('urdu', 'Urdu', 'Languages', [
    aqa('8648', 'GCSE Urdu', 'urdu/gcse/urdu-8648', TIERED),
    edexcel('1UR0', 'GCSE (9-1) Urdu', 'urdu-2017', TIERED),
  ]),
  subject('polish', 'Polish', 'Languages', [aqa('8688', 'GCSE Polish', 'polish/gcse/polish-8688', TIERED)]),
  subject('panjabi', 'Panjabi', 'Languages', [aqa('8683', 'GCSE Panjabi', 'panjabi/gcse/panjabi-8683', TIERED)]),
  subject('bengali', 'Bengali', 'Languages', [aqa('8638', 'GCSE Bengali', 'bengali/gcse/bengali-8638', TIERED)]),
  subject('modern-hebrew', 'Modern Hebrew', 'Languages', [aqa('8678', 'GCSE Hebrew (Modern)', 'hebrew-modern/gcse/hebrew-modern-8678', TIERED)]),
  subject('arabic', 'Arabic', 'Languages', [edexcel('1AA0', 'GCSE (9-1) Arabic', 'arabic-2017', TIERED)]),
  subject('modern-greek', 'Greek (modern)', 'Languages', [edexcel('1GK0', 'GCSE (9-1) Greek', 'greek-2017', TIERED)]),
  subject('japanese', 'Japanese', 'Languages', [edexcel('1JA0', 'GCSE (9-1) Japanese', 'japanese-2017', TIERED)]),
  subject('russian', 'Russian', 'Languages', [edexcel('1RU0', 'GCSE (9-1) Russian', 'russian-2017', TIERED)]),
  subject('gujarati', 'Gujarati', 'Languages', [edexcel('1GU0', 'GCSE (9-1) Gujarati', 'gujarati-2018', TIERED)]),
  subject('persian', 'Persian', 'Languages', [edexcel('1PN0', 'GCSE (9-1) Persian', 'persian-2018', TIERED)]),
  subject('portuguese', 'Portuguese', 'Languages', [edexcel('1PG0', 'GCSE (9-1) Portuguese', 'portuguese-2018', TIERED)]),
  subject('turkish', 'Turkish', 'Languages', [edexcel('1TU0', 'GCSE (9-1) Turkish', 'turkish-2018', TIERED)]),
  subject('biblical-hebrew', 'Biblical Hebrew', 'Languages', [edexcel('1BH0', 'GCSE (9-1) Biblical Hebrew', 'biblical-hebrew-2018')]),

  /* -------------------------------------------------------- Classics */
  subject('latin', 'Latin', 'Classics', [
    ocr('J282', 'GCSE (9-1) Latin', 'latin-j282-from-2016', {
      note: 'Set texts change every two years, so check which exam year your texts are for.',
    }),
  ]),
  subject('classical-greek', 'Classical Greek', 'Classics', [
    ocr('J292', 'GCSE (9-1) Classical Greek', 'classical-greek-j292-from-2016', {
      note: 'OCR revised this specification for first teaching in September 2026 (first exams 2028). Exams in summer 2027 use the earlier version.',
    }),
  ]),
  subject('classical-civilisation', 'Classical Civilisation', 'Classics', [
    ocr('J199', 'GCSE (9-1) Classical Civilisation', 'classical-civilisation-j199-from-2017'),
  ]),
  subject('ancient-history', 'Ancient History', 'Classics', [ocr('J198', 'GCSE (9-1) Ancient History', 'ancient-history-j198-from-2017')]),

  /* ------------------------------------------ Creative and practical */
  subject('art-and-design', 'Art and Design', 'Creative and practical', [
    ...ART_TITLES.map(([title, code]) => aqa(code, `GCSE Art and Design (${title})`, `art-and-design/gcse/art-and-design-${code}`, { variant: title })),
    ...ART_TITLES.map(([title, , code]) => edexcel(code, `GCSE (9-1) Art and Design (${title})`, 'art-and-design-2016', { variant: title })),
    ...ART_TITLES.map(([title, , , code]) => ocr(code, `GCSE (9-1) Art and Design (${title})`, 'art-and-design-j170-j176-from-2016', { variant: title })),
  ]),
  subject('drama', 'Drama', 'Creative and practical', [
    aqa('8261', 'GCSE Drama', 'drama/gcse/drama-8261'),
    edexcel('1DR0', 'GCSE (9-1) Drama', 'drama-2016'),
    ocr('J316', 'GCSE (9-1) Drama', 'drama-j316-from-2016', {
      note: 'OCR is withdrawing GCSE Drama: the last course starts in September 2026 and the last exams are in June 2028.',
    }),
  ]),
  subject('dance', 'Dance', 'Creative and practical', [aqa('8236', 'GCSE Dance', 'dance/gcse/dance-8236')]),
  subject('music', 'Music', 'Creative and practical', [
    aqa('8271', 'GCSE Music', 'music/gcse/music-8271'),
    edexcel('1MU0', 'GCSE (9-1) Music', 'music-2016'),
    ocr('J536', 'GCSE (9-1) Music', 'music-j536-from-2016'),
  ]),
  subject('physical-education', 'Physical Education', 'Creative and practical', [
    aqa('8582', 'GCSE Physical Education', 'physical-education/gcse/physical-education-8582'),
    edexcel('1PE0', 'GCSE (9-1) Physical Education', 'physical-education-2016'),
    ocr('J587', 'GCSE (9-1) Physical Education', 'physical-education-j587-from-2016'),
  ]),
]
