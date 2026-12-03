import { describe, expect, it } from 'vitest'
import { matchScore, searchItems } from './commandSearch'

const items = [
  { label: 'Dashboard' },
  { label: 'Analytics', keywords: 'stats charts progress' },
  { label: 'Exam questions' },
  { label: 'Memory & storage', keywords: '1.2 Computer Science' },
  { label: 'Español: la familia', keywords: 'Spanish' },
]

describe('matchScore', () => {
  it('matches everything for an empty query', () => {
    expect(matchScore(items[0], '  ')).toBe(0)
  })

  it('requires every word, across label and keywords', () => {
    expect(matchScore(items[3], 'memory computer')).not.toBeNull()
    expect(matchScore(items[3], 'memory biology')).toBeNull()
  })

  it('ignores case and accents', () => {
    expect(matchScore(items[4], 'ESPANOL')).toBe(0)
  })
})

describe('searchItems', () => {
  it('ranks label prefixes above keyword-only matches', () => {
    const extra = [{ label: 'Progress report', keywords: '' }, ...items]
    expect(searchItems(extra, 'prog').map((i) => i.label)).toEqual(['Progress report', 'Analytics'])
  })

  it('matches word starts', () => {
    expect(searchItems(items, 'exam q').map((i) => i.label)).toEqual(['Exam questions'])
  })

  it('keeps the original order for ties and respects the limit', () => {
    expect(searchItems(items, '', 2).map((i) => i.label)).toEqual(['Dashboard', 'Analytics'])
  })

  it('returns nothing when nothing matches', () => {
    expect(searchItems(items, 'zzz')).toEqual([])
  })
})
