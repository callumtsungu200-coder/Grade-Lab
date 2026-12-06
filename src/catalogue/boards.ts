/* The exam boards. A student can choose AQA, Pearson Edexcel or OCR.
   Eduqas is here only because Grade Lab's Media Studies deck was written
   for it before boards could be chosen. */

import type { AnyBoardId, BoardId } from './types'

export const BOARD_IDS: BoardId[] = ['aqa', 'edexcel', 'ocr']

export const BOARDS: Record<AnyBoardId, { id: AnyBoardId; name: string; short: string; site: string }> = {
  aqa: { id: 'aqa', name: 'AQA', short: 'AQA', site: 'https://www.aqa.org.uk/' },
  edexcel: { id: 'edexcel', name: 'Pearson Edexcel', short: 'Edexcel', site: 'https://qualifications.pearson.com/' },
  ocr: { id: 'ocr', name: 'OCR', short: 'OCR', site: 'https://www.ocr.org.uk/' },
  eduqas: { id: 'eduqas', name: 'Eduqas', short: 'Eduqas', site: 'https://www.eduqas.co.uk/' },
}

export function boardName(id: AnyBoardId): string {
  return BOARDS[id].name
}
