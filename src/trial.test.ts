import { describe, expect, it } from 'vitest'
import { TRIAL_DAYS, currentTrial, trialStatus } from './trial'

const DAY = 24 * 60 * 60 * 1000
const START = Date.parse('2026-11-01T09:00:00Z')

describe('trialStatus', () => {
  it('is active with all days left at the start', () => {
    expect(trialStatus(START, START)).toEqual({ active: true, daysLeft: TRIAL_DAYS })
  })

  it('counts part days as a day left', () => {
    expect(trialStatus(START, START + 6.5 * DAY)).toEqual({ active: true, daysLeft: 1 })
  })

  it('ends exactly 7 days after the start', () => {
    expect(trialStatus(START, START + 7 * DAY)).toEqual({ active: false, daysLeft: 0 })
    expect(trialStatus(START, START + 30 * DAY)).toEqual({ active: false, daysLeft: 0 })
  })

  it('is inactive without a start', () => {
    expect(trialStatus(null, START).active).toBe(false)
  })
})

describe('currentTrial', () => {
  it('gives guests no trial', () => {
    expect(currentTrial(null, START)).toEqual({ active: false, daysLeft: 0 })
    expect(currentTrial(undefined, START)).toEqual({ active: false, daysLeft: 0 })
  })

  it('starts when the account is created', () => {
    expect(currentTrial('2026-11-01T09:00:00Z', START)).toEqual({ active: true, daysLeft: TRIAL_DAYS })
    expect(currentTrial('2026-11-01T09:00:00Z', START + 3 * DAY)).toEqual({ active: true, daysLeft: 4 })
  })

  it('ends 7 days after the account was created', () => {
    expect(currentTrial('2026-11-01T09:00:00Z', START + 7 * DAY).active).toBe(false)
  })

  it('is inactive for an unreadable date', () => {
    expect(currentTrial('not a date', START).active).toBe(false)
  })
})
