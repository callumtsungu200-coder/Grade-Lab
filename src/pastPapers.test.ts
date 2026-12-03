import { describe, expect, it, vi } from 'vitest'
import { sortPapers, type PastPaper, type Tier } from './pastPapers'

// sortPapers needs no database. Creating the real Supabase client also needs a
// built-in WebSocket, which Node only has from version 22 (CI runs Node 20).
vi.mock('./supabaseClient.js', () => ({ supabase: null, isSupabaseConfigured: false }))

const paper = (year: number, series: string, name: string, tier: Tier = ''): PastPaper => ({
  id: `${year}-${series}-${name}-${tier}`,
  subject: 'biology',
  board: 'AQA',
  year,
  series,
  paper: name,
  tier,
  qp_url: 'https://example.org/qp.pdf',
  ms_url: '',
})

const labels = (list: PastPaper[]) => list.map((p) => `${p.series} ${p.year} ${p.paper}${p.tier ? ' ' + p.tier : ''}`)

describe('sortPapers', () => {
  it('puts the newest year first, and the later series first within a year', () => {
    const sorted = sortPapers([
      paper(2024, 'June', 'Paper 1'),
      paper(2025, 'June', 'Paper 1'),
      paper(2024, 'November', 'Paper 1'),
      paper(2025, 'November', 'Paper 1'),
    ])
    expect(labels(sorted)).toEqual(['November 2025 Paper 1', 'June 2025 Paper 1', 'November 2024 Paper 1', 'June 2024 Paper 1'])
  })

  it('orders papers by number, then Foundation before Higher', () => {
    const sorted = sortPapers([
      paper(2024, 'June', 'Paper 10'),
      paper(2024, 'June', 'Paper 2', 'H'),
      paper(2024, 'June', 'Paper 2', 'F'),
      paper(2024, 'June', 'Paper 1'),
    ])
    expect(labels(sorted)).toEqual(['June 2024 Paper 1', 'June 2024 Paper 2 F', 'June 2024 Paper 2 H', 'June 2024 Paper 10'])
  })

  it('keeps specimen papers and unfamiliar series after the real exam series', () => {
    const sorted = sortPapers([
      paper(2024, 'Specimen', 'Paper 1'),
      paper(2024, 'Autumn', 'Paper 1'),
      paper(2024, 'June', 'Paper 1'),
    ])
    expect(labels(sorted)).toEqual(['June 2024 Paper 1', 'Specimen 2024 Paper 1', 'Autumn 2024 Paper 1'])
  })

  it('leaves the list it was given untouched', () => {
    const input = [paper(2023, 'June', 'Paper 1'), paper(2025, 'June', 'Paper 1')]
    sortPapers(input)
    expect(labels(input)).toEqual(['June 2023 Paper 1', 'June 2025 Paper 1'])
  })
})
