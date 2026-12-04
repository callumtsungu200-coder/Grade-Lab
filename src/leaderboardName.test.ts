import { describe, expect, it } from 'vitest'
import { leaderboardName } from './leaderboardName'

describe('leaderboardName', () => {
  it('keeps a real name', () => {
    expect(leaderboardName('Sam Jones')).toBe('Sam Jones')
    expect(leaderboardName('  Ana María Lima ')).toBe('Ana María Lima')
    expect(leaderboardName("Siobhán O'Neill-Reyes")).toBe("Siobhán O'Neill-Reyes")
  })

  it('never gives an email address', () => {
    expect(leaderboardName('sam.jones@gmail.com')).toBeNull()
    expect(leaderboardName('S.Jones@pupils.school.sch.uk')).toBeNull()
    expect(leaderboardName('  sam@example.com  ')).toBeNull()
    expect(leaderboardName('Sam (sam@example.com)')).toBeNull()
  })

  it('keeps an @ that is not part of an email address', () => {
    expect(leaderboardName('@sam')).toBe('@sam')
    expect(leaderboardName('Sam @ home')).toBe('Sam @ home')
  })

  it('has no name for an empty or missing one', () => {
    expect(leaderboardName('')).toBeNull()
    expect(leaderboardName('   ')).toBeNull()
    expect(leaderboardName(undefined)).toBeNull()
    expect(leaderboardName(null)).toBeNull()
    expect(leaderboardName(42)).toBeNull()
  })
})
